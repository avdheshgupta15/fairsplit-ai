// The only file that talks to OpenAI. The key comes from the OPENAI_API_KEY setting on Vercel and is never sent to a visitor.
// The page sends facts and messages. The rules for the AI are added on the server (lib/prompt.js), so the page can't be used as a general chatbot.
const { talkMessages, englishMessages, summaryMessages, SUMMARY, TALK, BILL, BILL_RULES, ENGLISH } = require('../lib/prompt.js');

const BASE = () => process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const PER_HOUR = 80, LIVE_PER_HOUR = 400; // Live voice sends many small requests, so it is counted apart.
const seen = new Map(); // A light brake kept in memory. The real limit is the OpenAI budget.

function tooMany(ip, most) {
  const now = Date.now(), recent = (seen.get(ip) || []).filter(t => now - t < 3600e3);
  if (recent.length >= most) return true;
  recent.push(now);
  if (seen.size > 5000) seen.clear();
  seen.set(ip, recent);
  return false;
}
const sameSite = req => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };

async function complete(messages, name, schema) {
  const r = await fetch(BASE() + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-6-luna', reasoning_effort: 'low', max_completion_tokens: 5000, messages, response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } } }),
    signal: AbortSignal.timeout(50000),
  });
  if (!r.ok) throw await failed(r);
  const m = (await r.json()).choices?.[0]?.message;
  if (!m?.content) throw Object.assign(new Error('empty answer'), { code: m?.refusal ? 'refused' : 'unreachable' });
  return JSON.parse(m.content);
}
async function failed(r) {
  return Object.assign(new Error(`OpenAI answered ${r.status}: ${(await r.text()).slice(0, 300)}`), { code: r.status === 429 ? 'busy' : r.status === 401 ? 'no_key' : 'unreachable' });
}

async function voice(b) {
  const kind = /^audio\/(webm|mp4|ogg|mpeg|wav)/.exec(b.type || '');
  if (!kind || typeof b.data !== 'string' || b.data.length > 4e6) return null;
  const form = new FormData();
  form.append('file', new Blob([Buffer.from(b.data, 'base64')], { type: `audio/${kind[1]}` }), `voice.${kind[1] === 'mpeg' ? 'mp3' : kind[1]}`);
  form.append('model', process.env.OPENAI_VOICE_MODEL || 'gpt-transcribe');
  form.append('prompt', 'A flatmate in India explaining who had what on a shared bill. May mix Hindi and English.');
  const r = await fetch(BASE() + '/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw await failed(r);
  return { text: String((await r.json()).text || '').slice(0, 800) };
}

module.exports = async (req, res) => {
  const fail = (status, code) => res.status(status).json({ code });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' || !sameSite(req)) return fail(403, 'bad_request');
  if (!process.env.OPENAI_API_KEY) return fail(503, 'no_key');
  const b = req.body && typeof req.body === 'object' ? req.body : {}, ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const live = b.kind === 'voice' && b.live === true;
  if (live ? tooMany('live ' + ip, LIVE_PER_HOUR) : tooMany(ip, PER_HOUR)) return fail(429, 'busy');
  try {
    let out = null;
    if (b.kind === 'talk') { const m = talkMessages(b); if (m) out = await complete(m, 'who_had_what', TALK); }
    else if (b.kind === 'english') { const m = englishMessages(b); if (m) out = await complete(m, 'english', ENGLISH); }
    else if (b.kind === 'summary') { const m = summaryMessages(b); if (m) out = await complete(m, 'summary', SUMMARY); }
    else if (b.kind === 'voice') {
      out = await voice(b);
      // While someone is still speaking: the English so far, only when there are new words.
      if (out && live) { const m = out.text !== b.last && englishMessages(out); out.english = m ? (await complete(m, 'english', ENGLISH)).text : ''; }
    }
    else if (b.kind === 'photo' && typeof b.image === 'string' && b.image.length < 4e6 && /^data:image\/(jpeg|png);base64,/.test(b.image))
      out = await complete([{ role: 'developer', content: BILL_RULES }, { role: 'user', content: [{ type: 'image_url', image_url: { url: b.image } }] }], 'bill', BILL);
    return out ? res.status(200).json(out) : fail(400, 'bad_request');
  } catch (e) {
    console.error('AI call failed:', e.message);
    return fail(502, e.code && typeof e.code === 'string' ? e.code : 'unreachable');
  }
};
