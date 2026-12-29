const test = require('node:test'), assert = require('node:assert');
const M = require('../money.js'), C = require('../checks.js');
const P = ['a', 'r', 's'], sum = o => Object.values(o).reduce((x, y) => x + y, 0);
const it = (name, price, ids, kind = 'item') => ({ name, kind, price, who: ids.map(i => Array.isArray(i) ? { id: i[0], parts: i[1] } : { id: i, parts: 1 }) });

test('movie snacks: only a cold drink', () => {
  const r = M.splitItems(90000, [it('Popcorn', 420, ['a', 's']), it('Nachos', 420, ['a', 's']), it('Cold drink', 60, ['a', 'r', 's'])], P);
  assert.deepEqual(r.shares, { a: 44000, r: 2000, s: 44000 });
});
test('days away as parts', () => assert.deepEqual(M.splitItems(210000, [it('Power', 2100, [['a', 10], ['r', 30], ['s', 30]])], P).shares, { a: 30000, r: 90000, s: 90000 }));
test('any split adds up to the bill, with extras and discounts', () => {
  for (let n = 0; n < 500; n++) {
    const pr = () => Math.ceil(Math.random() * 99999) / 100, items = [it('x', pr(), ['a']), it('y', pr(), ['a', 'r', 's']), it('z', pr(), ['r', ['s', 3]]), it('gst', 7.77, [], 'extra'), it('off', -1.01, [], 'extra')];
    const total = items.reduce((t, i) => t + M.paise(i.price), 0), r = M.splitItems(total, items, P);
    assert.ok(r.ok); assert.equal(sum(r.shares), total);
  }
});
test('gaps, missing prices and items with nobody are refused', () => {
  assert.equal(M.splitItems(90000, [it('a', 400, ['a'])], P).gap, 50000);
  assert.equal(M.splitItems(90000, [it('a', null, ['a'])], P).why, 'price');
  assert.equal(M.splitItems(90000, [it('a', 900, [])], P).why, 'who');
});
test('the five Splitwise ways', () => {
  assert.equal(sum(M.splitBy('equal', 10000, P, { a: 1, r: 1, s: 1 }).shares), 10000);
  assert.equal(M.splitBy('exact', 10000, P, { a: 50 }).left, 5000);
  assert.deepEqual(M.splitBy('percent', 10000, P, { a: 50, r: 50 }).shares, { a: 5000, r: 5000, s: 0 });
  assert.deepEqual(M.splitBy('adjust', 10000, P, { a: 10 }).shares, { a: 4000, r: 3000, s: 3000 });
});
test('everyone who would pay more must agree', () => {
  assert.deepEqual(M.mustAgree({ a: 300, r: 300, s: 300 }, { a: 440, r: 20, s: 440 }, 'a', 'r'), ['a', 'r', 's']);
  assert.deepEqual(M.mustAgree({ a: 300, r: 300, s: 300 }, { a: 500, r: 200, s: 200 }, 'a', 'r'), ['a', 'r']);
});
test('private numbers are hidden, prices are not', () => {
  assert.equal(C.hide('call 98765 43210 or ravi@okbank, total 1,20,000'), 'call [hidden] or [hidden], total 1,20,000');
});
test('made-up quotes and people are dropped', () => {
  const people = [{ id: 'a', name: 'Aman' }, { id: 'r', name: 'Ravi' }], msgs = [{ from: 'r', text: 'Maine sirf PAANI liya, bhai' }, { from: 'r', text: 'मैंने सिर्फ पानी लिया' }];
  const raw = w => [{ name: 'Water', price: 20, who: [{ name: 'ravi', parts: 1 }, { name: 'Bob', parts: 1 }], said_by: 'Ravi', words: w, meaning: 'm' }];
  assert.equal(C.cleanItems(raw('maine sirf paani liya'), people, msgs)[0].words, 'maine sirf paani liya');
  assert.equal(C.cleanItems(raw('सिर्फ पानी'), people, msgs)[0].by, 'r');
  assert.equal(C.cleanItems(raw('I never ate nachos'), people, msgs)[0].words, '');
  assert.equal(C.cleanItems(raw(''), people, msgs)[0].who.length, 1);
});
test('amounts nobody gave are dropped from replies', () => {
  const r = C.safeText('Ravi says water only. His share is ₹35. The bill is ₹900.', [90000], []);
  assert.equal(r.text, 'Ravi says water only. The bill is ₹900.');
});
test('a price nobody gave is not trusted', () => {
  const items = [{ name: 'Coke', price: 80 }, { name: 'Pizza', price: 333 }, { name: 'Rest', price: 487 }];
  const r = C.knownPrices([items[0], { name: 'Pizza', price: 333 }, { name: 'Fries', price: 99 }], 90000, [], ['2 coke 40 each']);
  assert.deepEqual(r.map(i => i.price), [80, null, null]);
  assert.equal(C.knownPrices([items[0], { name: 'Rest', price: 820 }], 90000, [], ['2 coke 40 each'])[1].price, 820);
});
test('the app works out the rest of the bill, whatever the AI wrote', () => {
  const r = C.knownPrices([{ name: 'Shampoo', price: 250 }, { name: 'Rest of the bill', price: 2700 }], 300000, [], ['250']);
  assert.equal(r[1].price, 2750);
  assert.equal(C.knownPrices([{ name: 'Shampoo', price: 251 }, { name: 'Rest of the bill', price: null }], 300000, [], ['250'])[0].price, null);
});
test('three equal people never differ by a paisa, and lines add up to each share', () => {
  const r = M.splitItems(90000, [it('Popcorn', 400, P), it('Nachos', 480, P), it('Water', 20, P)], P);
  assert.deepEqual(r.shares, { a: 30000, r: 30000, s: 30000 });
  for (let n = 0; n < 500; n++) {
    const pr = () => Math.ceil(Math.random() * 99999) / 100, items = [it('x', pr(), P), it('y', pr(), P), it('z', pr(), ['a']), it('gst', pr(), [], 'extra')];
    const c = M.splitItems(items.reduce((t, i) => t + M.paise(i.price), 0), items, P);
    P.forEach(p => assert.equal(c.lines[p].reduce((t, l) => t + l.amount, 0), c.shares[p]));
    assert.ok(Math.abs(c.shares.r - c.shares.s) <= 1);
  }
});
test('a taste costs half of an equal share', () => {
  const items = [it('Popcorn', 400, ['a', 's']), { ...it('Nachos', 480, ['a', 's']), tasted: ['r'] }, it('Water', 20, ['r'])];
  assert.deepEqual(M.splitItems(90000, items, P).shares, { a: 44000, r: 2000, s: 44000 });
  assert.deepEqual(M.splitItems(90000, M.tasteShare(items), P).shares, { a: 40000, r: 10000, s: 40000 });
});
test('the AI is told who added the expense, not only who paid', () => {
  const { talkMessages } = require('../lib/prompt.js');
  const m = talkMessages({ mode: 'private', speaker: 'Ravi', people: ['Aman', 'Ravi', 'Sana'], messages: [{ from: 'Ravi', text: 'who added it?' }], expense: { title: 'Snacks', total: 900, addedBy: 'Sana', paidBy: 'Aman', date: '27 Dec', acceptedBy: ['Sana', 'Stranger'] } });
  assert.match(m[1].content, /"added_by":"Sana","paid_by":"Aman","date":"27 Dec","accepted_their_share":\["Sana"\]/);
});
test('marking as paid clears what is owed, and a later change is still counted', () => {
  const e = { paidBy: 's', shares: { a: 1000, r: 1000, s: 1000 }, paid: { a: 1000 } };
  assert.equal(M.balances([e], P).total('a'), 0); assert.equal(M.balances([e], P).total('s'), 1000);
  e.shares.a = 700; assert.equal(M.balances([e], P).total('a'), 300); assert.equal(M.leftOf(e, 'a'), -300);
});

