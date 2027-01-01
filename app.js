(() => {
  const { money: rs, CURRENCIES, curOf, byCurrency, paise, splitBy, splitItems, tasteShare, mustAgree, leftOf, balances } = Money;
  const BASE = [{ id: 'a', name: 'Aman' }, { id: 'r', name: 'Ravi' }, { id: 's', name: 'Sana' }];
  const FIRST = BASE.map(p => p.id), MOST = 8; // the three sample flatmates, and the most people the demo holds
  // Set for the three made-up flatmates. Never guessed from a name: for anyone added later the AI asks if it can't tell.
  const CALLED = { a: 'he', r: 'he', s: 'she' };
  // Everyone in the demo. More people can be added; syncPeople keeps these three in step with what is saved.
  const PEOPLE = [], IDS = [], NAME = {};
  function syncPeople() {
    PEOPLE.splice(0, 99, ...(S.people || BASE)); IDS.splice(0, 99, ...PEOPLE.map(p => p.id));
    Object.keys(NAME).forEach(k => delete NAME[k]); PEOPLE.forEach(p => { NAME[p.id] = p.name; });
  }
  const GROUP = 'Flat 302', KEY = 'who-had-what-6';
  const LANGS = ['Auto', 'English', 'Hindi', 'Hinglish', 'Tamil', 'Telugu', 'Kannada', 'Marathi', 'Bengali', 'Gujarati'];
  const $ = (q, el = document) => el.querySelector(q), app = $('#app');
  const CONTACTS = ['Arjun', 'Dev', 'Isha', 'Kabir', 'Meera', 'Neha', 'Tara', 'Zoya']; // made-up, so no one's real phone book is needed
  const TYPES = { trip: ['plane', 'Trip'], home: ['home', 'Home'], couple: ['heart', 'Couple'], other: ['notes', 'Other'] };
  const SIM = 'Simulated environment: ';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

  // ---------- Sample data (made-up people) ----------
  const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };
  const each = (...ids) => ids.map(id => ({ id, parts: 1 }));
  const item = (name, price, who, kind = 'item') => ({ name, price, who, kind, words: '', by: null, meaning: '' });
  function expense(o) {
    return { cat: 'bill', how: 'Split equally', items: null, lines: null, accepted: [], paid: {}, mine: { a: [], r: [], s: [] }, room: [], dispute: null, addedBy: o.paidBy, ...o, shares: o.shares || Money.shareOut(o.total, { a: 1, r: 1, s: 1 }) };
  }
  function fresh() {
    const power = [{ ...item('Electricity', 2100, [{ id: 'a', parts: 10 }, { id: 'r', parts: 30 }, { id: 's', parts: 30 }]), words: 'main to 20 din ghar pe tha hi nahi', by: 'a', meaning: 'I was not at home for 20 days' }];
    const cut = splitItems(210000, power, FIRST);
    const list = [
      expense({ id: 1, title: 'Movie snacks', cat: 'food', total: 90000, paidBy: 'a', date: day(0), items: [item('Popcorn', 420, each('a', 'r', 's')), item('Nachos', 420, each('a', 'r', 's')), item('Cold drink', 60, each('a', 'r', 's'))] }),
      expense({ id: 2, title: 'Groceries', cat: 'cart', total: 300000, paidBy: 's', date: day(1) }),
      expense({ id: 3, title: 'Electricity', cat: 'bulb', total: 210000, paidBy: 'r', date: day(3),
        room: [{ from: 'sys', text: 'Sample talk, written by us to show how it looks' }, { from: 'ai', text: 'Aman says he was away for 20 of the 30 days, so he feels an equal split isn’t right for him.', card: { v: 1 } }],
        dispute: { status: 'open', raiser: 'a', waiting: ['r', 's'], prop: { v: 1, total: 210000, items: power, shares: cut.shares, lines: cut.lines, need: ['a', 'r', 's'], yes: ['a'] } } }),
      expense({ id: 4, title: 'Wi-Fi', cat: 'wifi', total: 90000, paidBy: 'a', date: day(6), accepted: ['r', 's'] }),
    ];
    const log = list.map(e => ({ who: e.addedBy, what: 'added', exp: e.id, at: e.date }));
    log.push({ who: 'a', what: 'asked to recheck', exp: 3, at: day(2) });
    return { me: 'r', lang: 'Auto', next: 5, expenses: list, log: log.sort((x, y) => y.at.localeCompare(x.at)) };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
  if (Object.values(S.friends || {}).flat().some(f => !(S.people || BASE).some(p => p.id === f))) S.friends = {}; // an older shape of this list
  syncPeople();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window: the demo still works, it just isn't kept */ } };

  // ---------- Screen state ----------
  let stack = [{ n: 'groups' }], places = {}, busy = {}, errors = {}, words = {}, toast = '', draft = null, rec = null;
  // Keeps your place and unsent words if the page reloads, for example after you allow the mic.
  try { const was = JSON.parse(sessionStorage.getItem(KEY)); if (was?.places) ({ stack, words, draft, places } = was); } catch { /* start from the first screen */ }
  const keepPlace = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ stack, words, draft, places })); } catch { /* fine without it */ } };
  const keepPlaceSoon = () => setTimeout(keepPlace);
  // Each flatmate has their own phone: their own screen, half-written words and unsaved bill.
  const keyOf = (e, tab) => `${S.me}:${e.id}${tab}`;
  const busyKey = key => key.endsWith('shared') ? key.split(':')[1] : key; // everyone sees when the AI is busy in the shared chat
  const switchTo = id => { places[S.me] = { stack, draft }; S.me = id; ({ stack, draft } = places[id] || { stack: [{ n: 'groups' }], draft: null }); leaveDeleted(); };
  // Someone may have deleted a bill or a group, or removed you from it, while you were on another phone.
  const leaveDeleted = () => {
    const mine = gid => groups().some(g => g.id === gid && g.who.includes(S.me));
    if (draft && !mine(draft.gid)) { draft = null; stack = stack.filter(v => !(['add', 'split', 'currency'].includes(v.n) || (v.n === 'category' && !v.id))); }
    stack = stack.filter(v => (!v.id || find(v.id)) && (!v.gid || mine(v.gid)));
    if (!stack.length) stack = [{ n: 'groups' }];
  };
  const view = () => stack.at(-1);
  const go = v => { toast = ''; stack.push(v); render(); };
  const back = () => { if (stack.length > 1) stack.pop(); else if (view().n === 'ai') stack = [{ n: 'groups' }]; render(); };
  const say = t => { toast = t; render(); clearTimeout(say.t); say.t = setTimeout(() => { toast = ''; render(); }, Math.max(2600, t.length * 55)); };
  const groups = () => (S.groups || [{ id: 1, name: GROUP, type: 'home' }]).map(g => ({ ...g, type: g.type || (g.id === 1 ? 'home' : 'other'), who: g.who || FIRST }));
  // People see only the groups they are in. A bill keeps the people it was made with, even if someone joins the group later.
  const myGroups = () => groups().filter(g => g.who.includes(S.me));
  const shareable = () => myGroups().filter(g => g.who.length > 1); // a bill needs someone to share it with
  const myBills = () => S.expenses.filter(e => groupOf(e).who.includes(S.me));
  const crew = e => e.id === 'draft' ? groupOf(e).who : Object.keys(e.shares);
  const crewNames = g => g.who.length < 2 ? 'Only you so far' : list(g.who.map(i => NAME[i]));
  const myTalk = (e, me = S.me) => (e.mine[me] ||= []);
  const known = () => IDS.filter(i => i !== S.me && (myGroups().some(g => g.who.includes(i)) || (S.friends?.[S.me] || []).includes(i)));
  const groupOf = e => groups().find(g => g.id === (e.gid || 1)) || groups()[0];
  const billsIn = g => S.expenses.filter(e => groupOf(e).id === g.id);
  const find = id => id === 'draft' ? draft : S.expenses.find(e => e.id === +id);
  const who = id => id === S.me ? 'You' : NAME[id];
  const log = (what, e) => S.log.unshift({ who: S.me, what, exp: e.id, at: new Date().toISOString() });
  const open = e => e.dispute?.status === 'open';
  const waitingForMe = () => S.expenses.filter(e => open(e) && e.dispute.waiting.includes(S.me));

  // ---------- Talking to the AI ----------
  const AI = window.TestCopy; // only in the private test copy, where Claude answers in place of OpenAI
  async function api(body) {
    if (AI) return AI.ask(body);
    let r;
    try { r = await fetch('api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch { throw new Error('No internet. Please try again.'); }
    const out = await r.json().catch(() => ({}));
    if (r.ok) return out;
    throw new Error({
      no_key: 'The AI isn’t connected yet. Nothing was changed.', busy: 'The AI is busy or today’s limit is used up. Please try again later.', refused: 'The AI can’t help with that message. Try other words.',
    }[out.code] || 'The AI didn’t answer. Nothing was changed. Please try again.');
  }
  const inRupees = sh => Object.fromEntries(Object.entries(sh).map(([k, v]) => [NAME[k], v / 100]));
  const itemsOut = items => (items || []).map(i => ({ name: i.name, kind: i.kind, price: i.price, who: i.who.map(w => ({ name: NAME[w.id], parts: w.parts })), tasted: (i.tasted || []).map(id => NAME[id]) }));
  const tastes = items => (items || []).filter(i => i.kind !== 'extra' && i.tasted?.length && i.who.length);
  const tasteKey = items => tastes(items).map(i => Checks.plain(i.name) + [...i.tasted].sort()).sort().join();

  // Asks the AI, then checks everything it says before showing it.
  async function talk(e, mode) {
    const shared = mode === 'shared', msgs = shared ? e.room : myTalk(e), me = S.me;
    const key = keyOf(e, mode);
    busy[busyKey(key)] = true; errors[key] = ''; save(); render(true);
    try {
      const prop = open(e) ? e.dispute.prop : null, made = mode === 'adding' && msgs.findLast(m => m.card)?.card, real = msgs.filter(m => m.from !== 'sys' && m.text);
      const raw = await api({
        kind: 'talk', mode, speaker: NAME[me], people: crew(e).map(i => NAME[i]), called: Object.fromEntries(crew(e).map(i => [NAME[i], CALLED[i] || ''])), lang: S.lang,
        expense: { cur: curOf(e), title: e.title, total: e.total / 100, paidBy: NAME[e.paidBy], addedBy: NAME[e.addedBy || S.me], date: when(e.date || Date.now()), acceptedBy: (e.accepted || []).map(i => NAME[i]), markedPaid: inRupees(e.paid || {}), raisedBy: e.dispute ? NAME[e.dispute.raiser] : '', yetToAgree: e.dispute?.status === 'open' && e.dispute.prop ? e.dispute.prop.need.filter(i => !e.dispute.prop.yes.includes(i)).map(i => NAME[i]) : [], how: e.how, shares: mode === 'adding' ? null : inRupees(e.shares), items: itemsOut(e.items), question_open_for: (shared && open(e) && e.dispute.asked || []).map(i => NAME[i]), status: e.dispute ? { open: 'being rechecked', agreed: e.dispute.by ? `${NAME[e.dispute.by]} decided this split; not everyone chose it` : 'everyone agreed on this split', kept: 'not agreed, old split kept' }[e.dispute.status] : '' },
        proposal: made ? { items: itemsOut(made.items) } : prop && { ...(prop.half && { kind: 'middle option: people who only tasted an item pay half of an equal share for it' }), shares: inRupees(prop.shares), items: itemsOut(prop.items), people_who_agreed: prop.yes.map(i => NAME[i]), ...(prop && e.dispute.sides?.length > 1 && { all_choices: e.dispute.sides.map(x => ({ name: x.label, shares: inRupees(x.shares), chosen_by: x.yes.map(i => NAME[i]) })) }) },
        messages: real.map(m => ({ from: m.from === 'ai' ? 'AI' : NAME[m.from], text: m.text })),
      });
      receive(e, mode, msgs, raw, me);
    } catch (err) {
      errors[key] = err.message;
      if (shared && open(e)) setWaiting(e);
    }
    busy[busyKey(key)] = false; save(); render(true);
  }
  const needYes = (e, after, raiser) => { const n = mustAgree(e.shares, after, e.paidBy, raiser); return n.includes(e.addedBy) ? n : [...n, e.addedBy]; };
  const others = (e, me) => { const d = e.dispute, p = d.prop; return p.need.filter(i => i !== me && !p.yes.includes(i)).concat(d.raiser !== me && p.yes.includes(d.raiser) ? [d.raiser] : []); };

  // Every split that people suggested on a recheck, and who chose which. The person who added the bill decides last.
  const boss = e => e.addedBy;
  function tally(e) {
    const d = e.dispute;
    d.votes ||= Object.fromEntries(d.prop.yes.map(i => [i, d.prop.v]));
    d.sides ||= [{ label: `${NAME[d.raiser]}’s split`, ...d.prop }];
    d.sides.forEach(x => { x.yes = crew(e).filter(i => d.votes[i] === x.v); });
    d.prop = d.sides.find(x => x.v === d.prop.v) || d.sides.at(-1);
    return d;
  }
  const choosing = e => open(e) && !e.dispute.asked && !!(e.dispute.stuck || e.dispute.sides?.length > 1);
  function setWaiting(e) {
    const d = tally(e), left = crew(e).filter(i => i !== boss(e) && d.votes[i] == null);
    d.waiting = d.asked ? d.asked : !choosing(e) ? d.prop.need.filter(i => !d.prop.yes.includes(i)) : !left.length ? [boss(e)] : d.votes[boss(e)] == null ? [...left, boss(e)] : left;
  }
  function addSide(e, card, label, keep) {
    const d = tally(e), had = d.sides.find(x => x.total === card.total && crew(e).every(i => x.shares[i] === card.shares[i]) && tasteKey(x.items) === tasteKey(card.items));
    if (had) { had.label = label; d.prop = had; return had; }
    const side = { ...card, label, v: Math.max(...d.sides.map(x => x.v)) + 1, need: needYes(e, card.shares, d.raiser), yes: [], tapped: [] };
    d.sides = [...d.sides.filter(x => keep || x.yes.length || x === d.prop), side];
    d.prop = side;
    return side;
  }
  function choose(e, v) {
    const d = tally(e), side = d.sides.find(x => x.v === v), many = choosing(e);
    if (d.asked || d.votes[S.me] === v || !(side || v === 'old')) return;
    d.votes[S.me] = v;
    if (side) (side.tapped ||= []).push(S.me); else d.stuck ||= {};
    tally(e);
    e.room.push({ from: 'sys', text: side && !many ? `${NAME[S.me]} agreed` : `${NAME[S.me]} chose: ${side ? side.label : 'keep the old amounts'}` });
    log(side ? 'agreed to a new split on' : 'chose the old amounts on', e);
    if (side && side.need.every(i => side.yes.includes(i))) { d.prop = side; return agreeAll(e); }
    setWaiting(e);
  }

  // The person who added the bill can make a split final, but nobody ends up above both the old amount and the amount they chose themselves.
  const unasked = (e, side) => { const d = e.dispute; return crew(e).filter(i => i !== boss(e) && side.shares[i] > Math.max(e.shares[i], d.sides.find(x => x.v === d.votes[i])?.shares[i] || 0)); };
  const deciding = e => S.me === boss(e) && choosing(e) && crew(e).every(i => i === boss(e) || tally(e).votes[i] != null);
  function decideOn(e, v) {
    if (!deciding(e)) return;
    choose(e, v);
    const d = e.dispute, side = open(e) && tally(e).sides.find(x => x.v === v);
    if (!side || unasked(e, side).length) return;
    d.by = S.me; d.prop = side;
    agreeAll(e);
  }

  function receive(e, mode, msgs, raw, me) {
    const shared = mode === 'shared', people = msgs.filter(m => IDS.includes(m.from)), spoken = people.map(m => m.text);
    const last = people.at(-1);
    if (last && raw.last_meaning && Checks.plain(raw.last_meaning) !== Checks.plain(last.text)) last.meaning = raw.last_meaning;
    const prop = open(e) ? e.dispute.prop : null;
    const said = n => Checks.knownPrices([{ price: n }, { price: 0 }], -1, [], spoken)[0].price != null;
    let total = raw.total != null && raw.total > 0 && said(raw.total) ? paise(raw.total) : prop?.total || e.total;
    // Quotes may come from the shared talk or from a split already being discussed.
    let items = Checks.cleanItems(raw.items, PEOPLE.filter(p => crew(e).includes(p.id)), msgs);
    if (mode === 'adding' && !total) total = items.reduce((t, i) => t + paise(i.price || 0), 0);
    items = Checks.knownPrices(items, total, [...(e.items || []), ...(prop?.items || [])], spoken);
    items.forEach(i => { if (!i.words && prop) { const o = prop.items.find(x => Checks.plain(x.name) === Checks.plain(i.name) && JSON.stringify(x.who) === JSON.stringify(i.who)); if (o) Object.assign(i, { words: o.words, by: o.by, meaning: o.meaning }); } });
    // "Only tasted" counts only if someone really said it, now or earlier in this talk.
    items.forEach(i => { if (!i.words) i.tasted = i.tasted.filter(id => prop?.items.some(o => Checks.plain(o.name) === Checks.plain(i.name) && o.tasted?.includes(id))); });
    const known = [e.total, total, ...Object.values(e.shares), ...(prop ? Object.values(prop.shares) : []), ...[...(e.items || []), ...(prop?.items || []), ...items].filter(i => i.price != null).flatMap(i => [paise(i.price), Math.round(paise(i.price) / Math.max(1, i.who.length))])];
    const clean = t => Checks.safeText(t, known, spoken).text;
    const msg = { from: 'ai', text: clean(raw.reply) };
    let action = raw.action;

    let about = shared && prop?.items.find(i => i.kind !== 'extra' && Checks.plain(i.name) === Checks.plain(raw.about_item || '')), whom = crew(e).find(i => NAME[i] === raw.about_person);
    if (!shared && ['disagree', 'keep_old', 'wait'].includes(action)) action = 'answer';
    const put = shared && open(e) && e.dispute.asked?.includes(me) ? e.dispute.about : null; // the question this person was asked
    let unmoved = false;

    if (action === 'propose') {
      const cut = items.length ? splitItems(total, items, crew(e)) : { ok: false, why: 'none' };
      const same = (x, y) => crew(e).every(i => x[i] === y[i]);
      if (!cut.ok) {
        // The split isn't complete, so the app asks instead of filling the hole itself.
        action = 'ask';
        const names = crew(e).map(i => NAME[i]);
        [msg.text, msg.choices] = {
          price: () => [`What did “${(items.find(i => i.price == null && !/^rest of the bill$/i.test(i.name)) || { name: cut.item }).name}” cost?`, []],
          who: () => [`Who had “${cut.item}”?`, ['Everyone', ...names]],
          gap: () => cut.gap > 0 ? [`${rs(cut.gap, curOf(e))} of the bill isn’t explained yet. Who had it?`, ['Everyone shared it', ...names]] : [`These items come to ${rs(-cut.gap, curOf(e))} more than the bill. Which price is wrong?`, []],
        }[cut.why]?.() || ['I couldn’t work out a full split. Can you say again who had what?', []];
      } else if (mode !== 'adding' && total === e.total && same(cut.shares, e.shares)) {
        // Back to the split everyone already has, so there is nothing new to agree on.
        action = 'same';
        msg.text = !shared ? `That gives the same split as now, so nothing would change. If something on the bill wasn’t yours, tell me what you had.`
          : me === e.dispute.raiser ? `${NAME[me]}, that is the same as the old split. You can tap “Take it back”, or tell us what you had.`
          : `${NAME[me]} sees it differently and feels the old split is right. ${NAME[e.dispute.raiser]}, what do you say?`;
        if (shared) {
          e.dispute.asked = null; e.dispute.waiting = me === e.dispute.raiser ? [me] : [e.dispute.raiser];
          if (me !== e.dispute.raiser) { if (e.dispute.oldSaid) action = 'keep_old'; e.dispute.oldSaid = true; }
        }
      } else if (shared && tally(e).sides.some(x => total === x.total && same(cut.shares, x.shares) && tasteKey(items) === tasteKey(x.items))) {
        action = 'answer';
        e.dispute.asked = null;
        const x = e.dispute.sides.find(x => total === x.total && same(cut.shares, x.shares));
        unmoved = x === e.dispute.prop;
        msg.text = choosing(e) ? `That matches “${x.label}”. Please tap it below if it looks right to you.` : 'That matches the new split above. Please tap Agree if it looks right to you.';
      } else {
        const card = { total, items, shares: cut.shares, lines: cut.lines, note: clean(raw.note) || `${NAME[me]} says this split isn’t right and explained what they had.` };
        if (shared) {
          const d = e.dispute, side = addSide(e, card, `${NAME[me]}’s split`);
          d.asked = d.stuck = null;
          setWaiting(e);
          msg.card = { v: side.v };
        } else msg.card = { ...card, state: 'draft' };
      }
    }
    // Someone disputed an item, the person asked said a plain yes or no, and the split is still the same: they disagree. The app decides this, not the AI.
    if (put && (unmoved || ['answer', 'quiet', 'wait'].includes(action) && last && BARE.test(Checks.plain(last.text)))) {
      const item = prop.items.find(i => i.name === put.item);
      if (item) { action = 'disagree'; about = item; whom = put.person; raw.ask_who = [NAME[put.by], NAME[me]]; }
    }
    // The person it is about always gets asked once, before anyone has to choose.
    if (action === 'disagree' && about && whom && whom !== me && !e.dispute.turns?.[`${Checks.plain(about.name)}|${whom}`]) {
      (e.dispute.turns ||= {})[`${Checks.plain(about.name)}|${whom}`] = [whom];
      Object.assign(msg, { text: `${NAME[me]} sees “${about.name}” differently. ${NAME[whom]}, did you have it?`, choices: ['Yes', 'No'] });
      Object.assign(e.dispute, { asked: [whom], waiting: [whom], stuck: null, about: { item: about.name, person: whom, by: me } });
      offerBite(e, msg);
      msgs.push(msg); return;
    }
    if (action === 'ask') {
      msg.choices ??= (raw.choices || []).slice(0, 5).map(String);
      if (mode === 'adding') msg.sofar = items.filter(i => i.price != null || i.who.length);
      // While a question is open the split may still change, so nobody can agree to it yet.
      if (shared) {
        const d = e.dispute, named = crew(e).filter(i => (raw.ask_who || []).includes(NAME[i])), to = named.length ? named : raw.action === 'ask' ? others(e, me) : crew(e);
        // Each person is asked once about the same thing. A second time means people don't agree, so they choose instead.
        const key = about && whom && raw.action === 'ask' ? `${Checks.plain(about.name)}|${whom}` : '', been = key && (d.turns ||= {})[key] || [];
        if (key && to.every(i => been.includes(i))) action = 'disagree';
        else { if (key) d.turns[key] = [...new Set([...been, ...to])]; d.waiting = d.asked = to; d.stuck = null;
          // The AI sometimes leaves out which item it asks about, so the app also looks for its name in the question.
          const it = about || prop.items.find(i => i.kind !== 'extra' && Checks.plain(msg.text).includes(Checks.plain(i.name))), one = whom || (to.length === 1 ? to[0] : null);
          d.about = it && one ? { item: it.name, person: one, by: me } : null;
          offerBite(e, msg); }
      }
    }
    if (action === 'wait' && !(e.dispute?.asked && !e.dispute.asked.includes(me))) action = 'answer';
    if (action === 'wait') return holdOn(e);
    if (action === 'disagree' || action === 'keep_old') {
      delete msg.choices;
      const d = e.dispute, item = action === 'keep_old' && d.stuck?.item ? d.stuck : action === 'disagree' && about && whom ? { item: about.name, person: whom } : {}, same = d.stuck && d.stuck.item === item.item && d.stuck.person === item.person;
      const sides = crew(e).filter(i => (raw.ask_who || []).includes(NAME[i])), names = list((sides.length > 1 ? sides : [...new Set([me, me === d.raiser ? d.prop.need.find(i => i !== me) : d.raiser])].filter(Boolean)).map(i => NAME[i]));
      Object.assign(d, { asked: null, stuck: item });
      if (item.item && !same) addPaths(e);
      setWaiting(e);
      if (same) return; // Said once. The choices stay at the end of the chat.
      msg.text = item.item ? `${names} don’t agree about “${item.item}”. I can’t know who is right. Please choose together below.` : `${names} don’t agree on the split yet. I can’t know who is right. Please choose together below.`;
    }
    if (shared && (action === 'answer' || action === 'quiet')) {
      const d = e.dispute;
      if (d.asked?.includes(me)) d.asked = null;
      setWaiting(e);
    }
    if (action === 'quiet' && shared) return;
    if (!msg.text && !msg.card) msg.text = 'Sorry, I didn’t get that. Can you say it another way?';
    msgs.push(msg);
  }

  // When people say opposite things about an item, the app works out the split both ways.
  function addPaths(e) {
    const d = e.dispute, { item, person } = d.stuck, p = d.prop;
    [true, false].forEach(on => {
      const label = `${NAME[person]} ${on ? 'pays' : 'doesn’t pay'} for ${item}`;
      const items = p.items.map(i => i.name !== item ? i : { ...i, tasted: (i.tasted || []).filter(x => x !== person), who: on ? (i.who.some(w => w.id === person) ? i.who : [...i.who, { id: person, parts: 1 }]) : i.who.filter(w => w.id !== person) });
      const cut = splitItems(p.total, items, crew(e));
      if (!cut.ok) return;
      if (p.total === e.total && crew(e).every(i => cut.shares[i] === e.shares[i])) d.stuck.old = label;
      else addSide(e, { total: p.total, items, note: p.note, shares: cut.shares, lines: cut.lines }, label);
    });
  }
  // Yes or no doesn't fit someone who only had a bite, so food and drinks get a third answer. The app does this sum itself; the AI is not asked.
  const BITE = /^only a (bite|sip|little)$/, DRINK = /\b(drinks?|water|paani|juice|tea|chai|coffee|cola|coke|pepsi|sprite|soda|beer|wine|lassi|milk|shake)\b/i;
  function offerBite(e, msg) {
    const d = e.dispute, a = d.about, i = a && d.prop.items.find(x => x.name === a.item), first = c => Checks.plain(c).split(' ')[0];
    const kind = /^(dining|liquor|foodother)$/.test(e.icon) ? 'food' : e.icon === 'groceries' ? 'cart' : e.cat;
    if (!i || !['food', 'cart'].includes(kind) || d.asked?.length !== 1 || d.asked[0] !== a.person || !i.who.some(w => w.id !== a.person)) return;
    if (msg.choices?.length !== 2 || !msg.choices.every(c => BARE.test(first(c)))) return;
    msg.choices.push(DRINK.test(i.name) ? 'Only a sip' : kind === 'food' ? 'Only a bite' : 'Only a little');
  }
  function bite(e, text) {
    const d = tally(e), { item, person } = d.about, p = d.prop, small = Checks.plain(text).split(' ')[2];
    const items = p.items.map(i => {
      if (i.name !== item) return i;
      const tasted = [...new Set([...(i.half || []), person])];
      return tasteShare([{ ...i, tasted, who: i.who.filter(w => !tasted.includes(w.id)) }])[0];
    });
    const cut = splitItems(p.total, items, crew(e));
    if (!cut.ok || !items.some(i => i.half?.includes(person))) return false;
    Object.assign(d, { asked: null, stuck: { item, person } });
    addPaths(e);
    const side = addSide(e, { total: p.total, items, note: p.note, shares: cut.shares, lines: cut.lines, half: true }, `${NAME[person]} pays for a ${small} of ${item}`, true);
    // Their answer is also their choice, but only when it doesn't cost them more than now.
    if (cut.shares[person] <= e.shares[person]) { d.votes[person] = side.v; (side.tapped ||= []).push(person); } else delete d.votes[person];
    setWaiting(e);
    e.room.push({ from: 'ai', text: `${NAME[person]} says it was only a ${small} of “${item}”. That costs half of an equal share. Please choose together below.` });
    return true;
  }
  const you = l => list(l.map(i => who(i).replace('You', 'you')));
  function choices(e) {
    if (!open(e) || !(choosing(e) || view().end && S.me === boss(e)) || !crew(e).includes(S.me) || busy[e.id + 'shared']) return '';
    const d = tally(e), mine = d.votes[S.me], last = boss(e), left = crew(e).filter(i => i !== last && d.votes[i] == null), decide = S.me === last && !left.length;
    const amounts = sh => crew(e).map(i => `${NAME[i]} ${rs(sh[i], curOf(e))}`).join(' · '), backers = v => crew(e).filter(i => d.votes[i] === v);
    if (view().end && S.me === last) return `<div class="block choose" role="alert"><b>End the recheck and keep the old amounts?</b><p>${amounts(e.shares)}</p><p class="small">${left.length ? `${list(left.map(i => NAME[i]))} ${left.length > 1 ? 'haven’t' : 'hasn’t'} chosen yet. ` : ''}The bill will say “Not agreed”.</p><div class="btns">${btn('endyes', 'Yes, end it', 'go')}${btn('endno', 'Go back', 'plain')}</div></div>`;
    const picked = decide && d.sides.find(x => x.v === view().pick);
    if (picked) {
      const more = unasked(e, picked), rest = crew(e).filter(i => i !== S.me && d.votes[i] !== picked.v);
      return `<div class="block choose" role="alert"><b>${more.length ? 'This can’t be final yet' : `Make “${esc(picked.label)}” final?`}</b><p>${amounts(picked.shares)}</p>${more.length
        ? `<p>${list(more.map(i => NAME[i]))} would pay more than before and ${more.length > 1 ? 'haven’t' : 'hasn’t'} said yes. Pick another split, or wait for a yes.</p><div class="btns">${btn('endno', 'Go back', 'go')}</div>`
        : `<p class="small">${rest.length ? `${list(rest.map(i => NAME[i]))} chose something else. You added this bill, so you decide.` : 'Everyone chose this.'}</p><div class="btns">${btn('endyes', 'Yes, make it final', 'go')}${btn('endno', 'Go back', 'plain')}</div>`}</div>`;
    }
    const row = (v, label, sh) => { const b = backers(v); return `<button class="side" data-act="${v === 'old' && S.me === last ? 'keep' : 'vote'}" data-v="${v}" aria-pressed="${mine === v}"><b>${mine === v ? ic('tick') : ''}${esc(label)}</b><span>${amounts(sh)}</span><small>${b.length ? `Chosen by ${you(b)}` : 'Nobody chose this yet'}</small></button>`; };
    const tops = d.sides.filter(x => x.yes.length), news = tops.length ? `<p>${tops.map(x => `${list(x.yes.map(i => NAME[i]))} chose “${esc(x.label)}”.`).join(' ')}</p>` : '';
    const two = d.stuck?.item && d.sides.filter(x => x.label.startsWith(`${NAME[d.stuck.person]} `)), of = (two || []).map(x => x.shares[d.stuck.person]), gap = of.length > 1 ? Math.max(...of) - Math.min(...of) : 0;
    const done = !decide && mine != null; // what to do comes before the choices, "you are done" after them
    const next = decide ? `Your turn. You added this bill, so you decide last. Tap one to finish.`
      : mine == null ? `Tap the one you support. You can change it later.${S.me === last ? '' : ` ${NAME[last]} added this bill and decides last.`}`
      : left.filter(i => i !== S.me).length ? `You are done. Waiting for ${list(left.filter(i => i !== S.me).map(i => NAME[i]))}${S.me === last ? '. Then you decide last' : `, then ${NAME[last]} decides last`}.` : `You are done. Waiting for ${NAME[last]}, who added this bill and decides last.`;
    return `<div class="block choose"><b>${d.stuck?.item ? `What should we do about ${esc(d.stuck.item)}?` : 'Which split do you support?'}</b>${news}${done ? '' : `<p>${next}</p>`}<div class="sides">${d.sides.map(x => row(x.v, x.label, x.shares)).join('')}${row('old', `Keep old amounts${d.stuck?.old ? ` (${d.stuck.old})` : ''}`, e.shares)}</div>${done ? `<p class="done" role="status">${next}</p>` : ''}${gap ? `<p class="small">The ${of.length > 2 ? 'choices' : 'two sides'} differ by${of.length > 2 ? ' up to' : ''} ${rs(gap, curOf(e))} for ${NAME[d.stuck.person]}.</p>` : ''}<p class="small">Nobody pays more without saying yes.</p>${S.me === d.raiser && S.me !== last ? btn('keep', 'Take it back', 'plain tiny') : ''}</div>`;
  }
  // A question is for one person. A bare yes or no from someone else is not the answer.
  const BARE = /^(yes|yeah|yep|ya|no|nope|nah|ok|okay|haan?|ha|han|ji|nahi+n?|nhi|na|sahi|galat|हाँ|हां|नहीं|नही|जी|yes he did|no he didn t|yes she did|no she didn t)( (yes|no|haan?|nahi+n?|ji|yaar|bhai|bro))*$/;
  function holdOn(e) {
    const text = `This question is for ${list(e.dispute.asked.map(i => NAME[i]))}. Let’s wait for the answer.`;
    if (e.room.findLast(m => m.from === 'ai')?.text === text) return say(text);
    e.room.push({ from: 'ai', text });
  }
  function send(e, mode, text) {
    text = Checks.hide(text.trim()).slice(0, 800);
    if (!text) return;
    (mode === 'shared' ? e.room : myTalk(e)).push({ from: S.me, text });
    words[keyOf(e, mode)] = '';
    const d = mode === 'shared' && open(e) ? e.dispute : null;
    if (d?.asked && !d.asked.includes(S.me) && (BARE.test(Checks.plain(text)) || e.room.findLast(m => m.choices)?.choices.some(c => Checks.plain(c) === Checks.plain(text)))) { holdOn(e); save(); return render(true); }
    if (d?.about && d.asked?.length === 1 && d.asked[0] === S.me && d.about.person === S.me && BITE.test(Checks.plain(text)) && bite(e, text)) { save(); return render(true); }
    talk(e, mode);
  }

  // ---------- Summary of all bills ----------
  // The app does the sums; the AI only puts them into words. Private chats with the AI are never included.
  const sums = {};
  const stateOf = e => open(e) ? (e.dispute.waiting.includes(S.me) ? 'being rechecked, needs your answer' : 'being rechecked, waiting for others') : crew(e).every(i => leftOf(e, i) <= 0) ? 'everyone has paid' : crew(e).some(i => e.paid?.[i]) ? 'some payments marked' : 'not paid yet';
  function sumFacts() {
    const mine = myBills(), spent = l => l.reduce((t, e) => t + e.total, 0) / 100;
    return {
      number_of_bills: mine.length, groups: myGroups().map(g => g.name),
      totals_in_each_currency: byCurrency(mine).map(([c, l]) => {
        const b = balances(l, IDS), all = b.total(S.me);
        return {
          currency: CURRENCIES[c][1], sign: CURRENCIES[c][0].trim(), number_of_bills: l.length, total_spent: spent(l), paid_to_shops_by: Object.fromEntries(IDS.filter(i => l.some(e => e.paidBy === i)).map(i => [NAME[i], spent(l.filter(e => e.paidBy === i))])),
          you_overall: { [all < 0 ? 'you_owe' : 'you_are_owed']: Math.abs(all) / 100 },
          with_each_person: known().map(i => { const n = b.net(S.me, i); return { name: NAME[i], [n < 0 ? 'you_owe' : 'owes_you']: Math.abs(n) / 100 }; }),
          biggest_bill: l.reduce((a, e) => e.total > a.total ? e : a).title,
        };
      }),
      bills: mine.map(e => ({ title: e.title, group: groupOf(e).name, sign: CURRENCIES[curOf(e)][0].trim(), total: e.total / 100, paid_by: NAME[e.paidBy], date: when(e.date), your_share: (e.shares[S.me] || 0) / 100, status: stateOf(e) })),
    };
  }
  const amountsIn = x => typeof x === 'number' ? [paise(x)] : x && typeof x === 'object' ? Object.values(x).flatMap(amountsIn) : [];
  async function sumUp() {
    const key = S.me + 'sum', me = S.me;
    if (!myBills().length || busy[key]) return;
    const facts = sumFacts(), print = S.lang + JSON.stringify(facts);
    if (sums[me]?.print === print) return;
    delete sums[me]; busy[key] = true; errors[key] = ''; render();
    try {
      const { summary } = await api({ kind: 'summary', speaker: NAME[me], lang: S.lang, facts });
      const { text } = Checks.safeText(summary, amountsIn(facts), []);
      if (!text) throw new Error('The AI couldn’t write a summary this time. Your bills are below.');
      sums[me] = { print, text };
    } catch (err) { errors[key] = err.message; }
    busy[key] = false; render();
  }

  // ---------- Conflict steps ----------
  function raise(e, card) {
    const again = open(e), need = needYes(e, card.shares, again ? e.dispute.raiser : S.me), v = (e.dispute?.prop.v || 0) + 1;
    let side = null;
    if (again) { side = addSide(e, card, `${NAME[S.me]}’s split`); e.dispute.votes[S.me] = side.v; e.dispute.asked = e.dispute.stuck = null; setWaiting(e); }
    else e.dispute = { status: 'open', raiser: S.me, waiting: need.filter(i => i !== S.me), prop: { ...card, v, need, yes: [S.me] } };
    card.state = 'sent';
    e.accepted = e.accepted.filter(i => i !== S.me);
    e.room.push({ from: 'ai', text: card.note, card: { v: side ? side.v : v } });
    log('asked to recheck', e);
    save();
    view().tab = 'shared';
    if (need.length === 1) agreeAll(e); // the payer changing only their own side
    say(need.length === 1 ? 'Split updated' : `Sent to ${list(e.dispute.waiting.map(i => NAME[i]))}`);
  }
  function agreeAll(e) {
    const p = e.dispute.prop, before = e.shares;
    Object.assign(e, { total: p.total, items: p.items, shares: p.shares, lines: p.lines, how: p.half ? 'Middle option' : 'Split by who had what', accepted: crew(e).filter(i => i !== e.paidBy && (p.yes.includes(i) || e.accepted.includes(i))) });
    Object.assign(e.dispute, { status: 'agreed', waiting: [] });
    const moved = crew(e).filter(i => before[i] !== p.shares[i]).map(i => `${NAME[i]} ${rs(before[i], curOf(e))} → ${rs(p.shares[i], curOf(e))}`);
    e.room.push({ from: 'sys', text: `${e.dispute.by ? `${NAME[e.dispute.by]} added this bill and decided: “${p.label}”. ${e.dispute.sides.filter(x => x !== p && x.yes.length).map(x => `${list(x.yes.map(i => NAME[i]))} had chosen “${x.label}”.`).join(' ')}` : 'Everyone who needed to agree has agreed.'} New split: ${moved.join(', ')}. No money was moved.` });
  }
  // Worked out by the app, not the AI, so it is the same every time and anyone can check it.
  function middle(e) {
    const d = e.dispute, p = d.prop, items = tasteShare(p.items), cut = splitItems(p.total, items, crew(e));
    if (!cut.ok) return;
    const names = tastes(p.items).map(i => `${list(i.tasted.map(id => NAME[id]))} only tasted “${i.name}”`);
    const side = addSide(e, { ...p, half: true, items, shares: cut.shares, lines: cut.lines }, 'Middle option');
    d.asked = d.stuck = null;
    setWaiting(e);
    e.room.push({ from: 'sys', text: `${NAME[S.me]} asked for a middle option` }, { from: 'ai', text: `${list(names)}. So here is a middle option: a taste costs half of an equal share, and the people who shared it pay the rest.`, card: { v: side.v } });
  }
  function keepOld(e) {
    const backed = tally(e).sides.filter(x => x.yes.some(i => i !== S.me)).map(x => `${list(x.yes.map(i => NAME[i]))} had chosen “${x.label}”.`).join(' ');
    Object.assign(e.dispute, { status: 'kept', waiting: [] });
    e.room.push({ from: 'sys', text: e.dispute.raiser === S.me ? `${NAME[S.me]} took the recheck back. The amounts stay the same.` : `${NAME[S.me]} decided to keep the old amounts. Nothing changed. ${backed} Marked “Not agreed”.` });
    if (e.dispute.raiser === S.me) e.dispute.status = 'taken back';
    log(e.dispute.raiser === S.me ? 'took back the recheck of' : 'kept the old amounts on', e);
  }

  // Notes money already paid outside the app. Paying a part is not the same as accepting the whole share.
  function record(e, n) {
    const left = leftOf(e, S.me);
    if (open(e) || !(n > 0) || n > left) return;
    e.paid = { ...e.paid, [S.me]: (e.paid?.[S.me] || 0) + n };
    if (n === left && !e.accepted.includes(S.me)) e.accepted.push(S.me);
    view().pen = ''; log(n === left ? `marked ${rs(n, curOf(e))} as paid for` : `marked ${rs(n, curOf(e))} as partly paid for`, e); save();
    say(n === left ? 'Marked as paid. No money was moved by the app.' : `Saved. ${rs(left - n, curOf(e))} left.`);
  }
  function savePart() {
    const v = view(), e = find(v.id), n = paise(String(v.part || '').replace(/[^\d.-]/g, '')), left = leftOf(e, S.me);
    v.oops = !(n > 0) ? 'Type the amount you paid.' : n > left ? `You only have ${rs(left, curOf(e))} left to pay.` : '';
    if (v.oops) { render(); return $('[data-in=part]').focus(); }
    record(e, n);
  }
  // Deleting must not be a way around the others: not during a conflict, and not once someone has paid.
  function whyKeep(e) {
    const paid = IDS.filter(i => i !== S.me && e.paid?.[i]);
    return open(e) ? 'This bill is being rechecked. Finish that first, then you can delete the bill.' : paid.length ? `${list(paid.map(i => NAME[i]))} already marked a payment on this, so it can’t be deleted.` : '';
  }

  // Adds a made-up person to the demo. They get their own phone under "View as". Nobody real is contacted.
  function checkName(typed) {
    const name = Checks.hide(String(typed || '').trim()), low = name.toLowerCase(), old = PEOPLE.find(p => p.name.toLowerCase() === low);
    if (!name) return { oops: 'Type a name.' };
    if (!/^\p{L}[\p{L}\p{M} .-]*$/u.test(String(typed).trim())) return { oops: 'Use a name with letters only, not a phone number or email.' };
    if (['you', 'ai', 'everyone', 'splitwise ai'].includes(low)) return { oops: 'Please use another name.' };
    if (old && (old.id === S.me || known().includes(old.id))) return { oops: `${old.name} is already on your list.` };
    return { name: old ? old.name : name, old };
  }
  function addPerson(typed) {
    const { oops, name, old } = checkName(typed);
    if (oops) return { oops };
    if (old) { meet(old.id); return { id: old.id, name }; }
    if (PEOPLE.length >= MOST) return { oops: `This demo holds up to ${MOST} people.` };
    const id = 'p' + (Math.max(3, ...IDS.map(i => +i.slice(1) || 0)) + 1);
    S.people = [...PEOPLE, { id, name }]; syncPeople(); meet(id);
    return { id, name };
  }
  function meet(id) { S.friends = { ...S.friends, [S.me]: [...(S.friends?.[S.me] || []), id], [id]: [...(S.friends?.[id] || []), S.me] }; }
  // A name can be removed only while it is on no bill. Otherwise someone's share would vanish.
  const billOf = (i, gid) => S.expenses.find(e => (!gid || groupOf(e).id === gid) && [e.paidBy, e.addedBy, ...crew(e)].includes(i));
  function dropPerson(i, gid) {
    const name = NAME[i], bill = billOf(i, gid);
    if (!name || i === S.me || (!gid && FIRST.includes(i))) return;
    if (bill) return say(`${name} is on the bill “${bill.title}”, so the name can’t be removed.`);
    const left = groups().filter(g => g.who.includes(i) && (!gid || g.id === gid)).map(g => g.id);
    S.groups = groups().map(g => left.includes(g.id) ? { ...g, who: g.who.filter(x => x !== i) } : g);
    if (!gid) {
      S.trash = (S.trash || []).filter(e => ![e.paidBy, e.addedBy, ...crew(e)].includes(i)); // deleted bills with this person can't come back
      S.people = PEOPLE.filter(p => p.id !== i);
      S.friends = Object.fromEntries(Object.entries(S.friends || {}).filter(([k]) => k !== i).map(([k, l]) => [k, l.filter(x => x !== i)]));
      delete places[i]; syncPeople();
    }
    [[S.me, draft], ...Object.entries(places).map(([o, p]) => [o, p.draft])].forEach(([o, d]) => { if (d && left.includes(d.gid)) moveDraft(d, d.gid, o); });
    save(); say(gid ? `${name} left the group` : `${name} removed`);
  }
  // Real contact details are never collected here, so these open a message, not a box to type in.
  const contact = () => `<p class="small" style="margin:16px 0 8px">Or add them by</p><div class="btns" style="margin:0">${[['mail', 'Email', 'an email'], ['phone', 'Phone number', 'a phone number']].map(([i, l, x]) => btn('note', ic(i) + l, 'plain', `type="button" data-t="${SIM}in the real app you would add ${x} here. This demo doesn’t collect contact details or send invites. Please add a made-up name."`)).join('')}</div>`;
  const binFor = (i, gid) => i === S.me || (!gid && FIRST.includes(i)) ? '' : `<button type="button" class="round" data-act="drop" data-v="${i}" ${gid ? `data-gid="${gid}"` : ''} aria-label="Remove ${esc(NAME[i])}${gid ? ' from this group' : ''}">${ic('bin')}</button>`;
  // Adding friends takes the same steps as Splitwise: pick people, Next, review, Add friends.
  const picking = () => stack.find(v => v.n === 'newfriend');
  function newContact() { // a typed name joins the people to add; nobody is added until the last step
    const v = view(), base = picking(), others = (base.pick || []).filter(n => n !== v.edit), got = checkName(v.fname);
    v.oops = got.oops || (others.some(n => n.toLowerCase() === got.name.toLowerCase()) ? `${got.name} is already in this list.` : '');
    if (v.oops) { render(); return $('[data-in=fname]').focus(); }
    base.pick = v.edit ? base.pick.map(n => n === v.edit ? got.name : n) : [...others, got.name]; base.cq = '';
    stack = [...stack.slice(0, stack.indexOf(base) + 1), { n: 'review' }]; render();
  }
  function review() {
    const v = picking(), room = MOST - PEOPLE.length, fresh = v.pick.filter(n => !PEOPLE.some(p => p.name === n)).length;
    v.oops = fresh > room ? `This demo holds up to ${MOST} people, so you can add ${room} more.` : '';
    if (v.oops) { stack = stack.slice(0, stack.indexOf(v) + 1); render(); $('.scroll').scrollTop = 0; return false; }
    return true;
  }
  function befriend() { // makes the people friends, and puts them in the group when you came from one
    if (!review()) return;
    const v = picking(), ids = v.pick.map(n => known().find(i => NAME[i] === n) || addPerson(n).id).filter(Boolean), names = list(ids.map(i => NAME[i]));
    if (v.gid) S.groups = groups().map(g => g.id === v.gid ? { ...g, who: [...new Set([...g.who, ...ids])] } : g);
    stack = v.gid ? [{ n: 'groups' }, { n: 'group', gid: v.gid }] : [{ n: 'friends' }];
    save(); say(v.gid ? `${names} joined the group. No invite was sent.` : `${names} added. No invite was sent.`);
  }
  // Leaving or deleting a group must not hide a bill that other people still count on.
  function whyStay(g) {
    if (owedIn(billsIn(g), b => b.total(S.me)).length) return 'You can’t leave this group because you have outstanding debts with other group members.';
    const bill = billOf(S.me, g.id);
    return bill ? `You can’t leave this group because you are on the bill “${esc(bill.title)}”.` : '';
  }
  function whyKeepGroup(g) {
    const bills = billsIn(g), other = bills.find(e => e.addedBy !== S.me), stuck = bills.find(whyKeep);
    return other ? `This group has bills that other people added, like “${esc(other.title)}” by ${NAME[other.addedBy]}. They must delete those first.` : stuck ? `The bill “${esc(stuck.title)}” can’t be deleted yet. ${whyKeep(stuck)}` : '';
  }
  function closeGroup(g, all) {
    if (all) {
      S.expenses = S.expenses.filter(e => groupOf(e).id !== g.id);
      S.trash = (S.trash || []).filter(e => (e.gid || 1) !== g.id);
    }
    S.lastGroup = Math.max(S.lastGroup || 0, ...groups().map(x => x.id));
    S.groups = groups().map(x => x.id === g.id ? { ...x, who: x.who.filter(i => i !== S.me) } : x).filter(x => x.id !== g.id || (!all && x.who.length));
    stack = [{ n: 'groups' }]; leaveDeleted(); save(); say(all ? `“${g.name}” is deleted` : `You left “${g.name}”`);
  }
  // As in Splitwise, a new group starts with only you. People are added on the group's own page.
  function makeGroup() {
    const v = view(), name = Checks.hide((v.gname || '').trim());
    v.oops = !name ? 'Give the group a name.' : myGroups().some(g => g.id !== v.gid && g.name.toLowerCase() === name.toLowerCase()) ? 'You already have a group with this name.' : '';
    if (v.oops) { render(); return $('[data-in=gname]').focus(); }
    if (v.gid) {
      S.groups = groups().map(g => g.id === v.gid ? { ...g, name, type: v.type } : g);
      stack.pop(); save(); return say('Group updated');
    }
    const id = Math.max(0, S.lastGroup || 0, ...groups().map(x => x.id)) + 1;
    S.lastGroup = id; // a deleted group's number is never used again
    S.groups = [...groups(), { id, name, who: [S.me], type: v.type || 'other' }];
    stack = [{ n: 'groups' }, { n: 'group', gid: id }]; save(); render();
  }

  // ---------- Adding a bill ----------
  const each1 = gid => Object.fromEntries(groupOf({ gid }).who.map(i => [i, 1]));
  const startValues = gid => ({ equal: each1(gid), exact: {}, percent: {}, shares: each1(gid), adjust: {} });
  const newDraft = gid => ({ ...expense({ id: 'draft', gid, title: '', total: 0, paidBy: S.me, date: new Date().toISOString() }), mode: 'equal', values: startValues(gid) });
  function moveDraft(d, gid, owner) { // other people in the group, so the split starts again
    Object.assign(d, { gid, mode: 'equal', values: startValues(gid), mine: {}, items: null });
    if (!crew(d).includes(d.paidBy)) d.paidBy = owner;
  }
  const MODES = {
    equal: ['=', 'Split equally', 'Select which people owe an equal share.'], exact: ['1.23', 'Split by exact amounts', 'Specify exactly how much each person owes.'],
    percent: ['%', 'Split by percentages', 'Enter the percentage split that’s fair for your situation.'], shares: ['▮▯▯', 'Split by shares', 'Great for time-based splitting (2 nights = 2 shares).'],
    adjust: ['+/−', 'Split by adjustment', 'Enter who owes extra. The rest is split equally.'], had: ['AI', 'FairSplit', 'Just say who had what. No maths.'],
  };
  function draftSplit() {
    if (draft.mode === 'had') { const c = myTalk(draft).findLast(m => m.card)?.card; return c && c.total === draft.total ? { ok: true, shares: c.shares, card: c } : { ok: false, why: 'Tell the AI who had what first.' }; }
    return splitBy(draft.mode, draft.total, crew(draft), draft.values[draft.mode], curOf(draft));
  }
  const catOf = t => /electric|power|bijli|light/i.test(t) ? 'bulb' : /wi-?fi|internet|broadband/i.test(t) ? 'wifi' : /grocer|kirana|mart|sabzi|milk|doodh/i.test(t) ? 'cart' : /food|dinner|lunch|snack|pizza|swiggy|zomato|khana|biryani|chai/i.test(t) ? 'food' : 'bill';
  function saveBill() {
    const cut = draftSplit();
    if (!draft.title.trim()) return say('Add a name for the bill');
    if (!(draft.total > 0)) return say('Add the amount');
    if (!cut.ok) return say(cut.why);
    const e = expense({ id: S.next++, cur: curOf(draft), gid: draft.gid || 1, title: Checks.hide(draft.title.trim()), cat: catOf(draft.title), icon: draftKind(), total: draft.total, paidBy: draft.paidBy, addedBy: S.me, date: draft.date, how: draft.mode === 'had' ? 'Split by who had what' : MODES[draft.mode][1], shares: cut.shares, items: cut.card?.items || null, lines: cut.card?.lines || null });
    S.expenses.unshift(e); log('added', e); draft = null; save();
    stack = [{ n: 'groups' }, { n: 'group', gid: e.gid }]; say('Bill added');
  }

  async function readPhoto(file) {
    const key = keyOf(draft, 'adding'), bill = draft, me = S.me;
    busy[busyKey(key)] = 'Reading your bill. This takes about 5 seconds.'; errors[key] = ''; render(true);
    const slow = setTimeout(() => { busy[busyKey(key)] = 'Still reading. Big photos and slow internet take longer.'; render(true); }, 9000);
    try {
      const pic = await createImageBitmap(file).catch(() => { throw new Error('That photo can’t be opened. Try a JPG or a screenshot.'); });
      const k = Math.min(1, 1600 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
      c.width = pic.width * k; c.height = pic.height * k;
      c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height);
      const out = await api({ kind: 'photo', image: c.toDataURL('image/jpeg', 0.7) });
      // Subtotal and total lines are not things people bought.
      const got = (out.items || []).filter(i => !/^\W*(sub|grand|net|gross|bill)?[\s-]*total\b/i.test(i.name)).map(i => item(String(i.name).slice(0, 60), i.price, [], i.kind === 'extra' ? 'extra' : 'item'));
      if (!out.readable || !got.length) throw new Error('I couldn’t read a bill in that photo. Try again, or just type what was bought.');
      const sum = got.reduce((t, i) => t + paise(i.price || 0), 0);
      bill.items = got;
      const typed = !!bill.total, printed = out.total ? paise(out.total) : sum;
      if (!typed) bill.total = printed;
      if (!bill.title) bill.title = Checks.hide(out.title || 'Bill');
      const off = bill.total - sum;
      const m = c => rs(c, curOf(bill)), wrongTotal = typed && off && printed === sum;
      myTalk(bill, me).push({ from: 'ai', text: `I read ${got.length} lines from the bill. Please check them.${!off ? '' : wrongTotal ? ` This bill is ${m(sum)}, but you typed ${m(bill.total)}. Which one is right?` : ` They come to ${m(sum)}, but the total is ${m(bill.total)}. Please check the prices.`}${wrongTotal ? '' : ' Who had what?'}`, sofar: got, ...(wrongTotal ? { offer: sum } : { start: !off }) });
    } catch (err) { errors[key] = err.message; }
    clearTimeout(slow); busy[busyKey(key)] = false; render(true);
  }
  // The photo and the typed total differ, so the person picks. The app never changes it by itself.
  function fixTotal(keep) {
    const m = myTalk(draft).at(-1);
    if (!m?.offer) return;
    if (!keep) draft.total = m.offer;
    delete m.offer;
    myTalk(draft).push(keep ? { from: 'ai', text: `OK, the total stays ${rs(draft.total, curOf(draft))}. What else was on the bill, and who had what?` } : { from: 'ai', text: `Done. The total is now ${rs(draft.total, curOf(draft))}. Who had what?`, start: true });
    render(true);
  }
  // Both choices are plain sums, so the app does them without the AI.
  function fromBill(pick) {
    const all = crew(draft).map(id => ({ id, parts: 1 })), items = draft.items.map(i => ({ ...i, who: i.kind === 'extra' ? [] : all })), cut = splitItems(draft.total, items, crew(draft)), talk = myTalk(draft);
    talk.push({ from: S.me, text: pick ? 'Not equal. I will choose who had what.' : 'Split equally' });
    talk.push(cut.ok ? { from: 'ai', text: pick ? 'Tap a name to take that person off an item. The shares below change as you tap.' : 'Everyone shared everything, so the bill is split equally.', card: { total: draft.total, items, shares: cut.shares, lines: cut.lines, note: '', state: 'draft', own: true, pick } } : { from: 'ai', text: 'I couldn’t read every price. Please type the missing price, and who had what.' });
    render(true);
  }
  // The sample bill fits the bill you are adding: same kind of things, same total.
  const SAMPLES = {
    food: [['Paneer pizza', 480], ['Veg biryani', 320], ['Coke x 2', 120], ['GST', 46], ['Delivery', 40], ['Discount', -56]],
    cart: [['Rice and dal', 420], ['Vegetables', 260], ['Shampoo', 210], ['Delivery', 40], ['Discount', -30]],
    shop: [['Bedsheet set', 480], ['Kitchen rack', 290], ['Face wash', 130], ['GST', 46], ['Delivery', 40], ['Discount', -56]],
    ride: [['Cab fare', 620], ['Toll', 140], ['Parking', 80], ['GST', 42]],
    stay: [['Room', 640], ['Breakfast', 160], ['Extra bed', 120], ['GST', 80]],
    bulb: [['AC units', 460], ['Other units', 300], ['Fixed charge', 90], ['Tax', 50]],
    wifi: [['Monthly plan', 560], ['Movie pack', 200], ['Router rent', 90], ['GST', 100]],
    bill: [['Item one', 480], ['Item two', 290], ['Item three', 130], ['Tax', 50]],
  };
  const sampleKind = t => !t.trim() ? 'food' : catOf(t) !== 'bill' ? catOf(t) : /restaurant|cafe|coffee|party|breakfast|brunch/i.test(t) ? 'food' : /hotel|room|stay|airbnb|oyo|hostel|resort/i.test(t) ? 'stay' : /cab|taxi|uber|\bola\b|\bauto\b|petrol|fuel|\bbus\b|train|flight|travel|ride/i.test(t) ? 'ride' : /sho+p|cloth|dress|amazon|flipkart|myntra|\bmall\b|decor|furniture|gift/i.test(t) ? 'shop' : 'bill';
  function sampleLines(title, total) {
    const rows = SAMPLES[sampleKind(title)], sum = rows.reduce((t, [, p]) => t + p * 100, 0);
    if (!total) return rows.map(([n, p]) => [n, p * 100]);
    const whole = total % 100 || total < 20000 ? 1 : 100, fit = rows.map(([n, p]) => [n, Math.round(p * 100 * total / sum / whole) * whole]);
    fit[0][1] += total - fit.reduce((t, [, p]) => t + p, 0); // rounding goes on the first line, so it adds up exactly
    return fit;
  }
  function sampleBill() {
    const c = document.createElement('canvas'), x = c.getContext('2d'), rows = sampleLines(draft.title, draft.total), end = rows.length;
    c.width = 640; c.height = 276 + end * 64; x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 640, c.height); x.fillStyle = '#222'; x.font = 'bold 34px monospace'; x.fillText('SAMPLE BILL', 210, 70); x.font = '28px monospace';
    rows.concat([['TOTAL', draft.total || rows.reduce((t, [, p]) => t + p, 0)]]).forEach(([n, p], i) => { const y = 160 + i * 64 + (i === end ? 20 : 0); if (i === end) x.fillRect(40, y - 44, 560, 2); x.textAlign = 'left'; x.fillText(n, 40, y); x.textAlign = 'right'; x.fillText((p / 100).toFixed(2), 600, y); });
    c.toBlob(readPhoto, 'image/png');
  }

  // ---------- Mic ----------
  // Whatever language was spoken, the box shows simple English, so everyone on the bill can read it.
  const join = (before, t) => (before + ' ' + Checks.hide(t)).trim();
  // While the person speaks, the English so far is shown again and again. One request at a time, and slower for long talks, to keep the cost low.
  async function live(me, before, hear) {
    const from = Date.now();
    while (rec === me && !me.over) {
      await new Promise(ok => setTimeout(ok, 800 + (Date.now() - from) / 12));
      if (rec !== me || me.over) return;
      // A miss here is harmless: the full recording is read once more at the end.
      const got = await hear().catch(() => { me.slow = true; });
      if (rec !== me || me.over) return;
      if (got) { me.slow = false; words[me.key] = join(before, got); }
      if (got || me.slow) render();
    }
  }
  async function heard(key, before, spoken) {
    spoken = Checks.hide(spoken).trim();
    if (spoken) {
      rec = { key, reading: true, stop() {} }; render();
      try { const { text } = await api({ kind: 'english', text: spoken }); words[key] = join(before, text || spoken); }
      catch { words[key] = join(before, spoken); errors[key] = 'I couldn’t turn this into English, so these are your own words. You can still send them.'; }
    }
    rec = null; render(); if (key.split(':')[0] === S.me) $('.write textarea')?.focus();
  }
  async function mic(key) {
    if (rec) return rec.stop();
    const before = words[key] || '';
    if (AI) {
      let spoken = '', done = '';
      const me = rec = { key, stop: AI.stop }; errors[key] = '';
      AI.listen(t => { spoken = t.slice(before.length).trim(); }, why => { me.over = true; if (why) errors[key] = why; heard(key, before, spoken); }, before, S.lang);
      live(me, before, async () => { if (!spoken || spoken === done) return ''; const now = spoken, { text } = await api({ kind: 'english', text: now }); done = now; return text; });
      return render();
    }
    const Sound = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !Sound) { errors[key] = 'This browser can’t record. Please type instead.'; return render(); }
    // Made inside the tap, because iPhones only start sound after a tap.
    const ctx = new Sound();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { ctx.close(); errors[key] = 'The mic is blocked. Allow it in your browser, or type instead.'; return render(); }
    if (rec) { stream.getTracks().forEach(t => t.stop()); return ctx.close(); }
    ctx.resume();
    // Plain sound (WAV) can be read at any moment in every browser. A half-finished MediaRecorder file can't.
    const from = ctx.createMediaStreamSource(stream), tap = ctx.createScriptProcessor(4096, 1, 1), bits = [];
    tap.onaudioprocess = ev => bits.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
    from.connect(tap); tap.connect(ctx.destination);
    const sound = () => new Promise(ok => { const f = new FileReader(); f.onload = () => ok({ kind: 'voice', type: 'audio/wav', data: f.result.split(',')[1] }); f.readAsDataURL(new Blob([wav(bits, ctx.sampleRate)])); });
    let last = '';
    const me = rec = { key, stop: async () => {
      if (me.over) return;
      me.over = true; clearTimeout(limit); tap.disconnect(); from.disconnect(); stream.getTracks().forEach(t => t.stop()); ctx.close(); rec = { key, reading: true, stop() {} }; render();
      try {
        const { text } = await api(await sound());
        if (!text) throw new Error('I didn’t hear anything. Please try again.');
        errors[key] = '';
        await heard(key, before, text);
      } catch (err) { errors[key] = err.message; rec = null; render(); }
    } };
    const limit = setTimeout(me.stop, 60000);
    errors[key] = ''; render();
    live(me, before, async () => { if (!bits.length) return ''; const { text, english } = await api({ ...await sound(), live: true, last }); last = text; return english; });
  }
  // 16,000 samples a second, one channel: small, and enough for speech.
  function wav(bits, rate) {
    const step = Math.max(1, rate / 16000), all = new Float32Array(bits.reduce((n, b) => n + b.length, 0));
    bits.reduce((at, b) => (all.set(b, at), at + b.length), 0);
    const n = Math.floor(all.length / step), v = new DataView(new ArrayBuffer(44 + n * 2)), put = (at, t) => [...t].forEach((c, k) => v.setUint8(at + k, c.charCodeAt(0)));
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    const hz = Math.round(rate / step); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * 2, true);
    for (let k = 0; k < n; k++) {
      const a = Math.floor(k * step), b = Math.max(a + 1, Math.floor((k + 1) * step));
      let t = 0; for (let m = a; m < b; m++) t += all[m] || 0;
      v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, t / (b - a))) * 32767, true);
    }
    return v;
  }

  // ---------- Pieces of screen ----------
  const P = {
    back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', pen: '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500"/>', next: '<path d="M9 5l7 7-7 7"/>', gem: '<path d="M6 4h12l3 5-9 11L3 9z" fill="#c9a9ee" stroke="none"/><path d="M3 9h9v11z" fill="#8a55cf" stroke="none"/><path d="M12 9h9l-9 11z" fill="#5f34a3" stroke="none"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>', plus: '<circle cx="10" cy="8" r="3.500"/><path d="M3 20c0-5 3.500-6.500 7-6.500 1.500 0 3 .3 4 1M18 14v7M14.500 17.500h7"/>', plane: '<path d="M21 16v-2l-8-5V3.500a1.500 1.500 0 00-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z" transform="rotate(45 12 12)"/>', heart: '<path d="M12 20S3.500 15 3.500 9A4.500 4.500 0 0112 6.700 4.500 4.500 0 0120.500 9c0 6-8.500 11-8.500 11z"/>', notes: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h.01M8 12h.01M8 15h.01M11 9h6M11 12h6M11 15h6"/>', campl: '<path d="M20 12V8a2 2 0 00-2-2h-2l-1-2H9L8 6H6a2 2 0 00-2 2v9a2 2 0 002 2h8"/><circle cx="12" cy="12.500" r="3.200"/><path d="M19 15.500v6M16 18.500h6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 7 9-7"/>', phone: '<path d="M6 3h3l2 5-2.500 1.500a12 12 0 006 6L16 13l5 2v3a3 3 0 01-3 3C10 21 3 14 3 6a3 3 0 013-3z"/>', search: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', tick: '<path d="M5 13l5 5L20 7"/>', friend: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z"/>',
    link: '<path d="M10 14.500a4.200 4.200 0 0 0 6 0l3.300-3.300a4.200 4.200 0 0 0-6-6L12 6.500M14 9.500a4.200 4.200 0 0 0-6 0l-3.300 3.300a4.200 4.200 0 0 0 6 6L12 17.500"/>', leave: '<rect x="4" y="4" width="16" height="16" rx="1.500"/><path d="M16 12H8M11 8.500 7.500 12l3.500 3.500"/>', equal: '<path d="M5 9.500h14M5 15h14" stroke-width="2.400"/>',
    debts: '<circle cx="4.500" cy="6.500" r="2.500"/><circle cx="19.500" cy="6.500" r="2.500"/><circle cx="12" cy="18.500" r="2.500"/><path d="M9 6.500h6M6.500 10l3 5M17.500 10l-3 5" stroke-dasharray=".2 2.600"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M10.300 3h3.400l.5 2.500 1.700.7 2.100-1.400 2.400 2.400-1.400 2.100.7 1.700 2.500.5v3.400l-2.500.5-.7 1.700 1.400 2.100-2.400 2.400-2.100-1.400-1.700.7-.5 2.500h-3.400l-.5-2.500-1.700-.7L6 21.600l-2.400-2.400L5 17.100l-.7-1.700-2.500-.5v-3.400l2.500-.5L5 9.300 3.600 7.200 6 4.800l2.100 1.400 1.700-.7z" transform="matrix(.86 0 0 .86 1.800 1.300)"/>',
    group: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="7.500" r="3.500"/><path d="M2 20c0-4 3-6 6-6 1.500 0 3 .5 4 1.500M9 20c0-4 3-6 7-6s6 2 6 6z"/>', act: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 13h4l3-5 3 8 2-3h4"/>',
    ai: '<g class="star" fill="currentColor" stroke="none"><path d="M10.500 3.500c.8 5.500 3 7.700 8.500 8.500-5.500.8-7.700 3-8.500 8.500-.8-5.500-3-7.700-8.500-8.500 5.500-.8 7.700-3 8.500-8.500z"/><path d="M19 1.800c.3 2 1.200 2.900 3.200 3.200-2 .3-2.900 1.200-3.200 3.200-.3-2-1.200-2.900-3.200-3.200 2-.3 2.900-1.200 3.200-3.200z"/></g>', bill: '<path d="M5 3l2 1.500L9.500 3 12 4.500 14.500 3 17 4.500 19 3v18l-2-1.500-2.500 1.500-2.500-1.500L9.500 21 7 19.500 5 21zM8.500 9h7M8.500 13h7"/>',
    bulb: '<path d="M9 17c0-3-3-4-3-8a6 6 0 0112 0c0 4-3 5-3 8zM10 21h4"/>', wifi: '<path d="M3 9c5-5 13-5 18 0M6.500 13c3-3 8-3 11 0M12 18h.01"/>', cart: '<path d="M3 4h3l2 11h10l2-8H7"/><circle cx="9.500" cy="19" r="1.500"/><circle cx="16.500" cy="19" r="1.500"/>',
    food: '<path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21v-7h-3V8c0-3 1-5 3-5z"/>', home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', stop: '<rect x="7" y="7" width="10" height="10" fill="currentColor"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  };
  const OLD = { food: 'dining', cart: 'groceries', bulb: 'electricity', wifi: 'internet' };
  const kindOf = e => e.icon || OLD[e.cat] || 'general', draftKind = () => draft.icon || Cats.guess(draft.title);
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const face = (id, s = '') => id === 'ai' ? `<span class="face ai ${s}" aria-hidden="true">${ic('ai')}</span>` : `<span class="face ${id === 's' ? 's_' : FIRST.includes(id) ? id : 'x' + IDS.indexOf(id) % 5} ${s}" aria-hidden="true">${esc([...(NAME[id] || '?')][0].toUpperCase())}</span>`;
  const btn = (act, label, cls = '', data = '') => `<button class="btn ${cls}" data-act="${act}" ${data}>${label}</button>`;
  const top = (l, title, r = '<span></span>') => `<header class="top">${l}<h1>${title}</h1>${r}</header>`;
  const backBtn = `<button class="round" data-act="back" aria-label="Back">${ic('back')}</button>`;
  const when = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  // What someone owes or gets back, one line for each currency. Nothing is converted.
  const owedIn = (bills, f) => byCurrency(bills).map(([c, l]) => [c, f(balances(l, IDS))]).filter(([, n]) => n);
  const ends = (pairs, plus, minus, none) => pairs.length ? `<span class="ends">${pairs.map(([c, n]) => `<span class="end ${n > 0 ? 'get' : 'owe'}"><span>${n > 0 ? plus : minus}</span><b>${rs(Math.abs(n), c)}</b></span>`).join('')}</span>` : `<span class="end">${none}</span>`;
  const headline = (bills = myBills()) => { const all = owedIn(bills, b => b.total(S.me)); return `<h2 class="big">${all.length ? `Overall, ${list(all.map(([c, n]) => `you ${n > 0 ? 'are owed' : 'owe'} <span class="${n > 0 ? 'get' : 'owe'}">${rs(Math.abs(n), c)}</span>`))}` : 'You are all settled up!'}</h2>`; };
  const allBills = e => btn('bills', 'Back to all bills', 'plain tiny', `data-gid="${e.gid || 1}"`);
  const status = e => !e.dispute || e.dispute.status === 'taken back' ? '' : open(e) ? `<span class="chip">${e.dispute.waiting.includes(S.me) ? 'Needs your answer' : 'Being discussed'}</span>` : e.dispute.status === 'agreed' ? `<span class="chip ok">${e.dispute.by ? `${NAME[e.dispute.by]} decided` : 'Agreed'}</span>` : '<span class="chip no">Not agreed</span>';
  function nav(on, add = true) {
    const n = waitingForMe().length;
    return `${add ? `<button class="fab" data-act="add">${ic('bill')}Add expense</button>` : ''}<nav class="bar" aria-label="Main">${[['friends', 'friend', 'Friends'], ['groups', 'group', 'Groups'], ['ai', 'ai', 'AI'], ['activity', 'act', 'Activity'], ['account', 'friend', 'Account']].map(([v, i, l]) => `<button data-act="tab" data-v="${v}" ${v === 'ai' ? `class="buddy ${n ? 'call' : ''}"` : ''} ${v === on ? 'aria-current="page"' : ''}>${v === 'ai' ? `<span class="orb">${ic('ai')}</span>` : v === 'account' ? face(S.me, 'me-dot') : ic(i)}${l}${v === 'ai' && n ? `<i aria-label="${n} need your answer">${n}</i>` : ''}</button>`).join('')}</nav>`;
  }
  const row = (e, sub) => {
    const back = e.paidBy === S.me, n = back ? IDS.reduce((t, i) => t + leftOf(e, i), 0) : leftOf(e, S.me), took = n < 0 !== back;
    return `<button class="row" data-act="open" data-id="${e.id}">${Cats.pic(kindOf(e))}<span class="mid"><div>${esc(e.title)}</div><small>${sub || `${who(e.paidBy)} paid ${rs(e.total, curOf(e))}`}</small> ${status(e)}</span>${n === 0 ? `<span class="end">${back ? 'all paid back' : e.shares[S.me] ? 'you paid' : 'nothing to pay'}</span>` : `<span class="end ${took ? 'get' : 'owe'}"><span>${n < 0 ? (back ? 'you owe' : 'you get back') : back ? 'you lent' : 'you owe'}</span><b>${rs(Math.abs(n), curOf(e))}</b></span>`}</button>`;
  };
  const searchBtn = `<button class="round" data-act="go" data-v="search" aria-label="Search">${ic('search')}</button>`;

  const friendRow = (i, bills, edit) => { const alone = !groups().some(g => g.who.includes(i)); return `<div class="row">${face(i)}<span class="mid"><div>${esc(NAME[i])}</div>${alone ? '<small>Not in a group yet</small>' : ''}</span>${alone ? '' : ends(owedIn(bills, b => b.net(S.me, i)), 'owes you', 'you owe', 'settled up')}${edit ? binFor(i) : ''}</div>`; };
  const newFace = n => { const i = known().find(x => NAME[x] === n); return `<span class="newface">${i ? face(i) : `<span class="face new" aria-hidden="true">${esc([...n][0].toUpperCase())}</span>`}<button data-act="unpick" data-v="${esc(n)}" aria-label="Don’t add ${esc(n)}">${ic('x')}</button></span>`; };
  const groupPic = g => `<span class="pic home ${g.type}">${ic(TYPES[g.type][0])}</span>`;
  // The made-up phone book on the Add friends page.
  function contacts(v) {
    const q = String(v.cq || '').trim(), on = v.pick || [], fits = n => n.toLowerCase().includes(q.toLowerCase()), g = v.gid && groupOf(v);
    const line = (n, pic, sub) => `<button class="row" data-act="contact" data-v="${esc(n)}" aria-pressed="${on.includes(n)}">${pic}<span class="mid"><div>${esc(n)}</div>${sub}</span>${on.includes(n) ? `<span class="ring on">${ic('tick')}</span>` : '<span class="ring"></span>'}</button>`;
    const mates = g ? known().filter(i => !g.who.includes(i) && fits(NAME[i])).map(i => line(NAME[i], face(i), '')).join('') : '';
    const rows = CONTACTS.filter(n => !known().some(i => NAME[i] === n) && n !== NAME[S.me] && fits(n)).map(n => line(n, '', '<small>Made-up contact</small>')).join('');
    return (mates && `<h2 class="part-h">Friends on Splitwise</h2>${mates}`) + (rows && `<h2 class="part-h">From your contacts</h2>${rows}`) || `<p class="soft" style="margin-top:18px">${q ? `No one called “${esc(q)}”. Tap “Add a new contact” above.` : 'All sample contacts are already your friends.'}</p>`;
  }
  const groupRow = g => `<button class="row" data-act="group" data-gid="${g.id}">${groupPic(g)}<span class="mid"><div>${esc(g.name)}</div><small>${esc(crewNames(g))}</small></span>${ends(owedIn(billsIn(g), b => b.total(S.me)), 'you are owed', 'you owe', billsIn(g).length ? 'settled up' : 'no bills yet')}</button>`;
  // Looks at bill names, items, the payer, amounts and groups. Private chats are never searched.
  function hits(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return '<p class="soft" style="margin-top:18px">Try “nachos”, “Sana” or “900”.</p>';
    const has = (...t) => t.some(x => String(x).toLowerCase().includes(q)), num = q.replace(/[₹$€£฿,\s]/g, '');
    const g = myGroups().filter(x => has(x.name, crewNames(x))), b = myBills().filter(e => has(e.title, NAME[e.paidBy], NAME[e.addedBy], ...(e.items || []).map(i => i.name)) || (/^\d+$/.test(num) && String(e.total / 100).startsWith(num)));
    const found = e => { const i = (e.items || []).filter(x => has(x.name)); return `${who(e.paidBy)} paid ${rs(e.total, curOf(e))} · ${when(e.date)}${i.length ? `<br>Has ${esc(list(i.map(x => x.name)))}` : ''}`; };
    return g.map(groupRow).join('') + known().filter(i => has(NAME[i])).map(i => friendRow(i, myBills())).join('') + b.map(e => row(e, found(e))).join('') || `<p style="margin-top:18px">Nothing found for “${esc(q)}”.</p>`;
  }
  const reason = (lines, e) => (lines || []).map(l => `${esc(l.item)} ${rs(l.amount, curOf(e))}${l.half ? ' (tasted, half share)' : l.with.length > 1 ? ` (${l.with.length} people)` : ''}`).join('<br>') || 'Had nothing here';

  const kinds = v => {
    const now = v.id ? kindOf(find(v.id)) : draftKind();
    return Cats.search(v.kq).map(([g, l]) => `<h2 class="part-h">${g}</h2>${l.map(c => `<button class="row line" data-act="setcat" data-v="${c.id}" aria-pressed="${c.id === now}">${Cats.pic(c.id)}<span class="mid">${c.name}</span>${c.id === now ? `<span class="get">${ic('tick')}</span>` : ''}</button>`).join('')}`).join('') || '<p class="soft" style="margin-top:20px">No category with that name.</p>';
  };
  const SCREENS = {
    friends: () => { const b = myBills(); return top(searchBtn, '<span class="sr">Friends</span>', btn('go', 'Add friends', 'pill', 'data-v="newfriend"')) + `<div class="scroll nav">${headline()}${known().map(i => friendRow(i, b, true)).join('')}</div>` + nav('friends'); },
    newfriend: v => { const on = v.pick || []; return top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, v.gid ? 'Add group members' : 'Add friends') + `<div class="scroll ${on.length ? 'roomy' : ''}"><label class="seek">${ic('search')}<input type="search" data-in="cq" aria-label="Search contacts" autocomplete="off" value="${esc(v.cq || '')}"></label>${v.oops ? `<p class="err" role="alert">${v.oops}</p>` : ''}
      ${on.length ? `<h2 class="part-h">People to add</h2><div class="chips">${on.map(n => `<div>${newFace(n)}<small>${esc(n)}</small></div>`).join('')}</div>` : ''}
      <button class="row newc" data-act="newcontact">${ic('plus')}<span class="mid">Add a new contact to Splitwise</span></button>
      <div id="contacts">${contacts(v)}</div></div>${on.length ? `<div class="under-btn">${btn('review', 'Next', 'go')}</div>` : ''}`; },
    review: () => {
      const { pick: on = [], gid } = picking() || {}, mate = n => known().some(i => NAME[i] === n);
      return top(backBtn, 'Review') + `<div class="scroll roomy">${on.map(n => `<div class="row named-by">${newFace(n)}<span class="mid"><div>${esc(n)}</div><small>${mate(n) ? 'Already your friend' : 'Made-up contact, no number'}</small></span><button class="edit" data-act="editname" data-v="${esc(n)}" ${mate(n) ? 'disabled' : ''}>Edit</button></div>`).join('')}<p class="mid-text soft" style="margin:22px 12px">In the real app, these people would be told that you added them ${gid ? 'to your group' : 'as a friend'}. This demo sends nothing. You can ${gid ? 'start adding expenses' : 'put them in a group'} right away.${gid && billsIn(groupOf({ gid })).length ? ' Old bills stay as they are.' : ''}</p></div><div class="under-btn">${btn('befriend', gid ? 'Add members' : 'Add friends', 'go')}</div>`;
    },
    newcontact: v => top(`<button class="round" data-act="back" aria-label="Back">${ic('back')}</button>`, v.edit ? 'Edit contact' : 'Add new contact', `<button class="round go" form="page" aria-label="Done">${ic('tick')}</button>`) + `<div class="scroll"><form id="page"><label class="under">Name<input data-in="fname" aria-label="Friend’s first name or nickname" maxlength="20" autocomplete="off" value="${esc(v.fname || '')}"></label>${v.oops ? `<p class="err" role="alert">${v.oops}</p>` : ''}${contact()}<p class="small" style="margin:18px 0 20px">Use a made-up name. Nobody is contacted and no invite is sent. The new person appears under “View as”. To share bills, put them in a group.</p></form></div>`,
    groups: () => top(searchBtn, '<span class="sr">Groups</span>', btn('go', 'Create group', 'pill', 'data-v="newgroup"')) + `<div class="scroll nav">${headline()}${myGroups().map(groupRow).join('') || '<p class="soft">You are not in a group yet. Tap “Create group” to start one.</p>'}${myBills().length ? `<button class="row sumup" data-act="sum">${face('ai')}<span class="mid"><div>Sum up my expenses</div><small>AI summary and all bills in one place</small></span></button>` : ''}</div>` + nav('groups'),
    newgroup: v => top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, v.gid ? 'Edit group' : 'Create a group', `<button class="round go" form="page" aria-label="Done">${ic('tick')}</button>`) + `<div class="scroll"><form id="page"><div class="named"><button type="button" class="photo" data-act="note" data-t="${SIM}in the real app you would add a group photo here. This demo doesn’t collect photos of people." aria-label="Add a group photo">${ic('campl')}</button><label class="under">Group name<input data-in="gname" aria-label="Group name" maxlength="30" autocomplete="off" value="${esc(v.gname || '')}"></label></div>${v.oops ? `<p class="err" role="alert">${esc(v.oops)}</p>` : ''}
      <h2 class="part-h light">Type</h2><div class="types">${Object.entries(TYPES).map(([k, [i, l]]) => `<button type="button" data-act="type" data-v="${k}" aria-pressed="${v.type === k}">${ic(i)}${l}</button>`).join('')}</div></form></div>`,
    members: v => {
      const g = groupOf(v), b = billsIn(g), stay = whyStay(g), keep = v.sure && whyKeepGroup(g);
      const line = (i, l, act, data = '', cls = '') => `<button class="row newc ${cls}" data-act="${act}" ${data}><span class="spot">${ic(i)}</span><span class="mid">${l}</span></button>`;
      const other = t => `data-t="${SIM}${t}"`;
      return top(backBtn, 'Group settings') + `<div class="scroll nav settings"><div class="row whole">${groupPic(g)}<span class="mid"><div>${esc(g.name)}</div></span><button class="edit" data-act="editgroup" data-gid="${g.id}">Edit</button></div>
        <h2 class="part-h">Group members</h2>${line('plus', 'Add people to group', 'addto', `data-gid="${g.id}"`)}${line('link', 'Invite via link', 'note', other('in the real app this shares a link so people can join. This demo sends nothing.'))}
        ${g.who.map(i => `<${i === S.me ? 'div class="row"' : `button class="row" data-act="person" data-v="${i}" aria-expanded="${v.open === i}"`}>${face(i)}<span class="mid"><div>${esc(NAME[i])}</div><small>${i === S.me ? 'You' : 'Made-up flatmate, no email'}</small></span>${ends(owedIn(b, x => x.total(i)), 'gets back', 'owes', b.length ? 'settled up' : 'no expenses')}</${i === S.me ? 'div' : 'button'}>${v.open === i ? `<div class="btns under-row">${btn('drop', ic('bin') + 'Remove from group', 'plain', `data-v="${i}" data-gid="${g.id}" aria-label="Remove ${esc(NAME[i])} from this group"`)}</div>` : ''}`).join('')}
        <h2 class="part-h">Advanced settings</h2>${line('debts', 'Simplify group debts<span class="switch-off" aria-hidden="true"></span>', 'note', other('Simplify group debts is a part of Splitwise that this demo doesn’t copy.'))}<p class="says">Automatically combines debts to reduce the total number of repayments between group members.</p>
        ${line('equal', 'Default split <span class="chip pro">PRO</span>', 'note', other('Default split is a Splitwise Pro setting that this demo doesn’t copy. New bills start as paid by you and split equally.'), 'lilac')}<p class="says white">Paid by you and split equally</p><p class="says white">New expenses you add to this group will default to this setting, which is personal, not group-wide.</p>
        ${line('leave', 'Leave group', 'leave', stay ? 'disabled' : '')}${stay ? `<p class="says">${stay}</p>` : ''}${v.sure === 'leave' && !stay ? `<div class="block sure" role="alert"><p>Leave “${esc(g.name)}”? You won’t see it any more. Someone in the group can add you again.</p><div class="btns">${btn('closegroup', 'Leave', 'del', 'data-v="leave"')}${btn('surenot', 'Stay', 'plain')}</div></div>` : ''}
        ${line('bin', 'Delete group', 'askgroup', '', 'danger')}${v.sure === 'delete' ? `<div class="block sure" role="alert"><p>${keep || `Delete “${esc(g.name)}”${b.length ? ` and its ${b.length === 1 ? 'bill' : `${b.length} bills`}` : ''}? It goes away for everyone in it. This can’t be undone.`}</p><div class="btns">${keep ? btn('surenot', 'OK', 'plain') : btn('closegroup', 'Delete', 'del', 'data-v="delete"') + btn('surenot', 'Keep it', 'plain')}</div></div>` : ''}</div>` + nav('groups', false);
    },
    search: v => top(backBtn, 'Search') + `<div class="scroll nav"><form role="search"><input class="find" type="search" data-in="q" aria-label="Search bills, items, people and groups" placeholder="Bill, item, person or group" autocomplete="off" value="${esc(v.q || '')}"></form><div id="hits" aria-live="polite">${hits(v.q)}</div></div>` + nav('groups', false),
    summary: () => {
      const key = S.me + 'sum', bills = myBills(), cash = byCurrency(bills);
      return top(backBtn, `Summary<small>${myGroups().length > 1 ? 'All groups' : esc(myGroups()[0]?.name || '')}</small>`) + `<div class="scroll nav"><div class="msg ai sumbox" aria-live="polite"><small>FairSplit</small><div class="bub ${busy[key] ? 'dots' : ''}" ${busy[key] ? 'aria-label="Reading"' : ''}>${busy[key] ? '<span></span><span></span><span></span>' : esc(sums[S.me]?.text || errors[key] || 'No bills yet.')}</div>${errors[key] && !busy[key] ? `<div>${btn('resum', 'Try again', 'plain')}</div>` : ''}</div>
        <h2 class="h sub">You and each flatmate</h2>${known().map(i => friendRow(i, bills)).join('')}
        <h2 class="h sub">All bills: ${bills.length}, total ${list(cash.map(([c, l]) => rs(l.reduce((t, e) => t + e.total, 0), c)))}</h2>${cash.length > 1 ? '<p class="small">Each currency is counted on its own. Nothing is converted.</p>' : ''}${bills.map(e => row(e, `${who(e.paidBy)} paid ${rs(e.total, curOf(e))} · ${when(e.date)}`)).join('')}</div>` + nav('groups', false);
    },
    group: v => {
      const g = groupOf(v), b = billsIn(g), real = l => btn('note', l, 'plain', `data-t="${SIM}${l} is a part of Splitwise that this demo doesn’t copy."`);
      return `<div class="scroll nav cover"><header class="hero"><div>${backBtn}<button class="round" data-act="members" data-gid="${g.id}" aria-label="Group settings">${ic('gear')}</button></div><h1>${esc(g.name)}</h1>${g.who.length > 1 ? `<small>${esc(crewNames(g))}</small>` : ''}</header><div class="strip">${['Settle up', 'Charts', 'Balances', 'Totals'].map(real).join('')}</div><div class="inner">
        ${g.who.length < 2 ? `<div class="alone"><p>You’re the only one here!</p>${btn('addto', ic('plus') + 'Add members', 'go', `data-gid="${g.id}"`)}${btn('note', 'Share a link', 'plain', `data-t="${SIM}in the real app this shares a link so people can join. This demo sends nothing."`)}</div>` : ''}
        ${b.length ? headline(b) + b.map(e => row(e)).join('') : g.who.length > 1 ? '<p class="soft" style="margin-top:12px">No bills here yet. Tap “Add expense” to add the first one.</p>' : ''}</div></div>` + nav('groups');
    },
    ai: () => {
      const mine = waitingForMe(), all = myBills().filter(e => crew(e).includes(S.me)), rest = all.filter(e => open(e) && !mine.includes(e)), done = all.filter(e => e.dispute && !open(e));
      const part = (t, a, sub) => a.length ? `<h2 class="h sub">${t}</h2>${a.map(e => `<button class="row" data-act="chat" data-id="${e.id}" data-tab="shared">${Cats.pic(kindOf(e))}<span class="mid"><div>${esc(e.title)}</div><small>${sub(e)}</small></span>${status(e)}</button>`).join('')}` : '';
      const by = e => `Raised by ${who(e.dispute.raiser).replace('You', 'you')} · ${rs(e.total, curOf(e))}`;
      return top(backBtn, 'FairSplit<small>Who had what, settled fairly</small>') + `<div class="scroll nav"><p class="soft">Bills that people asked to recheck, one chat for each. The AI explains each side. Only people can change an amount.</p>${mine.length + rest.length + done.length ? '' : '<p style="margin-top:24px">Nothing to recheck. If a share looks wrong, open the bill and tap “Not all mine?”</p>'}${part('Needs your answer', mine, by)}${part('Waiting for others', rest, e => 'Waiting for ' + list(e.dispute.waiting.map(i => NAME[i])))}${part('Finished', done, by)}</div>` + nav('ai');
    },
    activity: () => top(searchBtn, '<span class="sr">Activity</span>') + `<div class="scroll nav"><h2 class="page">Recent activity</h2>${S.log.slice(0, 40).map(l => {
      const live = find(l.exp), e = live || (S.trash || []).find(x => x.id === l.exp);
      if (!e || !groupOf(e).who.includes(S.me)) return '';
      const back = e.paidBy === S.me, n = back ? e.total - e.shares[S.me] : e.shares[S.me], money = /^(added|deleted)$/.test(l.what) && n ? `<div class="${back ? 'get' : 'owe'}">${l.what === 'deleted' ? '<s>' : ''}${back ? 'You get back' : 'You owe'} ${rs(n, curOf(e))}${l.what === 'deleted' ? '</s>' : ''}</div>` : '';
      const text = `${Cats.pic(kindOf(e), face(l.who, 'pin'))}<span class="mid"><div><b>${who(l.who)}</b> ${l.what} <b>“${esc(e.title)}”</b> in <b>“${esc(groupOf(e).name)}”</b></div>${money}<small>${when(l.at)}</small></span>`;
      return live ? `<button class="row act" data-act="open" data-id="${e.id}">${text}</button>` : `<div class="row act">${text}${l.what === 'deleted' && e.addedBy === S.me ? btn('restore', 'Bring back', 'plain tiny', `data-id="${e.id}"`) : ''}</div>`;
    }).join('')}</div>` + nav('activity'),
    account: () => {
      const line = (l, say, icon = '') => `<button class="row line" data-act="note" data-t="${esc(say)}">${icon}<span class="mid">${l}</span>${ic('next')}</button>`, own = x => `${x} is Splitwise’s own page. It is not part of this idea, so it does nothing here.`;
      return top(searchBtn, '<span class="sr">Account</span>') + `<div class="scroll nav"><h2 class="page">Account</h2>
        <div class="row">${face(S.me, 'xl')}<span class="mid"><div>${NAME[S.me]}</div><small>Made-up flatmate, no login</small></span></div>
        <div class="pro">${ic('gem')}<p>Do more with <b>Splitwise</b> Pro.</p>${btn('note', 'Get Splitwise Pro', '', 'data-t="Nothing is sold here. Our idea: reading bill photos would be a Pro feature. Talking to the AI would be free."')}</div>
        ${line('Scan code', own('Scan code'), ic('qr'))}${line('Splitwise Pro', 'Our idea: reading bill photos would be a Pro feature. Talking to the AI would be free.', ic('gem'))}
        <h2 class="part-h">Preferences</h2>
        <label class="row line"><span class="mid">AI language</span><select data-act="lang">${LANGS.map(l => `<option value="${l}" ${l === S.lang ? 'selected' : ''}>${l === 'Auto' ? 'Same as me' : l}</option>`).join('')}</select></label>
        ${['Notifications', 'Security', 'Appearance'].map(l => line(l, own(l))).join('')}${line('Privacy', `Your entries stay in this browser. What you type, say or photograph goes to ${AI ? 'Claude' : 'OpenAI'} to be read. Don’t add real names, phone numbers or bank details.`)}
        <h2 class="part-h">Help &amp; Support</h2>${['Help center', 'Contact us', 'Rate Splitwise'].map(l => line(l, own(l))).join('')}
        <button class="logout" data-act="note" data-t="This demo has no login. Tap Reset at the top to start again.">Log out</button>
        <p class="foot-note">Student concept. Not made by Splitwise.<br>No real money. No messages are sent.</p></div>` + nav('account', false);
    },

    details: v => {
      const e = find(v.id), m = S.me, payer = e.paidBy === m, d = open(e), left = leftOf(e, m), gave = e.paid?.[m] || 0;
      // Only records money already paid outside the app. While a conflict is open the amount isn't final, so it waits.
      const canPen = !payer && (gave || (left > 0 && !d)), pen = canPen ? `<button class="round ${v.pen ? 'on' : ''}" data-act="pen" aria-label="Update payment" aria-expanded="${!!v.pen}">${ic('pen')}</button>` : '';
      const pay = !v.pen || !canPen ? '' : `<div class="block sure"><p>${gave ? `You paid ${rs(gave, curOf(e))}${left > 0 ? `. ${rs(left, curOf(e))} left.` : '.'}` : `Already paid ${NAME[e.paidBy]} outside the app?`} <span class="small">This only keeps a record. No money moves.</span></p>
        ${v.pen === 'part' ? `<form class="part"><label>How much did you pay${gave ? ' now' : ''}?<span><b>${CURRENCIES[curOf(e)][0]}</b><input data-in="part" inputmode="decimal" autocomplete="off" value="${esc(v.part || '')}"></span></label>${v.oops ? `<p class="err" role="alert">${v.oops}</p>` : ''}<div class="btns"><button class="btn go">Save</button>${btn('pen', 'Cancel', 'plain')}</div></form>`
          : `<div class="btns">${left > 0 && !d ? btn('paid', gave ? 'Paid the rest' : 'Mark as paid', 'go', `data-id="${e.id}"`) + btn('part', 'Partly paid', '') : ''}${gave ? btn('unpaid', 'Undo payment', 'plain', `data-id="${e.id}"`) : ''}</div>`}</div>`;
      const owing = i => { const n = leftOf(e, i), p = e.paid?.[i] || 0, me = i === m; return !p ? `${me ? 'You owe' : NAME[i] + ' owes'} ${rs(e.shares[i], curOf(e))}` : `${me ? 'You' : NAME[i]} paid ${rs(p, curOf(e))}${n > 0 ? `, ${rs(n, curOf(e))} left` : n < 0 ? `, gets back ${rs(-n, curOf(e))}`.replace('gets', me ? 'get' : 'gets') : ''}`; };
      const bin = e.addedBy === m ? `<button class="round" data-act="ask" aria-label="Delete this expense">${ic('bin')}</button>` : '';
      const stopped = v.sure && whyKeep(e);
      const sure = !v.sure ? '' : `<div class="block sure" role="alert"><p>${stopped || `Delete “${esc(e.title)}”? It goes away for everyone in ${esc(groupOf(e).name)}. You can bring it back from Activity.`}</p><div class="btns">${stopped ? btn('ask', 'OK', 'plain') : btn('delete', 'Delete', 'del', `data-id="${e.id}"`) + btn('ask', 'Keep it', 'plain')}</div></div>`;
      return top(backBtn, 'Details', `<span class="two">${bin}${pen}</span>`) + `<div class="scroll nav">${sure}${pay}<div class="exp"><button class="catbtn" data-act="cat" data-id="${e.id}" aria-label="Category: ${Cats.get(kindOf(e)).name}. Change">${Cats.pic(kindOf(e))}</button><div><h2>${esc(e.title)}</h2><strong>${rs(e.total, curOf(e))}</strong><br><small>Added by ${who(e.addedBy).replace('You', 'you')} on ${when(e.date)} · ${e.how}</small></div></div>
      ${d ? `<div class="block">${status(e)}<p style="margin-top:8px">${e.dispute.waiting.includes(m) ? `${NAME[e.dispute.raiser]} asked to recheck this bill. Your answer is needed.` : `Waiting for ${list(e.dispute.waiting.map(i => NAME[i])) || 'an answer'}.`} The old amounts stay until people agree.</p><div class="btns">${btn('chat', 'See both sides', 'ai', `data-id="${e.id}" data-tab="shared"`)}</div></div>` : ''}
      <div class="block"><div style="display:flex;gap:14px;align-items:center">${face(e.paidBy)}<span>${who(e.paidBy)} paid ${rs(e.total, curOf(e))}</span></div><div class="tree">${crew(e).map(i => `<div>${face(i, 's')}<span class="${i === m ? '' : 'soft'}">${owing(i)}${e.paid?.[i] ? (leftOf(e, i) > 0 ? ' <span class="chip">Partly paid</span>' : leftOf(e, i) ? '' : ' <span class="chip ok">Paid</span>') : e.accepted.includes(i) ? ' <span class="chip ok">Accepted</span>' : ''}${e.lines ? `<span class="why">${reason(e.lines[i], e)}</span>` : ''}</span></div>`).join('')}</div>
      ${crew(e).includes(m) ? '' : '<p class="small" style="margin-top:14px">You joined the group later, so you are not on this bill.</p>'}<div class="btns" ${crew(e).includes(m) ? '' : 'hidden'}>${!payer && !d ? (e.accepted.includes(m) || left <= 0 ? '' : btn('accept', `Accept ${rs(e.shares[m], curOf(e))}`, 'go', `data-id="${e.id}"`)) + btn('chat', 'Not all mine?', '', `data-id="${e.id}" data-tab="private" data-say="1"`) : ''}${btn('chat', ic('ai') + (myTalk(e).length ? 'Resume private chat' : 'Ask FairSplit'), 'plain', `data-id="${e.id}" data-tab="private"`)}</div></div>
      ${fair(e)}${e.items && !e.lines ? `<div class="block"><h2 class="h sub">On the bill</h2>${e.items.map(i => `<div style="display:flex;justify-content:space-between;padding:6px 0"><span>${esc(i.name)}</span><span>${rs(paise(i.price), curOf(e))}</span></div>`).join('')}</div>` : ''}<p class="mid-text" style="margin-top:18px">${allBills(e)}</p></div>` + nav('groups', false);
    },
    chat: v => {
      const e = find(v.id), sh = v.tab === 'shared', msgs = sh ? e.room : myTalk(e), key = keyOf(e, v.tab), d = open(e);
      const hello = v.say ? `Hi ${NAME[S.me]}. Tell me what you had from “${esc(e.title)}”. Type or speak in any language, but no phone or bank numbers.` : `Hi ${NAME[S.me]}. Ask me anything about “${esc(e.title)}”, or tell me if your share looks wrong.`;
      const starts = [e.paidBy === S.me ? 'How is this bill split?' : `Why do I owe ${rs(e.shares[S.me], curOf(e))}?`, 'What is on this bill?'];
      return top(backBtn, `${esc(e.title)}<small>${rs(e.total, curOf(e))} · ${who(e.paidBy)} paid</small>`) + `<div class="tabs" role="tablist"><button role="tab" data-act="ctab" data-v="private" aria-selected="${!sh}">Private chat</button><button role="tab" data-act="ctab" data-v="shared" aria-selected="${sh}">Group chat</button></div>
      <div class="sees"><span>${sh ? 'Everyone on this bill can see this' : 'Only you and FairSplit can see this'}</span>${allBills(e)}</div>
      <div class="scroll chat" aria-live="polite">${sh ? (msgs.length ? '' : '<p class="sys">Nothing to recheck on this bill. This chat opens for everyone when someone asks.</p>') : `<div class="msg ai"><small>FairSplit</small><div class="bub">${hello}</div></div>${msgs.length || v.say ? '' : `<div class="picks">${starts.map(t => `<button data-act="pick" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}`}${bubbles(e, msgs, v.tab)}${sh ? choices(e) + (choosing(e) || view().end ? '' : fair(e)) : ''}${waiting(key)}</div>${sh && !d ? '' : write(key, sh ? 'Tell your side…' : 'Type in any language…')}`;
    },
    add: () => top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, 'Add an expense', `<button class="round go" data-act="save" aria-label="Save">${ic('tick')}</button>`) + `<div class="scroll"><p style="padding-bottom:40px">With <b>you</b> and: ${shareable().length > 1 ? `<select data-act="ingroup" aria-label="Group">${shareable().map(g => `<option value="${g.id}" ${g.id === (draft.gid || 1) ? 'selected' : ''}>All of ${esc(g.name)}</option>`).join('')}</select>` : `<span class="chip no" style="font-size:15px">All of ${esc(groupOf(draft).name)}</span>`}</p><div class="field"><button class="catbtn low" data-act="cat" aria-label="Category: ${Cats.get(draftKind()).name}. Change">${Cats.pic(draftKind())}</button><input data-in="title" aria-label="What was it for?" placeholder="Enter a description" maxlength="60" value="${esc(draft.title)}"></div><div class="field"><button class="sq" data-act="go" data-v="currency" aria-label="Currency: ${CURRENCIES[curOf(draft)][1]}. Change">${CURRENCIES[curOf(draft)][0].trim()}</button><input class="amt" data-in="total" aria-label="Amount" inputmode="decimal" placeholder="0.00" value="${draft.total ? draft.total / 100 : ''}"></div>
      <p class="mid-text" style="margin-top:22px"><button class="btn plain say" style="border-radius:8px" data-act="go" data-v="split">Paid by ${who(draft.paidBy).replace('You', 'you')} and ${draft.mode === 'had' ? 'split by who had what' : MODES[draft.mode][1].toLowerCase()}</button></p><p class="mid-text small" style="margin:26px 0 10px">Did people have different things?</p><p class="mid-text"><button class="btn ai" data-act="had">${ic('ai')}Tell FairSplit who had what</button></p></div>`,
    category: v => top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, 'Category') + `<div class="scroll"><label class="seek">${ic('search')}<input type="search" data-in="kq" aria-label="Search categories" autocomplete="off" value="${esc(v.kq || '')}"></label><div id="kinds" aria-live="polite">${kinds(v)}</div></div>`,
    currency: () => top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, 'Choose currency') + `<div class="scroll"><p class="small" style="margin-bottom:8px">This is only for this bill. Nothing is converted.</p>${Object.entries(CURRENCIES).map(([c, [sign, name]]) => `<button class="row" data-act="currency" data-v="${c}" aria-pressed="${c === curOf(draft)}"><span class="sq coin">${sign.trim()}</span><span class="mid"><div>${name}</div><small>${c}</small></span>${c === curOf(draft) ? `<span class="get">${ic('tick')}</span>` : ''}</button>`).join('')}</div>`,
    split: () => {
      const m = MODES[draft.mode], had = draft.mode === 'had', cut = draftSplit();
      const line = i => draft.mode === 'equal' ? `<button class="row" data-act="tick" data-v="${i}" aria-pressed="${!!draft.values.equal[i]}">${face(i)}<span class="mid">${NAME[i]}</span><span class="${draft.values.equal[i] ? 'get' : 'soft'}">${draft.values.equal[i] ? ic('tick') : 'Not included'}</span></button>` : `<div class="row">${face(i)}<span class="mid">${NAME[i]}</span><span>${{ exact: CURRENCIES[curOf(draft)][0], adjust: '+ ' + CURRENCIES[curOf(draft)][0] }[draft.mode] || ''}<input class="num" inputmode="decimal" aria-label="${NAME[i]}" data-in="val" data-v="${i}" placeholder="0" value="${esc(draft.values[draft.mode][i] ?? '')}">${{ percent: ' %', shares: ' share(s)' }[draft.mode] || ''}</span></div>`;
      return top(`<button class="round" data-act="back" aria-label="Close">${ic('x')}</button>`, 'Split options', `<button class="round go" data-act="back" aria-label="Done">${ic('tick')}</button>`) + `<div class="scroll ${had ? 'chat' : ''}"><div><label class="row">${face(draft.paidBy)}<span class="mid">Paid by</span><select data-act="payer">${crew(draft).map(i => `<option value="${i}" ${i === draft.paidBy ? 'selected' : ''}>${who(i)}</option>`).join('')}</select></label><div class="mid-text block"><b class="h split-h">${m[1]}</b><br>${m[2]}</div><div class="modes" style="margin-top:0">${Object.entries(MODES).map(([k, x]) => `<button class="${k === 'had' ? 'ai' : ''}" data-act="mode" data-v="${k}" aria-label="${x[1]}" aria-pressed="${k === draft.mode}">${x[0]}</button>`).join('')}</div></div>
      ${had ? `<div class="msg ai"><small>FairSplit</small><div class="bub">${draft.total ? `${esc(draft.title) || 'This bill'} is ${rs(draft.total, curOf(draft))}. ` : ''}What was bought, for how much, and who had what? Type, speak, or add a photo of the bill.</div></div><div class="picks"><button data-act="photo">${ic('cam')}Bill photo <span class="chip pro">PRO</span></button><button data-act="sample">Try a sample bill</button></div><p class="small">Cover any phone or card numbers first. The PRO label shows our idea; it is free in this demo.</p><input type="file" accept="image/*" hidden data-in="file">${bubbles(draft, myTalk(draft), 'adding')}${waiting(keyOf(draft, 'adding'))}` : crew(draft).map(line).join('')}</div>${had ? write(keyOf(draft, 'adding'), 'Type who had what…') : `<div class="foot" id="foot">${cut.ok ? foot(cut) : `<span class="soft">${cut.why}</span>`}</div>`}`;
    },
  };
  const foot = cut => Object.keys(cut.shares).map(i => `${NAME[i]} ${rs(cut.shares[i], curOf(draft))}`).join(' · ');
  const waiting = key => (busy[busyKey(key)] ? '<div class="msg ai"><small>FairSplit</small><div class="bub dots" aria-label="Reading"><span></span><span></span><span></span></div>' + (typeof busy[busyKey(key)] === 'string' ? `<p class="small" role="status">${busy[busyKey(key)]}</p>` : '') + '</div>' : '') + (errors[key] && !rec ? `<p class="err" role="alert">${esc(errors[key])}</p>${canRetry(key) ? `<div>${btn('retry', 'Try again', 'plain', `data-key="${key}"`)}</div>` : ''}` : '');
  const canRetry = key => { const [e, tab] = where(); return key === keyOf(e, tab) && IDS.includes((tab === 'shared' ? e.room : myTalk(e)).at(-1)?.from); };
  const write = (key, hint) => { const on = rec?.key === key; return `<div class="write">${on ? `<small role="status">${rec.reading ? 'Turning your voice into English…' : rec.slow ? 'Listening… live English isn’t working right now. It will appear after you tap the red button.' : 'Listening… speak any language. The English appears as you talk. Tap the red button when done.'}</small>` : ''}<form data-act="send"><button type="button" class="round ${on && !rec.reading ? 'rec' : ''}" data-act="mic" data-key="${key}" aria-label="${on ? 'Stop' : 'Speak'}" ${busy[busyKey(key)] || rec?.reading ? 'disabled' : ''}>${ic(on && !rec.reading ? 'stop' : 'mic')}</button><textarea data-in="words" data-key="${key}" aria-label="Message" maxlength="800" ${on ? 'readonly' : ''} placeholder="${on ? '' : hint}">${esc(words[key] || '')}</textarea><button class="round go" aria-label="Send" ${busy[busyKey(key)] || on ? 'disabled' : ''}>${ic('send')}</button></form></div>`; };

  // While people are choosing between splits it waits until one is final.
  // Asked right after someone taps Agree; the rest are asked once the split is final. A changed split asks again. Only the person who answers sees it, and it never changes an amount.
  const fair = e => {
    const d = e.dispute, live = open(e), v = d && (live ? d.votes?.[S.me] : d.prop.v);
    if (!crew(e).includes(S.me) || !(d?.status === 'agreed' || live && d.sides?.find(x => x.v === v)?.tapped?.includes(S.me))) return '';
    const said = d.fair?.[S.me]?.v === v ? d.fair[S.me].say : null, again = btn('fair', 'Change my answer', 'plain', `data-id="${e.id}"`);
    if (!said) return `<div class="block fair"><b>Did this split feel fair?</b><p class="small">Only you see your answer.</p><div class="btns">${btn('fair', 'Yes', 'plain', `data-id="${e.id}" data-v="yes"`)}${btn('fair', 'No', 'plain', `data-id="${e.id}" data-v="no"`)}</div></div>`;
    return `<div class="block fair" role="status"><b>${said === 'yes' ? 'You said it felt fair.' : 'You said it didn’t feel fair.'}</b><p class="small">Only you see this. ${live ? 'Your choice still counts.' : `The amounts stay the same${said === 'yes' ? '.' : ' unless people agree to a new split.'}`}</p><div class="btns">${said !== 'no' ? '' : live && view().n === 'chat' ? btn('side', 'Tell my side', 'go') : btn('chat', 'Tell my side', 'go', `data-id="${e.id}" data-tab="${live ? 'shared' : 'private'}" data-say="1"`)}${again}</div></div>`;
  };

  function bubbles(e, msgs, tab) {
    return msgs.map((m, n) => {
      if (m.from === 'sys') return `<p class="sys">${esc(m.text)}</p>`;
      const ai = m.from === 'ai', me = m.from === S.me, last = n === msgs.length - 1, asked = tab === 'shared' && open(e) && e.dispute.asked, live = !busy[busyKey(keyOf(e, tab))] && (asked ? n === msgs.findLastIndex(x => x.choices) : last);
      const picks = !live || !m.choices ? '' : asked && !asked.includes(S.me) ? `<p class="small hold">Waiting for ${list(asked.map(i => NAME[i]))} to answer</p>` : m.choices.length && (tab !== 'shared' || asked) ? `<div class="picks">${m.choices.map(t => `<button data-act="pick" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : '';
      const sofar = m.sofar?.length ? `<div class="card"><h3>So far</h3>${m.sofar.map(i => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(i.name)}${i.who.length ? ` <small>${list(i.who.map(w => NAME[w.id]))}</small>` : ''}</span><span>${i.price == null ? 'price?' : rs(paise(i.price), curOf(e))}</span></div>`).join('')}</div>` : '';
      const start = m.start && last && !busy[busyKey(keyOf(e, tab))] ? `<div class="start"><b>How should we split it?</b>${btn('bill', 'Not equal: choose who had what', 'go', 'data-v="pick"')}${btn('bill', 'Split equally', 'plain')}<p class="small">Or type or speak below. Example: “${NAME[crew(e).find(i => i !== S.me)]} didn’t have ${esc(((e.items || []).find(i => i.kind !== 'extra')?.name || 'pizza').toLowerCase())}”.</p></div>` : '';
      const offer = m.offer && last ? `<div class="picks">${btn('total', `Change my total to ${rs(m.offer, curOf(e))}`, 'plain')}${btn('total', `Keep ${rs(e.total, curOf(e))}`, 'plain', 'data-v="keep"')}</div>` : '';
      return `<div class="msg ${ai ? 'ai' : ''} ${me ? 'me' : ''} ${m.card || sofar ? 'wide' : ''}"><small>${ai ? 'FairSplit' : who(m.from)}</small>${m.text ? `<div class="bub">${esc(m.text)}${m.meaning ? `<span class="mean">Means: ${esc(m.meaning)}</span>` : ''}</div>` : ''}${m.card ? card(e, m.card, tab, n) : ''}${sofar}${picks}${start}${offer}</div>`;
    }).join('');
  }
  function card(e, c, tab, n) {
    const sh = tab === 'shared', adding = tab === 'adding', now = e.dispute?.prop;
    if (sh && (!now || c.v !== now.v)) return `<p class="small">${choosing(e) && e.dispute.sides?.some(x => x.v === c.v) ? 'This split is one of the choices at the end.' : 'An older suggestion. See the newer one below.'}</p>`;
    const p = sh ? now : c, said = p.items.filter(i => i.words), live = sh ? open(e) : c.state === 'draft';
    const quotes = [...new Map(said.map(i => [i.by + i.words, i])).values()];
    const before = i => e.dispute?.status === 'agreed' && sh ? null : e.shares[i];
    let acts = '';
    if (sh && live) {
      const need = p.need.filter(i => !p.yes.includes(i)), mine = need.includes(S.me);
      acts = `<p class="small">${choosing(e) ? 'See the choices at the end of this chat. ' : need.length ? `Still needs a yes from ${list(need.map(i => who(i).replace('You', 'you')))}. ` : ''}Nothing changes until then.</p>${e.dispute.asked ? `<p class="small">The AI has asked ${list(e.dispute.asked.map(i => who(i).replace('You', 'you')))} a question, so this split may change. You can agree after the answer.</p>` : ''}${choosing(e) ? '' : mine ? `<div class="btns" style="margin:0">${e.dispute.asked ? '' : btn('agree', 'Agree', 'go')}${btn('side', 'Tell my side', 'plain')}</div>` : ''}<div class="btns" style="margin:0">${p.half || !tastes(p.items).length ? '' : btn('middle', 'Suggest a middle option', 'plain')}${!choosing(e) && (p.need.includes(S.me) || e.dispute.raiser === S.me) ? btn('keep', e.dispute.raiser === S.me ? 'Take it back' : 'Keep old amounts', 'plain') : ''}</div>`;
    } else if (adding) acts = `<div class="btns" style="margin:0">${btn('use', 'Use this split', 'go', `data-n="${n}"`)}</div>`;
    else if (!sh && live) acts = `<div><small>The others will read:</small><div class="said">${esc(c.note)}</div></div><div class="btns" style="margin:0">${btn('raise', 'Ask to recheck', 'go', `data-n="${n}"`)}</div><p class="small">Not right? Fix it above, or just tell me.</p>`;
    else if (!sh) acts = '<p class="small">Sent to everyone on this bill.</p>';
    const rows = sh || !live ? '' : `${p.items.map((i, k) => `<div class="item"><div><span>${esc(i.name)}</span><span>${rs(paise(i.price), curOf(e))}</span></div>${i.kind === 'extra' ? '<small>Shared by what each person had</small>' : `<div class="tog">${crew(e).map(q => `<button data-act="tog" data-n="${n}" data-k="${k}" data-v="${q}" aria-pressed="${i.who.some(w => w.id === q)}">${NAME[q]}</button>`).join('')}</div>`}</div>`).join('')}`;
    return `<div class="card">${c.pick && rows ? `<h3>Who had what?</h3>${rows}` : ''}<h3>${adding ? 'New split' : sh && !live ? 'Suggested split' : 'New split, if people agree'}</h3><table><tr><th>Who</th>${adding || before(crew(e)[0]) == null ? '' : '<th>Now</th>'}<th>${adding ? 'Share' : 'New'}</th></tr>${crew(e).map(i => `<tr><td>${NAME[i]}<span class="why">${reason(p.lines[i], e)}</span></td>${adding || before(i) == null ? '' : `<td class="soft">${rs(before(i), curOf(e))}</td>`}<td><b>${rs(p.shares[i], curOf(e))}</b></td></tr>`).join('')}</table>
    ${p.total !== e.total && e.total && !adding ? `<p>The bill total would change from ${rs(e.total, curOf(e))} to ${rs(p.total, curOf(e))}.</p>` : ''}
    ${p.half ? '' : tastes(p.items).map(i => `<p class="small">${list(i.tasted.map(id => NAME[id]))} only tasted ${esc(i.name)}, so it isn’t in their share.</p>`).join('')}
    ${quotes.length ? `<div class="said">${quotes.map(i => `<div>${i.by ? NAME[i.by] + ' said: ' : ''}<q>${esc(i.words)}</q>${i.meaning ? `<span class="mean">Means: ${esc(i.meaning)}</span>` : ''}</div>`).join('')}</div>` : c.own ? '' : '<p class="small">This is the AI’s reading. Please check it.</p>'}
    ${!sh && live && !c.pick ? `<details ${c.fix ? 'open' : ''}><summary data-act="fix" data-n="${n}">Fix who had what</summary>${rows}</details>` : ''}${acts}</div>`;
  }

  // Which expense and chat the screen is showing.
  const where = () => { const v = view(); return v.n === 'chat' ? [find(v.id), v.tab] : [draft || {}, 'adding']; };

  function render(end) {
    const old = $('.scroll', app), y = old?.scrollTop, v = view(), same = render.v === v;
    app.innerHTML = SCREENS[v.n](v) + (toast ? `<div class="toast" role="status">${esc(toast)}</div>` : '');
    const s = $('.scroll', app);
    if (end === true && s?.classList.contains('chat')) { const m = [...s.querySelectorAll('.msg')].at(-1); s.scrollTop = m && m.offsetHeight > s.clientHeight * .8 ? m.offsetTop - s.offsetTop - 8 : s.scrollHeight; }
    else if (same && s) s.scrollTop = y;
    else if (s?.classList.contains('chat') && v.n === 'chat') s.scrollTop = s.scrollHeight;
    const pick = $('.choose', app); // the choices are long, so start at their top
    if (pick && (end === true || !same)) s.scrollTop = pick.offsetTop - s.offsetTop - 12;
    const told = pick && $('.done', pick); // someone who has chosen sees the choices and "You are done" together
    if (told && (end === true || !same)) s.scrollTop += Math.max(0, told.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom + 12);
    render.v = v;
    keepPlace();
    $('.switch').innerHTML = `<em>Student concept. Not made by Splitwise.</em><span>View as</span>${PEOPLE.map(p => `<button data-act="me" data-v="${p.id}" aria-pressed="${p.id === S.me}">${esc(p.name)}</button>`).join('')}<button class="again" data-act="reset">Reset</button>`;
    if (v.n === 'summary' && !errors[S.me + 'sum']) sumUp(); // a changed bill or a reload needs a new summary
  }

  function pickSide(v) { const [e] = where(); if (!open(e)) return; choose(e, v); save(); render(true); if (!choosing(e)) $('.fair', app)?.scrollIntoView({ block: 'end' }); }
  const ACT = {
    back, bills: d => { stack = [{ n: 'groups' }, { n: 'group', gid: +d.gid }]; toast = ''; render(); }, vote: d => { const [e] = where(); if (d.v !== 'old' && deciding(e)) { const x = e.dispute.sides.find(x => x.v === +d.v); if (x && unasked(e, x).length) choose(e, x.v); view().pick = +d.v; save(); return render(true); } pickSide(d.v === 'old' ? 'old' : +d.v); }, endno: () => { view().end = false; view().pick = null; render(true); }, endyes: () => { const [e] = where(), v = view().pick; view().end = false; view().pick = null; if (v) { decideOn(e, v); save(); render(true); if (!open(e)) $('.fair', app)?.scrollIntoView({ block: 'end' }); return; } if (boss(e) === S.me && open(e)) keepOld(e); save(); render(true); }, tab: d => { stack = d.v !== 'ai' ? [{ n: d.v }] : view().n === 'ai' ? stack : [...stack, { n: 'ai' }]; render(); }, go: d => go({ n: d.v }), open: d => go({ n: 'details', id: d.id }),
    chat: d => go({ n: 'chat', id: d.id, tab: d.tab, say: !!d.say }), ctab: d => { view().tab = d.v; render.v = null; render(); },
    me: d => { if (d.v === S.me) return; if (rec && !rec.reading) rec.stop(); switchTo(d.v); toast = ''; save(); render.v = null; render(); },
    note: d => say(d.t),
    contact: d => { const v = view(), on = v.pick || []; v.pick = on.includes(d.v) ? on.filter(n => n !== d.v) : [...on, d.v]; v.oops = ''; render(); }, befriend,
    review: () => { if (review()) go({ n: 'review' }); }, editname: d => go({ n: 'newcontact', fname: d.v, edit: d.v }),
    unpick: d => { const v = picking(); v.pick = v.pick.filter(n => n !== d.v); v.oops = ''; if (!v.pick.length && view().n === 'review') stack.pop(); render(); },
    newcontact: () => { const q = view().cq; go({ n: 'newcontact', fname: q || '' }); $('[data-in=fname]').focus(); }, type: d => { view().type = d.v; render(); },
    drop: d => dropPerson(d.v, +d.gid || 0),
    addto: d => go({ n: 'newfriend', gid: +d.gid }), members: d => go({ n: 'members', gid: +d.gid }),
    editgroup: d => { const g = groupOf({ gid: +d.gid }); go({ n: 'newgroup', gid: g.id, gname: g.name, type: g.type }); },
    person: d => { const v = view(); v.open = v.open === d.v ? '' : d.v; render(); },
    leave: () => { view().sure = 'leave'; render(); $('.sure').scrollIntoView({ block: 'center' }); }, askgroup: () => { view().sure = 'delete'; render(); $('.sure').scrollIntoView({ block: 'center' }); }, surenot: () => { view().sure = ''; render(); },
    closegroup: d => { const g = groupOf(view()), all = d.v === 'delete'; if (!(all ? whyKeepGroup(g) : whyStay(g))) closeGroup(g, all); },
    group: d => go({ n: 'group', gid: +d.gid }),
    add: () => {
      const at = view().gid, gid = at || shareable()[0]?.id;
      if (!gid) return say('Create a group and add members first, then add a bill.');
      if (groupOf({ gid }).who.length < 2) return say('Add members first, then add a bill.');
      draft = newDraft(gid); go({ n: 'add' }); }, save: saveBill, had: () => { draft.mode = 'had'; go({ n: 'split' }); }, mode: d => { draft.mode = d.v; render(); },
    currency: d => { draft.cur = d.v; back(); },
    cat: d => go(d.id ? { n: 'category', id: +d.id } : { n: 'category' }),
    setcat: d => { // only the picture changes: amounts, shares and answers stay as they are
      const e = find(view().id);
      if (!e) draft.icon = d.v; else if (kindOf(e) !== d.v) { e.icon = d.v; log('changed the category of', e); save(); }
      back(); },
    tick: d => { draft.values.equal[d.v] = draft.values.equal[d.v] ? 0 : 1; render(); },
    sum: () => { go({ n: 'summary' }); sumUp(); }, resum: () => sumUp(),
    ask: () => { view().sure = !view().sure; view().pen = ''; render(); if (view().sure) $('.scroll').scrollTop = 0; },
    delete: d => { const e = find(d.id); if (!e || e.addedBy !== S.me || whyKeep(e)) return render(); S.expenses = S.expenses.filter(x => x !== e); S.trash = [e, ...(S.trash || [])]; log('deleted', e); leaveDeleted(); save(); say('Deleted. You can bring it back from Activity.'); },
    restore: d => { const e = (S.trash || []).find(x => x.id === +d.id); if (!e || e.addedBy !== S.me) return; S.trash = S.trash.filter(x => x !== e); S.groups = groups().map(g => g.id === (e.gid || 1) ? { ...g, who: [...new Set([...g.who, ...crew(e)])] } : g); S.expenses = [...S.expenses, e].sort((x, y) => y.date.localeCompare(x.date)); S.log.filter(l => l.exp === e.id && l.what === 'deleted').forEach(l => { l.what = 'deleted, then brought back'; }); save(); say('The bill is back'); },
    pen: () => { const v = view(); Object.assign(v, { pen: v.pen ? '' : 'menu', sure: false, part: '', oops: '' }); render(); if (v.pen) $('.scroll').scrollTop = 0; },
    part: () => { view().pen = 'part'; render(); $('[data-in=part]').focus(); },
    paid: d => { const e = find(d.id); record(e, leftOf(e, S.me)); },
    unpaid: d => { const e = find(d.id); delete e.paid[S.me]; view().pen = ''; log('took back their payment mark on', e); save(); say('Payment mark removed'); },
    accept: d => { const e = find(d.id); e.accepted.push(S.me); log('accepted their share of', e); save(); say('Accepted. Nothing was paid.'); },
    pick: d => { const [e, t] = where(); if (!busy[busyKey(keyOf(e, t))]) send(e, t, d.t); }, retry: () => talk(...where()), mic: d => mic(d.key), photo: () => $('[data-in=file]').click(), sample: sampleBill,
    fair: d => { const e = find(d.id), x = e.dispute, f = { ...x.fair }; if (d.v) f[S.me] = { v: open(e) ? x.votes[S.me] : x.prop.v, say: d.v }; else delete f[S.me]; x.fair = f; save(); render(); },
    raise: d => { const [e] = where(); raise(e, myTalk(e)[d.n].card); }, agree: () => pickSide(find(view().id).dispute.prop.v),
    keep: () => { const [e] = where(); if (S.me === boss(e)) view().end = true; else if (S.me === e.dispute.raiser) keepOld(e); else return pickSide('old'); save(); render(true); },
    middle: () => { const [e] = where(); if (!busy[e.id + 'shared']) { middle(e); save(); render(true); } }, side: () => $('.write textarea').focus(),
    use: d => { const c = myTalk(draft)[d.n].card; draft.total = c.total; stack.pop(); save(); say('Split ready. Tap ✓ to add the bill.'); },
    bill: d => fromBill(d.v === 'pick'),
    total: d => fixTotal(d.v === 'keep'),
    fix: d => { const [e] = where(), c = myTalk(e)[d.n].card; c.fix = !c.fix; },
    tog: d => {
      const [e] = where(), c = myTalk(e)[d.n].card, i = c.items[d.k], on = i.who.some(w => w.id === d.v);
      if (on && i.who.length === 1) return say('Someone must be on each item');
      const items = c.items.map(x => x === i ? { ...i, words: '', by: null, meaning: '', tasted: (i.tasted || []).filter(q => q !== d.v), who: on ? i.who.filter(w => w.id !== d.v) : [...i.who, { id: d.v, parts: 1 }] } : x), cut = splitItems(c.total, items, crew(e));
      if (cut.ok) Object.assign(c, { items, shares: cut.shares, lines: cut.lines, note: `${NAME[S.me]} says the items were shared differently. The new split shows who had what.` });
      save(); render();
    },
    reset: () => { S = fresh(); draft = null; places = {}; busy = {}; words = {}; errors = {}; stack = [{ n: 'groups' }]; syncPeople(); save(); say('Examples are back to the start'); },
  };
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b && !['FORM', 'SELECT'].includes(b.tagName) && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset); });
  document.addEventListener('submit', ev => { ev.preventDefault(); if (view().pen === 'part') return savePart(); if (view().n === 'newgroup') return makeGroup(); if (view().n === 'newcontact') return newContact(); if (view().n === 'search') return; const [e, t] = where(); if (!busy[busyKey(keyOf(e, t))]) send(e, t, $('.write textarea').value); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && ev.target.matches('.write textarea') && !ev.isComposing) { ev.preventDefault(); ev.target.form.requestSubmit(); } });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.act === 'lang') { S.lang = t.value; save(); } if (t.dataset.act === 'ingroup') { moveDraft(draft, +t.value, S.me); render(); } if (t.dataset.act === 'payer') { draft.paidBy = t.value; render(); }
    if (t.dataset.in === 'file' && t.files[0]) readPhoto(t.files[0]);
  });
  document.addEventListener('input', ev => {
    const t = ev.target, k = t.dataset.in;
    if (k === 'words') { words[t.dataset.key] = t.value; t.style.height = '46px'; t.style.height = Math.min(120, t.scrollHeight + 3) + 'px'; }
    keepPlaceSoon();
    if (k === 'cq') { view().cq = t.value; $('#contacts').innerHTML = contacts(view()); }
    if (k === 'fname') view().fname = t.value;
    if (k === 'gname') view().gname = t.value;
    if (k === 'q') { view().q = t.value; $('#hits').innerHTML = hits(t.value); }
    if (k === 'part') view().part = t.value;
    if (k === 'title') { draft.title = t.value; $('.catbtn').innerHTML = Cats.pic(draftKind()); $('.catbtn').setAttribute('aria-label', `Category: ${Cats.get(draftKind()).name}. Change`); }
    if (k === 'kq') { view().kq = t.value; $('#kinds').innerHTML = kinds(view()); }
    if (k === 'total') draft.total = Math.max(0, paise(t.value.replace(/[^\d.]/g, '')) || 0);
    if (k === 'val') { draft.values[draft.mode][t.dataset.v] = t.value; const cut = draftSplit(); $('#foot').innerHTML = cut.ok ? foot(cut) : `<span class="soft">${cut.why}</span>`; }
  });
  render();
  // Letters change size when the fonts arrive, so place the open chat again.
  document.fonts?.ready.then(() => { if (view().n === 'chat' && document.activeElement === document.body) { render.v = null; render(); } });
})();
