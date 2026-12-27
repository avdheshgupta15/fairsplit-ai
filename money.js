// All the sums live here. The AI never does maths: it only says who had what, and this file works out the shares.
// Amounts are kept in paise (whole numbers), so shares always add up to the bill exactly.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Money = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const paise = rupees => Math.round(Number(rupees) * 100);
  const add = nums => nums.reduce((a, b) => a + b, 0);

  // Splits a total by weights. Leftover paise go to the largest remainders, so nothing is lost.
  function shareOut(total, weights) {
    const ids = Object.keys(weights), sum = add(ids.map(i => weights[i]));
    const out = Object.fromEntries(ids.map(i => [i, 0]));
    if (!(sum > 0)) return out;
    const exact = ids.map(i => ({ i, v: total * weights[i] / sum }));
    exact.forEach(e => { out[e.i] = Math.floor(e.v); });
    let left = total - add(Object.values(out));
    exact.sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)));
    for (let k = 0; left > 0; k++, left--) out[exact[k % exact.length].i]++;
    return out;
  }

  // Rounds a set of amounts to whole paise so that they add up to the target exactly.
  function roundTo(target, amounts) {
    const keys = Object.keys(amounts), out = Array.isArray(amounts) ? [] : {}, part = {};
    keys.forEach(k => { const v = Math.round(amounts[k] * 1e6) / 1e6; out[k] = Math.floor(v); part[k] = v - out[k]; });
    let left = target - add(Object.values(out));
    keys.sort((a, b) => part[b] - part[a]);
    for (let n = 0; left > 0 && keys.length; n++, left--) out[keys[n % keys.length]]++;
    return out;
  }

  // The five ways Splitwise already has. `values` holds what was typed for each person.
  function splitBy(mode, total, people, values, cur) {
    const v = Object.fromEntries(people.map(p => [p, Number(values[p]) || 0]));
    const typed = add(Object.values(v));
    if (people.some(p => v[p] < 0) && mode !== 'adjust') return { ok: false, why: 'Amounts can’t be below zero.' };
    if (mode === 'equal') return typed > 0 ? { ok: true, shares: shareOut(total, v) } : { ok: false, why: 'Pick at least one person.' };
    if (mode === 'shares') return typed > 0 ? { ok: true, shares: shareOut(total, v) } : { ok: false, why: 'Give at least one share.' };
    if (mode === 'percent') return Math.abs(typed - 100) < 0.001 ? { ok: true, shares: shareOut(total, v) } : { ok: false, why: `${+(100 - typed).toFixed(2)}% left` };
    if (mode === 'exact') {
      const shares = Object.fromEntries(people.map(p => [p, paise(v[p])])), left = total - add(Object.values(shares));
      return left === 0 ? { ok: true, shares } : { ok: false, why: `${money(left, cur)} left`, left };
    }
    if (mode === 'adjust') {
      const extra = Object.fromEntries(people.map(p => [p, paise(v[p])])), rest = total - add(Object.values(extra));
      if (rest < 0) return { ok: false, why: 'The extras are more than the bill.' };
      const base = shareOut(rest, Object.fromEntries(people.map(p => [p, 1])));
      const shares = Object.fromEntries(people.map(p => [p, base[p] + extra[p]]));
      return Object.values(shares).some(x => x < 0) ? { ok: false, why: 'Someone’s share is below zero.' } : { ok: true, shares };
    }
    return { ok: false, why: 'Unknown split.' };
  }

  // Who had what. An item is shared by the people on it. Extras (tax, delivery, discount) follow what each person had.
  function splitItems(total, items, people) {
    const shares = Object.fromEntries(people.map(p => [p, 0])), lines = Object.fromEntries(people.map(p => [p, []]));
    const things = items.filter(i => i.kind !== 'extra'), extras = items.filter(i => i.kind === 'extra');
    const bad = items.find(i => i.price == null || !Number.isFinite(Number(i.price)) || (i.kind !== 'extra' && Number(i.price) < 0));
    if (bad) return { ok: false, why: 'price', item: bad.name };
    const nobody = things.find(i => !i.who.some(w => w.parts > 0));
    if (nobody) return { ok: false, why: 'who', item: nobody.name };
    const gap = total - add(items.map(i => paise(i.price)));
    if (gap !== 0) return { ok: false, why: 'gap', gap };
    // Shares are worked out in full and rounded only once, at the end. Rounding item by item would make equal shares differ by a paisa.
    const exact = Object.fromEntries(people.map(p => [p, 0])), parts = Object.fromEntries(people.map(p => [p, []]));
    const put = (item, weights, extra) => {
      const sum = add(Object.values(weights)), on = Object.keys(weights).filter(p => weights[p] > 0);
      on.forEach(p => { const v = paise(item.price) * weights[p] / sum; exact[p] += v; parts[p].push({ item: item.name, v, with: extra ? [] : on, half: !!item.half?.includes(p) }); });
    };
    things.forEach(i => put(i, Object.fromEntries(i.who.map(w => [w.id, w.parts]))));
    const had = { ...exact }, any = add(Object.values(had)) > 0;
    extras.forEach(i => put(i, any ? had : Object.fromEntries(people.map(p => [p, 1])), true));
    if (Object.values(exact).some(x => x < -1e-6)) return { ok: false, why: 'minus' };
    Object.assign(shares, roundTo(total, exact));
    // Each person's lines are rounded so that they add up to their share.
    people.forEach(p => { const cut = roundTo(shares[p], parts[p].map(l => l.v)); lines[p] = parts[p].map((l, k) => ({ item: l.item, amount: cut[k], with: l.with, half: l.half })); });
    return { ok: true, shares, lines };
  }

  // The middle option, only for items someone just tasted: they pay half of an equal share, and the people who shared the item pay the rest.
  function tasteShare(items) {
    return items.map(i => {
      const t = i.tasted || [], all = add(i.who.map(w => w.parts));
      if (!t.length || !all) return i;
      const half = 0.5 / (i.who.length + t.length), rest = 1 - half * t.length;
      return { ...i, half: t, who: [...i.who.map(w => ({ id: w.id, parts: rest * w.parts / all })), ...t.map(id => ({ id, parts: half }))] };
    });
  }

  // Who has to say yes before anything changes: the person who paid, the person who raised it, and anyone who would pay more.
  function mustAgree(before, after, payer, raiser) {
    return Object.keys(after).filter(p => p === payer || p === raiser || after[p] > (before[p] || 0));
  }

  // What each person owes or gets back in total.
  // What a person still owes on one bill. Below zero means they paid more than their share and get some back.
  const leftOf = (e, p) => p === e.paidBy ? 0 : (e.shares[p] || 0) - (e.paid?.[p] || 0);

  function balances(expenses, people) {
    const owes = {}; // owes[a][b] = paise that a owes b
    people.forEach(a => { owes[a] = Object.fromEntries(people.map(b => [b, 0])); });
    expenses.forEach(e => people.forEach(p => { if (p !== e.paidBy) owes[p][e.paidBy] += leftOf(e, p); }));
    return { net: (a, b) => owes[b][a] - owes[a][b], total: a => add(people.map(b => owes[b][a] - owes[a][b])) };
  }

  // Each bill keeps one currency. All of these have 100 small units (paise, cents), so the sums work the same way.
  const CURRENCIES = {
    INR: ['₹', 'Indian rupee'], USD: ['$', 'US dollar'], EUR: ['€', 'Euro'], GBP: ['£', 'British pound'], AED: ['AED ', 'UAE dirham'], SGD: ['S$', 'Singapore dollar'], THB: ['฿', 'Thai baht'],
    LKR: ['LKR ', 'Sri Lankan rupee'], NPR: ['NPR ', 'Nepalese rupee'], AUD: ['A$', 'Australian dollar'], CAD: ['C$', 'Canadian dollar'], CHF: ['CHF ', 'Swiss franc'],
  };
  const curOf = e => Object.hasOwn(CURRENCIES, e?.cur || '') ? e.cur : 'INR';
  // Amounts in different currencies are never added together. Gives [[currency, its bills], ...].
  const byCurrency = expenses => Object.keys(CURRENCIES).map(c => [c, expenses.filter(e => curOf(e) === c)]).filter(([, l]) => l.length);

  const money = (p, cur = 'INR') => (p < 0 ? '-' : '') + CURRENCIES[cur][0] + (Math.abs(p) / 100).toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });

  return { paise, money, CURRENCIES, curOf, byCurrency, shareOut, splitBy, splitItems, tasteShare, mustAgree, leftOf, balances };
});