test('currencies: each bill keeps its own, and they are never added together', () => {
  const bill = (cur, total) => ({ cur, total, paidBy: 'a', shares: M.shareOut(total, { a: 1, r: 1 }) });
  const by = M.byCurrency([bill(undefined, 10000), bill('USD', 4000), bill('USD', 2000), bill('nope', 100)]);
  assert.deepEqual(by.map(([c, l]) => [c, l.length, M.balances(l, ['a', 'r']).total('a')]), [['INR', 2, 5050], ['USD', 2, 3000]]);
  assert.equal(M.money(12345678, 'INR'), '₹1,23,456.78'); assert.equal(M.money(12345678, 'USD'), '$123,456.78'); assert.equal(M.money(-500, 'AED'), '-AED 5');
  assert.equal(M.splitBy('exact', 10000, ['a', 'r'], { a: 50 }, 'EUR').why, '€50 left');
});
test('currencies: the AI is told which one, and made-up amounts in any of them are dropped', () => {
  const { talkMessages } = require('../lib/prompt.js');
  const m = talkMessages({ mode: 'private', speaker: 'Ravi', people: ['Aman', 'Ravi'], expense: { cur: 'USD', title: 'Taxi', total: 40 }, messages: [{ from: 'Ravi', text: 'why' }] });
  assert.match(m[1].content, /amounts in US dollar, always written with the sign "\$"/);
  assert.equal(C.safeText('You owe $20. You could save $77. Or 88 euros.', [2000], []).text, 'You owe $20.');
});

test('he and she point to a person only when the app knows', () => {
  const { talkMessages } = require('../lib/prompt.js');
  const say = (people, called) => talkMessages({ mode: 'private', speaker: 'Ravi', people, called, expense: { total: 900 }, messages: [{ from: 'Ravi', text: 'he had nachos' }] })[1].content.split('\n')[1];
  const three = say(['Aman', 'Ravi', 'Sana'], { Aman: 'he', Ravi: 'he', Sana: 'she' });
  assert.match(three, /Ravi writes "he" = Aman, "she" = Sana/);
  assert.match(three, /Sana writes "he" = Aman or Ravi, "she" = nobody/);
  assert.match(say(['Aman', 'Ravi', 'Mira'], { Aman: 'he', Ravi: 'he', Mira: '' }), /Ravi writes "he" = Aman or Mira/);
  assert.match(say(['Aman', 'Ravi'], undefined), /"he" = Aman, "she" = Aman/);
});
