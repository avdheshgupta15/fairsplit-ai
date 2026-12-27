// Checks on what the AI sends back, and hiding of private numbers before anything is sent.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./money.js'));
  else root.Checks = make(root.Money);
})(typeof self !== 'undefined' ? self : this, function (Money) {
  // Phone numbers, card or account numbers, emails and UPI IDs are hidden before the AI sees them.
  const hide = t => String(t)
    .replace(/[\w.+-]+@[\w.-]+/g, '[hidden]')
    .replace(/\+?\d(?:[ -]?\d){7,}/g, '[hidden]');

  const plain = t => String(t).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

  // Keeps only real people, and only quotes that someone really said.
  function cleanItems(raw, people, messages) {
    const idOf = name => (people.find(p => plain(p.name) === plain(name)) || {}).id;
    return (Array.isArray(raw) ? raw : []).slice(0, 40).map(i => {
      const who = new Map();
      (i.who || []).forEach(w => { const id = idOf(w.name); if (id && Number(w.parts) > 0) who.set(id, Number(w.parts)); });
      const by = idOf(i.said_by), said = plain(i.words || '');
      const real = said && messages.some(m => m.from !== 'ai' && (!by || m.from === by) && (' ' + plain(m.text) + ' ').includes(' ' + said + ' '));
      const tasted = [...new Set((i.tasted || []).map(idOf).filter(Boolean))];
      tasted.forEach(id => who.delete(id));
      return {
        tasted, name: String(i.name || 'Item').slice(0, 60), kind: i.kind === 'extra' ? 'extra' : 'item',
        price: i.price == null ? null : Number(i.price), who: [...who].map(([id, parts]) => ({ id, parts })),
        words: real ? String(i.words) : '', by: real ? by || null : null, meaning: real ? String(i.meaning || '') : '',
      };
    });
  }

  // The AI must not make up money. A sentence with an amount we don't know is dropped.
  const MONEY = /(?:[₹$€£฿]|\brs\.?|\b(?:inr|usd|eur|gbp|aed|sgd|thb|lkr|npr|aud|cad|chf))\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:rupees?|rupaye|rupay|रुपये|रुपए|रु|dollars?|euros?|pounds?|dirhams?|baht|francs?)/giu;
  function safeText(text, knownPaise, spoken) {
    const known = new Set(knownPaise);
    spoken.forEach(t => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).forEach(n => known.add(Money.paise(n.replace(/,/g, '')))));
    const parts = String(text || '').split(/(?<=[.!?।])\s+/);
    const kept = parts.filter(s => [...s.matchAll(MONEY)].every(m => known.has(Money.paise((m[1] || m[2]).replace(/,/g, '')))));
    return { text: kept.join(' '), dropped: parts.length - kept.length };
  }

  // A price counts only if someone wrote it, it is on the bill, it is what is left over, or it is "2 x 40" from numbers people gave.
  function knownPrices(items, total, billItems, spoken) {
    const nums = spoken.flatMap(t => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => Number(n.replace(/,/g, ''))));
    const ok = new Set([total, ...nums.map(Money.paise), ...(billItems || []).map(i => Money.paise(i.price))].map(Math.abs));
    nums.forEach(a => nums.forEach(b => ok.add(Money.paise(a * b))));
    const isRest = i => /^rest of the bill$/i.test(i.name);
    return items.map(i => {
      if (isRest(i)) { // The app, not the AI, works out what is left.
        const left = total - items.reduce((t, o) => t + (o === i || o.price == null ? 0 : Money.paise(o.price)), 0);
        return { ...i, price: left > 0 && !items.some(o => o !== i && o.price == null) ? left / 100 : null };
      }
      if (i.price == null) return i;
      const p = Money.paise(i.price), rest = total - items.reduce((t, o) => t + (o === i || o.price == null ? 0 : Money.paise(o.price)), 0);
      return ok.has(Math.abs(p)) || p === rest ? i : { ...i, price: null };
    });
  }

  return { hide, cleanItems, safeText, knownPrices, plain };
});
