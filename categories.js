// What kind of bill it is. Only the picture changes: never the amount, the split or who has agreed.
// All icons are drawn for this project.
const Cats = (() => {
  const R = '<path d="M4 3h16v18l-2.670-2-2.670 2L12 19l-2.670 2-2.660-2L4 21z"/>'; // a torn receipt, for every "Other"
  const mini = d => `${R}<g transform="translate(6.600 5) scale(.45)" stroke-width="2.600">${d}</g>`;
  const A = {
    ticket: '<path d="M7 5.500 20 3l1.500 7.500L9 13z"/><path d="M2.500 10.500h17v2.600a1.900 1.900 0 0 0 0 3.800v2.600h-17v-2.600a1.900 1.900 0 0 0 0-3.800z"/><path d="M7.500 13h7v4h-7z"/>',
    plate: '<circle cx="12" cy="12" r="10"/><path d="M8 6.500v3.200a1.700 1.700 0 0 0 3.400 0V6.500M9.700 6.500V18M15.500 18V6.500c-1.700 1-2.300 3-2.300 6h2.300"/>',
    house: '<path d="M4.500 11v9.500h15V11"/><path d="M2 12 12 3l10 9"/><path d="M9.800 20.500v-6h4.400v6"/>',
    sums: '<rect x="4.500" y="2.500" width="15" height="19" rx="2"/><path d="M7.500 5.500h9v4h-9zM8 13h.01M12 13h.01M16 13h.01M8 17.500h.01M12 17.500h.01M16 17.500h.01"/>',
    car: '<path d="M5 11l2-5h10l2 5"/><path d="M2.500 11h19v6.500h-19z"/><circle cx="6.500" cy="17.500" r="2"/><circle cx="17.500" cy="17.500" r="2"/><path d="M5.500 13.800h1.500M17 13.800h1.500"/>',
    bulb: '<path d="M8.800 16.500c0-2.500-3.300-3.800-3.300-8a6.500 6.500 0 0 1 13 0c0 4.200-3.300 5.500-3.300 8z"/><path d="M9.500 19.300h5M10.500 22h3M10 9.500l2 2 2-2M12 11.500v5"/>',
  };
  const GROUPS = [
    ['Entertainment', '#e6dcf5', [
      ['games', 'Games', '<path d="M7 7h10c3 0 5 5 5 9 0 3-3 3.500-4.500 1L16 15H8l-1.500 2C5 19.500 2 19 2 16c0-4 2-9 5-9z"/><path d="M8 9.500v3M6.500 11h3M15 12.300h.01M17.300 10h.01"/>'],
      ['movies', 'Movies', A.ticket],
      ['music', 'Music', '<path d="M8.500 18V5.500L20 3v12.500"/><path d="M8.500 9.500 20 7"/><ellipse cx="6" cy="18" rx="2.800" ry="2.200"/><ellipse cx="17.300" cy="15.500" rx="2.800" ry="2.200"/>'],
      ['funother', 'Other', mini(A.ticket)],
      ['sports', 'Sports', '<circle cx="12" cy="12" r="10"/><path d="m12 7.800 4 2.900-1.500 4.700h-5L8 10.700z" fill="#2a2b2e"/><path d="M12 7.800V2.300M16 10.700l5.500-1.500M14.500 15.400l3 4.700M9.500 15.400l-3 4.700M8 10.700 2.500 9.200"/>'],
    ]],
    ['Food and drink', '#d5e8da', [
      ['dining', 'Dining out', A.plate],
      ['groceries', 'Groceries', '<path d="M2 4h3l3 11.500h10.500L21.500 7H5.900"/><path d="M5.900 7h15.600l-3 8.500H8z"/><circle cx="9.500" cy="19.300" r="1.700"/><circle cx="17" cy="19.300" r="1.700"/>'],
      ['liquor', 'Liquor', '<path d="M4.500 2.500h3.500V8c2 1 2.500 2.500 2.500 4v9.500H2V12c0-1.500.500-3 2.500-4z"/><path d="M2 13.500h8.500v4.500H2z"/><path d="M13.500 8h8c.500 4.500-1 7.500-4 7.500s-4.500-3-4-7.500zM17.500 15.500v6M14.800 21.500h5.400"/>'],
      ['foodother', 'Other', mini(A.plate)],
    ]],
    ['Home', '#f2f0bf', [
      ['electronics', 'Electronics', '<path d="M14 2 4 13.500h6.500L8 22l12-12.500h-7z"/>'],
      ['furniture', 'Furniture', '<path d="M6 11V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><path d="M2.500 12.300a2.200 2.200 0 0 1 4.400 0V14h10.200v-1.700a2.200 2.200 0 0 1 4.400 0V19h-19zM5 19v2M19 19v2"/>'],
      ['supplies', 'Household supplies', '<path d="M7 9.500h10V20a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 20z"/><path d="M9.500 9.500v-3h5v3M12 6.500v-4H7.500v1.800M7 13h10v4.500H7z"/>'],
      ['maintenance', 'Maintenance', '<path d="M4 2.500v4l2.500 1.700L9 6.500v-4a4.500 4.500 0 0 1-.800 7.700V20a1.700 1.700 0 0 1-3.400 0v-9.800A4.500 4.500 0 0 1 4 2.500z"/><path d="M12 4.500c3-2 6-2 8 .500l2 2v2h-3l-1-1.500h-6zM15 7.500h3V21a1 1 0 0 1-3 0z"/>'],
      ['mortgage', 'Mortgage', A.house],
      ['homeother', 'Other', mini(A.house)],
      ['pets', 'Pets', '<ellipse cx="5" cy="11" rx="2" ry="2.700"/><ellipse cx="9.300" cy="6" rx="2" ry="2.800"/><ellipse cx="14.700" cy="6" rx="2" ry="2.800"/><ellipse cx="19" cy="11" rx="2" ry="2.700"/><path d="M12 11.500c3 0 5.500 3.500 5.500 6.300 0 3-3 2.700-5.500 2.200-2.500.500-5.500.800-5.500-2.200 0-2.800 2.500-6.300 5.500-6.300z"/>'],
      ['rent', 'Rent', '<path d="M4.500 11v9.500h15V11"/><path d="M2 12 12 3l10 9"/><circle cx="10" cy="14.500" r="2"/><path d="M12 14.500h4.500v2M14.500 14.500v1.500"/>'],
      ['services', 'Services', '<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M1.500 17h21v3h-21zM12 8V5M10 5h4"/>'],
    ]],
    ['Life', '#f8ddcd', [
      ['childcare', 'Childcare', '<path d="M7.500 3h9v9h-9zM2.500 12h9v9h-9zM12.500 12h9v9h-9z"/><path d="M10.500 9.500 12 5.500l1.500 4M6 14.800h2.500M6 18.200h2.500M6 14.800v3.400M18.500 15a2 2 0 1 0 0 3"/>'],
      ['clothing', 'Clothing', '<path d="M12 10.500 22 18H2z"/><path d="M12 10.500V9c2.500-.800 2.700-4.500 0-4.500A2.200 2.200 0 0 0 9.700 6.500"/>'],
      ['education', 'Education', '<path d="M6 11.500V17c3 2.500 9 2.500 12 0v-5.500"/><path d="m12 4 10.500 5.500L12 15 1.500 9.500z"/><path d="M4 11v7"/>'],
      ['gifts', 'Gifts', '<path d="M3.500 11h17v10h-17z"/><path d="M2.500 7h19v4h-19zM12 7v14M12 7C7 7 6 2.500 9 2.500c2 0 3 2.500 3 4.500 0-2 1-4.500 3-4.500 3 0 2 4.500-3 4.500z"/>'],
      ['insurance', 'Insurance', '<path d="M12 2.500c3 2 6 2.500 8.500 2.500 0 8-2.500 13.500-8.500 16.500C6 18.500 3.500 13 3.500 5 6 5 9 4.500 12 2.500z"/><path d="m8 11.800 3 3 5-5.800"/>'],
      ['medical', 'Medical expenses', '<path d="M3 7.500h18v13H3zM9 7.500v-4h6v4"/><path d="M12 10.500v7M8.500 14h7"/>'],
      ['lifeother', 'Other', mini(A.sums)],
      ['taxes', 'Taxes', A.sums],
    ]],
    ['Transportation', '#edcbd6', [
      ['bicycle', 'Bicycle', '<circle cx="5.500" cy="15.500" r="4"/><circle cx="18.500" cy="15.500" r="4"/><path d="M5.500 15.500 9 8h7l2.500 7.500M9 8l3 7.500 4-7.500M5.500 15.500H12M7.500 6h3M16 8l-.700-3H18" fill="none"/>'],
      ['bus', 'Bus/train', '<path d="M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v10.500H5z"/><path d="M7.500 6.500h9v5h-9zM8 14h.01M16 14h.01M8 16.500 5 22M16 16.500l3 5.500M7 19.500h10"/>'],
      ['car', 'Car', A.car],
      ['fuel', 'Gas/fuel', '<path d="M4 21V4.500A1.500 1.500 0 0 1 5.500 3h7A1.500 1.500 0 0 1 14 4.500V21zM2.500 21h13"/><path d="M6.500 5.800h5V10h-5z"/><path d="M14 12h2v5a1.700 1.700 0 0 0 3.500 0V8.500L16.500 5" fill="none"/>'],
      ['hotel', 'Hotel', '<path d="M3.500 2.500h17v19h-17z"/><path d="M7 6h2v2.500H7zM11 6h2v2.500h-2zM15 6h2v2.500h-2zM7 11.500h2V14H7zM11 11.500h2V14h-2zM15 11.500h2V14h-2zM10 21.500v-4.500h4v4.500"/>'],
      ['rideother', 'Other', mini(A.car)],
      ['parking', 'Parking', '<circle cx="12" cy="12" r="10"/><path d="M9.500 17.500v-11H13a3.200 3.200 0 0 1 0 6.400H9.500"/>'],
      ['plane', 'Plane', '<path d="M21 16v-2l-7.500-5V4a1.500 1.500 0 0 0-3 0v5L3 14v2l7.500-2.200V19l-2 1.500V22l3.500-1 3.500 1v-1.500l-2-1.500v-5.200z" transform="rotate(45 12 12)"/>'],
      ['taxi', 'Taxi', `<path d="M9.500 3h5v3h-5z"/>${A.car}`],
    ]],
    ['Uncategorized', '#e3e5e8', [['general', 'General', `${R}<path d="M8 7.500h8M8 11h8M8 14.500h8"/>`]]],
    ['Utilities', '#cfe7ee', [
      ['cleaning', 'Cleaning', '<path d="m19.500 2.500-6 9"/><path d="M8 10.500 16 15c-.500 3-2 5-4.500 6.500L3 16.500c2.500-1 4-3 5-6z"/><path d="m6 18.200 1.700-2.500M8.700 19.800l1.500-2.300M4 4v3M2.500 5.500h3"/>'],
      ['electricity', 'Electricity', A.bulb],
      ['heat', 'Heat/gas', '<path d="M12.500 2c.500 4 6.500 6.500 6.500 12.500A7 7 0 0 1 5 14.500C5 11 7 9.500 7.500 7c1.500.700 2.300 1.700 2.500 3 1.700-2 2.800-4.500 2.500-8z"/><path d="M12 13.500c2 2 2.800 3 2.800 4.500a2.800 2.800 0 0 1-5.600 0c0-1.500.800-2.500 2.800-4.500z" fill="#2a2b2e"/>'],
      ['billother', 'Other', mini(A.bulb)],
      ['trash', 'Trash', '<path d="M5 7h14l-1.500 14.500h-11z"/><path d="M3 4.500h18V7H3zM9.500 4.500V2.500h5v2M9.500 10.500l.500 7.500M14.500 10.500 14 18"/>'],
      ['internet', 'TV/Phone/Internet', '<path d="M2 9.500c6-5.500 14-5.500 20 0M5.500 13.200c4-3.500 9-3.500 13 0M8.800 16.800c2-1.700 4.400-1.700 6.400 0" fill="none"/><circle cx="12" cy="20" r="1.300"/>'],
      ['water', 'Water', '<path d="M12 2c3 5 7 8.500 7 12.800a7 7 0 0 1-14 0C5 10.500 9 7 12 2z"/><path d="M8.500 15a3.500 3.500 0 0 0 3 3.500"/>'],
    ]],
  ];
  const ALL = GROUPS.flatMap(([group, color, list]) => list.map(([id, name, art]) => ({ id, name, art, group, color })));
  const get = id => ALL.find(c => c.id === id) || ALL.find(c => c.id === 'general');
  // A first guess from the bill's name. Anyone on the bill can pick another one.
  const WORDS = [['electricity', /electric|bijli|\bpower bill|\blights?\b/], ['internet', /wi-?fi|internet|broadband|phone|recharge|netflix|\btv\b/], ['groceries', /grocer|kirana|\bd?-?mart\b|sabzi|vegetable|milk|doodh/], ['dining', /food|dinner|lunch|breakfast|brunch|snack|pizza|swiggy|zomato|khana|biryani|chai|coffee|restaurant|cafe/],
    ['liquor', /beer|wine|liquor|\bbar\b/], ['movies', /movie|cinema|film/], ['rent', /\brent\b|kiraya/], ['taxi', /\bcab\b|taxi|uber|\bola\b|\bauto\b|rapido/], ['bus', /\bbus\b|train|metro/], ['plane', /flight|plane/], ['fuel', /petrol|diesel|fuel/], ['parking', /parking/], ['hotel', /hotel|hostel|airbnb|\boyo\b|resort/],
    ['cleaning', /clean|maid|jhadu/], ['heat', /\bgas\b|cylinder/], ['water', /\bwater\b|paani/], ['clothing', /cloth|dress|shirt/], ['gifts', /gift/], ['medical', /medic|doctor|hospital|dawai/], ['furniture', /furniture|sofa|\bbed\b|chair/], ['games', /\bgames?\b|bowling/], ['sports', /cricket|football|\bturf\b|badminton/], ['music', /concert|music/]];
  const guess = t => (WORDS.find(([, w]) => w.test(String(t).toLowerCase())) || ['general'])[0];
  const search = q => { q = (q || '').trim().toLowerCase(); return GROUPS.map(([g]) => [g, ALL.filter(c => c.group === g && (!q || c.name.toLowerCase().includes(q) || g.toLowerCase().includes(q)))]).filter(([, l]) => l.length); };
  const pic = (id, more = '') => { const c = get(id); return `<span class="pic cat" style="background:${c.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${c.art}</svg>${more}</span>`; };
  return { ALL, get, guess, search, pic };
})();
if (typeof module !== 'undefined') module.exports = Cats;
