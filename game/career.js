/* Kickwise career: coins earned from real practice and games, a Locker of kit to buy and wear,
   a drawn footballer that wears it, and the World Tour. Loaded after play.js; uses the app's
   globals (P, save, esc, ic, go, render, KITS, ...) only when its functions run. */
'use strict';

/* ---------- coins: always worked out from progress, minus what was spent ---------- */
const TIERC = [0, 20, 45, 75, 120];
function CK(p) { p.k = p.k || {}; const k = p.k; k.spent = k.spent || 0; k.own = k.own || []; k.wear = Object.assign({ shirt: 'home', boots: 'b_black', head: null, wrist: null, arm: null, hands: null, cel: 'c_fist' }, k.wear || {});
  for (const sl in k.wear) if (k.wear[sl] && !IT[k.wear[sl]]) k.wear[sl] = { shirt: 'home', boots: 'b_black', cel: 'c_fist' }[sl] || null;
  k.look = Object.assign({ skin: 2, hair: 'short', hc: 0 }, k.look || {}); k.tour = k.tour || {}; k.tour.park = k.tour.park || {}; k.at = k.at || 'park'; if (k.seen == null) k.seen = earned(p); return k; }
function stamps(p) { return RL.PLACES.filter(pl => { const t = (p.k && p.k.tour[pl.id]) || {}; return pl.matches.every((_, i) => (t['m' + i] || 0) > 0); }).map(pl => pl.id); }
function tourStars(p) { let n = 0; const T = (p.k && p.k.tour) || {}; for (const id in T) for (const m in T[id]) if (m[0] === 'm') n += T[id][m]; return n; }
function earned(p) { let c = 0; for (const id in p.s) c += TIERC[p.s[id]] || 0; const g = G(p);
  c += 10 * Object.keys(p.days || {}).length + 5 * Object.values(g.camp).reduce((a, x) => a + x.st, 0) + g.tr;
  if (p.k) c += 5 * tourStars(p) + 40 * stamps(p).length; return c; }
const coins = p => Math.max(0, earned(p) - CK(p).spent);
function coinGain(p) { const k = CK(p), e = earned(p), d = e - k.seen; k.seen = e; save(); return d > 0 ? d : 0; }
const coinH = n => `<span class="coin">${ic('coin')}${n}</span>`;

/* ---------- the Locker ---------- */
const SKIN = ['#f6d7bd', '#e8b98f', '#c98b5c', '#9a6138', '#6b3f22'], HAIRC = ['#2b1d14', '#5a3a22', '#c9a050', '#a8452a', '#d9d9d9'];
const HAIR = [['short', 'Short'], ['curly', 'Curly'], ['buzz', 'Buzz cut'], ['pony', 'Ponytail'], ['bun', 'Bun'], ['long', 'Long']];
/* req: lv (level), st (stickers), gold, shiny, streak, stamp (place id) */
const ITEMS = [
  { id: 'home', slot: 'shirt', name: 'Home kit', price: 0, home: true },
  { id: 's_stripes', slot: 'shirt', name: 'Red stripes', price: 80, pat: 'stripes', c1: '#d42a2a', c2: '#fff', sh: '#221d42' },
  { id: 's_hoops', slot: 'shirt', name: 'Blue hoops', price: 80, pat: 'hoops', c1: '#1f5fd1', c2: '#7cc4f2', sh: '#fff' },
  { id: 's_halves', slot: 'shirt', name: 'Black and white halves', price: 120, pat: 'halves', c1: '#202426', c2: '#fff', sh: '#202426' },
  { id: 's_sash', slot: 'shirt', name: 'Red sash', price: 120, pat: 'sash', c1: '#fff', c2: '#d42a2a', sh: '#fff' },
  { id: 's_chev', slot: 'shirt', name: 'Orange chevron', price: 150, pat: 'chev', c1: '#ff6b35', c2: '#221d42', sh: '#221d42' },
  { id: 's_quart', slot: 'shirt', name: 'Purple quarters', price: 150, pat: 'quarters', c1: '#7a35c8', c2: '#ffc93c', sh: '#7a35c8', req: { lv: 4 } },
  { id: 's_mint', slot: 'shirt', name: 'Mint pinstripe', price: 180, pat: 'pin', c1: '#14b8a6', c2: '#fff', sh: '#fff', req: { st: 30 } },
  { id: 's_bolt', slot: 'shirt', name: 'Lightning kit', price: 300, pat: 'chev', c1: '#ffc93c', c2: '#221d42', sh: '#221d42', req: { gold: 1 } },
  { id: 'k_rio', slot: 'shirt', name: 'Rio beach kit', souvenir: 'rio', pat: 'trim', c1: '#ffd400', c2: '#1f9d55', sh: '#1f5fd1' },
  { id: 'k_ams', slot: 'shirt', name: 'Amsterdam orange', souvenir: 'ams', pat: 'plain', c1: '#ff6b35', c2: '#fff', sh: '#fff' },
  { id: 'k_bcn', slot: 'shirt', name: 'Barcelona red and gold', souvenir: 'bcn', pat: 'stripes', c1: '#d42a2a', c2: '#ffc93c', sh: '#221d42' },
  { id: 'k_mun', slot: 'shirt', name: 'Munich white', souvenir: 'mun', pat: 'trim', c1: '#fff', c2: '#202426', sh: '#202426' },
  { id: 'k_tok', slot: 'shirt', name: 'Tokyo blue', souvenir: 'tok', pat: 'trim', c1: '#1f3fa8', c2: '#fff', sh: '#fff' },
  { id: 'k_bue', slot: 'shirt', name: 'Buenos Aires sky stripes', souvenir: 'bue', pat: 'stripes', c1: '#fff', c2: '#7cc4f2', sh: '#221d42' },
  { id: 'k_lon', slot: 'shirt', name: 'London white', souvenir: 'lon', pat: 'trim', c1: '#fff', c2: '#3d8bff', sh: '#221d42' },
  { id: 'b_black', slot: 'boots', name: 'Classic black', price: 0, c: '#202426' },
  { id: 'b_white', slot: 'boots', name: 'Snow white', price: 60, c: '#f4f4f4' },
  { id: 'b_volt', slot: 'boots', name: 'Volt yellow', price: 90, c: '#d7f531' },
  { id: 'b_blaze', slot: 'boots', name: 'Blaze orange', price: 90, c: '#ff6b35' },
  { id: 'b_pink', slot: 'boots', name: 'Hot pink', price: 90, c: '#ec4899' },
  { id: 'b_blue', slot: 'boots', name: 'Electric blue', price: 90, c: '#3d8bff' },
  { id: 'b_mint', slot: 'boots', name: 'Mint', price: 110, c: '#14b8a6', req: { st: 20 } },
  { id: 'b_gold', slot: 'boots', name: 'Golden boots', price: 400, c: '#e9a800', req: { lv: 6 } },
  { id: 'b_rain', slot: 'boots', name: 'Rainbow boots', price: 600, c: 'rainbow', req: { shiny: 1 } },
  { id: 'a_band', slot: 'head', name: 'Headband', price: 50, c: '#fff' },
  { id: 'a_bandr', slot: 'head', name: 'Red headband', price: 50, c: '#d42a2a' },
  { id: 'a_wrist', slot: 'wrist', name: 'Sweatbands', price: 40, c: '#fff' },
  { id: 'a_wristy', slot: 'wrist', name: 'Yellow sweatbands', price: 40, c: '#ffc93c' },
  { id: 'a_gloves', slot: 'hands', name: 'Keeper gloves', price: 120, c: '#14b8a6' },
  { id: 'a_capt', slot: 'arm', name: "Captain's armband", price: 200, c: '#ffc93c', req: { streak: 7 } },
  { id: 'c_fist', slot: 'cel', name: 'Fist pump', price: 0, t: 'Fist pump!' },
  { id: 'c_slide', slot: 'cel', name: 'Knee slide', price: 100, t: 'Knee slide!' },
  { id: 'c_plane', slot: 'cel', name: 'Aeroplane', price: 120, t: 'Aeroplane run!' },
  { id: 'c_robot', slot: 'cel', name: 'Robot dance', price: 150, t: 'Robot dance!' },
  { id: 'c_wheel', slot: 'cel', name: 'Cartwheel', price: 150, t: 'Cartwheel!', req: { lv: 5 } },
  { id: 'c_flip', slot: 'cel', name: 'Backflip', price: 300, t: 'Backflip!', req: { shiny: 1 } }
];
const IT = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const SLOTS = [['shirt', 'Shirts'], ['boots', 'Boots'], ['extra', 'Extras'], ['cel', 'Celebrations'], ['look', 'Look']];
const owns = (p, id) => { const i = IT[id]; return !!i && (i.price === 0 && !i.souvenir || CK(p).own.includes(id)); };
function reqOK(p, r) { if (!r) return true; const L = level(xp(p)).lv;
  return (!r.lv || L >= r.lv) && (!r.st || cnt(p) >= r.st) && (!r.gold || cnt(p, 3) >= r.gold) && (!r.shiny || cnt(p, 4) >= r.shiny) && (!r.streak || best(p) >= r.streak); }
function reqText(r) { if (!r) return ''; return [r.lv && 'Reach level ' + r.lv, r.st && 'Collect ' + r.st + ' stickers', r.gold && 'Win a gold sticker', r.shiny && 'Win a shiny sticker', r.streak && 'Get a ' + r.streak + '-day streak'].filter(Boolean).join(' and '); }
function shirtOf(p, id) { const i = IT[id] || IT.home; return i.home ? { pat: 'plain', c1: KITS[p.kit][1], c2: '#fff', sh: '#fff' } : i; }

/* ---------- the drawn footballer ---------- */
let avN = 0;
function avatar(p, o) { o = o || {}; const k = CK(p), w = Object.assign({}, k.wear, o.wear || {}), lk = k.look, sh = shirtOf(p, w.shirt), id = 'av' + (++avN);
  const skin = SKIN[lk.skin] || SKIN[2], hc = HAIRC[lk.hc] || HAIRC[0], bt = (IT[w.boots] || IT.b_black).c;
  const bootFill = bt === 'rainbow' ? `url(#${id}r)` : bt, numCol = ['#fff', '#f4f4f4', '#ffd400', '#ffc93c', '#d7f531', '#7cc4f2'].includes(sh.c1) ? '#221d42' : '#fff';
  const pat = { plain: '', trim: `<rect x="20" y="56" width="80" height="6" fill="${sh.c2}"/><rect x="20" y="100" width="80" height="6" fill="${sh.c2}"/><rect x="20" y="78" width="16" height="5" fill="${sh.c2}"/><rect x="84" y="78" width="16" height="5" fill="${sh.c2}"/>`,
    stripes: [0, 1, 2, 3, 4, 5].map(i => `<rect x="${28 + i * 12}" y="50" width="6" height="60" fill="${sh.c2}"/>`).join(''),
    pin: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<rect x="${26 + i * 7}" y="50" width="1.6" height="60" fill="${sh.c2}"/>`).join(''),
    hoops: [0, 1, 2, 3].map(i => `<rect x="20" y="${62 + i * 12}" width="80" height="6" fill="${sh.c2}"/>`).join(''),
    halves: `<rect x="60" y="50" width="40" height="60" fill="${sh.c2}"/>`,
    quarters: `<rect x="60" y="50" width="40" height="28" fill="${sh.c2}"/><rect x="20" y="78" width="40" height="32" fill="${sh.c2}"/>`,
    sash: `<path d="M34 56 L46 56 L88 106 L76 106 Z" fill="${sh.c2}"/>`,
    chev: `<path d="M38 60 L60 78 L82 60 L82 70 L60 88 L38 70 Z" fill="${sh.c2}"/>` }[sh.pat] || '';
  const hairBack = lk.hair === 'long' ? `<path d="M39 34 Q37 58 44 66 L76 66 Q83 58 81 34 Z" fill="${hc}"/>` : lk.hair === 'pony' ? `<ellipse cx="82" cy="40" rx="6" ry="13" fill="${hc}" transform="rotate(-20 82 40)"/>` : '';
  const hairTop = { short: `<path d="M40 36 Q38 14 60 14 Q82 14 80 36 Q74 24 60 24 Q46 24 40 36Z" fill="${hc}"/>`,
    curly: [[44, 24], [52, 18], [60, 16], [68, 18], [76, 24], [41, 32], [79, 32]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="7" fill="${hc}"/>`).join(''),
    buzz: `<path d="M41 32 Q42 16 60 16 Q78 16 79 32 Q70 23 60 23 Q50 23 41 32Z" fill="${hc}" opacity=".75"/>`,
    pony: `<path d="M40 36 Q38 14 60 14 Q82 14 80 36 Q74 24 60 24 Q46 24 40 36Z" fill="${hc}"/>`,
    bun: `<path d="M40 36 Q38 14 60 14 Q82 14 80 36 Q74 24 60 24 Q46 24 40 36Z" fill="${hc}"/><circle cx="60" cy="10" r="7" fill="${hc}"/>`,
    long: `<path d="M39 38 Q37 13 60 13 Q83 13 81 38 Q76 24 60 24 Q44 24 39 38Z" fill="${hc}"/>` }[lk.hair] || '';
  const hand = w.hands ? IT[w.hands].c : skin, hr = w.hands ? 6 : 4.6;
  return `<svg class="avatar ${o.cls || ''}" viewBox="0 0 120 170" role="img" aria-label="${esc(p.name)} in ${esc((IT[w.shirt] || IT.home).name)}">
  <defs><clipPath id="${id}c"><path d="M40 56 Q60 50 80 56 L98 76 L88 86 L82 80 L82 108 L38 108 L38 80 L32 86 L22 76 Z"/></clipPath>
  <linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="#ff6b35"/><stop offset=".35" stop-color="#ffc93c"/><stop offset=".65" stop-color="#14b8a6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs>
  <ellipse cx="60" cy="163" rx="32" ry="5" fill="#0002"/>
  ${hairBack}
  <rect x="46" y="112" width="11" height="30" rx="4" fill="${skin}"/><rect x="63" y="112" width="11" height="30" rx="4" fill="${skin}"/>
  <rect x="45" y="128" width="13" height="26" rx="3" fill="${sh.c1}"/><rect x="62" y="128" width="13" height="26" rx="3" fill="${sh.c1}"/><rect x="45" y="128" width="13" height="4" fill="${sh.c2}"/><rect x="62" y="128" width="13" height="4" fill="${sh.c2}"/>
  <path d="M41 152 h18 v4 q0 5 -5 5 h-17 q-4 0 -4 -4 q0 -5 8 -5z" fill="${bootFill}" stroke="#0003"/><path d="M61 152 h18 q8 0 8 5 q0 4 -4 4 h-17 q-5 0 -5 -5z" fill="${bootFill}" stroke="#0003"/>
  <path d="M38 102 h44 l3 18 h-21 l-4 -6 l-4 6 h-21z" fill="${sh.sh}" stroke="#0002"/>
  <rect x="21" y="80" width="11" height="30" rx="5" fill="${skin}"/><rect x="88" y="80" width="11" height="30" rx="5" fill="${skin}"/>
  ${w.wrist ? `<rect x="20.5" y="100" width="12" height="5" rx="2" fill="${IT[w.wrist].c}"/><rect x="87.5" y="100" width="12" height="5" rx="2" fill="${IT[w.wrist].c}"/>` : ''}
  <circle cx="26.5" cy="113" r="${hr}" fill="${hand}"/><circle cx="93.5" cy="113" r="${hr}" fill="${hand}"/>
  <rect x="55" y="48" width="10" height="9" fill="${skin}"/>
  <g clip-path="url(#${id}c)"><rect x="18" y="48" width="84" height="64" fill="${sh.c1}"/>${pat}</g>
  <path d="M40 56 Q60 50 80 56 L98 76 L88 86 L82 80 L82 108 L38 108 L38 80 L32 86 L22 76 Z" fill="none" stroke="#0003"/>
  <path d="M53 54 Q60 60 67 54" fill="none" stroke="${sh.c2}" stroke-width="2.5"/>
  ${w.arm ? `<path d="M25 74 L33 80 L30 86 L22 80Z" fill="${IT[w.arm].c}"/><text x="27.5" y="82.5" font-size="6" font-weight="800" text-anchor="middle" fill="#221d42" font-family="Barlow,sans-serif">C</text>` : ''}
  <text x="60" y="94" font-size="19" font-weight="800" text-anchor="middle" fill="${numCol}" font-family="Barlow Condensed,Barlow,sans-serif">${esc(String(p.num || ''))}</text>
  <circle cx="60" cy="34" r="20" fill="${skin}"/>
  ${hairTop}
  ${w.head ? `<rect x="40" y="25" width="40" height="5" rx="2.5" fill="${IT[w.head].c}" stroke="#0002"/>` : ''}
  <circle cx="53" cy="36" r="2.3" fill="#221d42"/><circle cx="67" cy="36" r="2.3" fill="#221d42"/>
  <circle cx="49" cy="42" r="3" fill="#ec4899" opacity=".18"/><circle cx="71" cy="42" r="3" fill="#ec4899" opacity=".18"/>
  <path d="M54 43 Q60 48.5 66 43" fill="none" stroke="#221d42" stroke-width="2" stroke-linecap="round"/>
 </svg>`; }

/* item preview tile */
function itemPrev(p, i) {
  if (i.slot === 'shirt') return avatar(p, { wear: { shirt: i.id }, cls: 'mini' });
  if (i.slot === 'boots') return `<span class="sw" style="background:${i.c === 'rainbow' ? 'linear-gradient(90deg,#ff6b35,#ffc93c,#14b8a6,#ec4899)' : i.c}">${ic('boot')}</span>`;
  if (i.slot === 'cel') return `<span class="sw" style="background:var(--sun);color:var(--navy)">${ic('party')}</span>`;
  return avatar(p, { wear: { [i.slot]: i.id }, cls: 'mini' });
}

let lockTab = 'shirt';
function vLocker(p) { const k = CK(p), c = coins(p);
  const list = lockTab === 'extra' ? ITEMS.filter(i => ['head', 'wrist', 'hands', 'arm'].includes(i.slot)) : ITEMS.filter(i => i.slot === lockTab);
  const tile = i => { const own = owns(p, i.id), on = k.wear[i.slot] === i.id, ok = reqOK(p, i.req);
    const st = on ? '<b class="wearing">Wearing</b>' : own ? 'Owned' : i.souvenir ? 'Win it on tour' : !ok ? ic('lock') + esc(reqText(i.req)) : coinH(i.price);
    return `<button class="item ${on ? 'on' : ''} ${!own && (!ok || i.souvenir) ? 'lk' : ''}" data-it="${i.id}">${itemPrev(p, i)}<b>${esc(i.name)}</b><small>${st}</small></button>`; };
  const look = `<section class="card"><h2 class="sec">Skin</h2><div class="kits">${SKIN.map((s, i) => `<button data-skin="${i}" style="--k:${s}" aria-pressed="${k.look.skin === i}" aria-label="Skin tone ${i + 1}"></button>`).join('')}</div>
   <h2 class="sec" style="margin-top:14px">Hair</h2><div class="pills">${HAIR.map(h => `<button data-hair="${h[0]}" aria-pressed="${k.look.hair === h[0]}">${h[1]}</button>`).join('')}</div>
   <div class="kits" style="margin-top:10px">${HAIRC.map((s, i) => `<button data-hc="${i}" style="--k:${s}" aria-pressed="${k.look.hc === i}" aria-label="Hair colour ${i + 1}"></button>`).join('')}</div>
   <h2 class="sec" style="margin-top:14px">Home kit colour</h2><p class="mute small" style="margin:0 0 8px">New colours unlock as you level up.</p><div class="kits">${KITS.map((kk, i) => { const L = level(xp(p)).lv; return `<button data-k="${i}" style="--k:${kk[1]}" aria-pressed="${p.kit === i}" ${L < kk[2] ? 'disabled' : ''} aria-label="${esc(kk[0])}${L < kk[2] ? ', unlocks at level ' + kk[2] : ''}">${L < kk[2] ? ic('lock') : ''}</button>`; }).join('')}</div></section>`;
  $('#view').innerHTML = `<div class="stack"><div class="pagehd" style="min-height:0"><button class="back" id="lback">${ic('back')}Me</button></div>
   <div class="pagehd"><h1>Locker</h1><span class="count">${coinH(c)}</span></div>
   <section class="stage-av" style="--pg1:${placeOf(k.at).look.g1};--pg2:${placeOf(k.at).look.g2}">${avatar(p)}<div><b>${esc(p.name)}</b><small>${esc((IT[k.wear.shirt] || IT.home).name)} · ${esc(IT[k.wear.boots].name)}${k.wear.cel ? ' · ' + esc(IT[k.wear.cel].name) : ''}</small></div></section>
   <p class="lede" style="margin:0">Earn coins with every sticker, training day and game star. Souvenir kits come from the World Tour.</p>
   <div class="seg" role="group" aria-label="Locker section">${SLOTS.map(s => `<button data-lt="${s[0]}" aria-pressed="${lockTab === s[0]}">${s[1]}</button>`).join('')}</div>
   ${lockTab === 'look' ? look : `<div class="items">${list.map(tile).join('')}</div>`}
   ${lockTab === 'extra' ? '<p class="mute small" style="margin:0">Tap something you are wearing to take it off.</p>' : ''}</div>`;
  $('#lback').onclick = () => { if (history.state && history.state.kw) history.back(); else go('me'); };
  document.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { lockTab = b.dataset.lt; render(); });
  document.querySelectorAll('[data-it]').forEach(b => b.onclick = () => tapItem(p, IT[b.dataset.it]));
  document.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { k.look.skin = +b.dataset.skin; save(); render(); });
  document.querySelectorAll('[data-hair]').forEach(b => b.onclick = () => { k.look.hair = b.dataset.hair; save(); render(); });
  document.querySelectorAll('[data-hc]').forEach(b => b.onclick = () => { k.look.hc = +b.dataset.hc; save(); render(); });
  document.querySelectorAll('.kits [data-k]').forEach(b => b.onclick = () => { p.kit = +b.dataset.k; save(); render(); });
}
function tapItem(p, i) { const k = CK(p);
  if (owns(p, i.id)) { const opt = ['head', 'wrist', 'hands', 'arm'].includes(i.slot);
    k.wear[i.slot] = opt && k.wear[i.slot] === i.id ? null : i.id; save(); render(); return; }
  if (i.souvenir) return toast('Win all three matches in ' + placeOf(i.souvenir).name + ' to take this home');
  if (!reqOK(p, i.req)) return toast(reqText(i.req) + ' to unlock this');
  const c = coins(p); if (c < i.price) return toast('You need ' + (i.price - c) + ' more coins. Win stickers to earn them!');
  sheet(`<div class="sh" style="text-align:center"><h2>${esc(i.name)}</h2><div style="width:140px;margin:6px auto">${avatar(p, { wear: i.slot === 'cel' ? {} : { [i.slot]: i.id } })}</div>
   <p>${i.slot === 'cel' ? 'Your new goal celebration: <b>' + esc(i.t) + '</b>' : 'Looking good!'}</p>
   <div class="stack"><button class="btn" id="buy">Buy for ${i.price} coins</button><button class="btn sec" id="nob">Not now</button></div><p class="mute small">You have ${c} coins.</p></div>`);
  $('#nob').onclick = () => closeSheet();
  $('#buy').onclick = () => { k.spent += i.price; k.own.push(i.id); k.wear[i.slot] = i.id; save(); closeSheet(); confetti(); toast(i.name + ' is yours!'); };
}

/* ---------- World Tour ---------- */
const placeOf = id => RL.PLACES.find(x => x.id === id) || RL.PLACES[0];
const lookOf = p => placeOf(CK(p).at).look;
const tourRs = pl => rsOf('tour', null, { id: 'tour-' + pl.id, rules: pl.rules });
function canGo(p, pl) { const i = RL.PLACES.indexOf(pl), prev = RL.PLACES[i - 1], st = stamps(p);
  return { stickers: cnt(p) >= pl.need, prev: !prev || st.includes(prev.id), visited: !!CK(p).tour[pl.id] }; }
SPOKES.tour = (p, g) => { const k = CK(p), st = stamps(p);
  $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>World Tour</h1><span class="count">${coinH(coins(p))}</span></div>
   <p class="lede">Now in <b>${esc(placeOf(k.at).name)}</b>. ${st.length} of ${RL.PLACES.length} stamps in your passport.</p>
   <div class="route">${RL.PLACES.map((pl, i) => { const c = canGo(p, pl), stp = st.includes(pl.id), here = k.at === pl.id;
     const sub = stp ? 'Stamp collected' : c.visited ? 'Visited · win all three matches for the stamp' : !c.prev ? 'Collect the stamp in ' + RL.PLACES[i - 1].name + ' first' : !c.stickers ? 'Needs ' + pl.need + ' stickers (you have ' + cnt(p) + ')' : 'Ticket: ' + pl.ticket + ' coins';
     return `<button class="stop ${stp ? 'done' : ''} ${here ? 'here' : ''} ${!c.visited && !(c.prev && c.stickers) ? 'lk' : ''}" data-pl="${pl.id}"><span class="flag" style="--f1:${pl.flag[0]};--f2:${pl.flag[1]}">${stp ? ic('check') : here ? ic('pin') : c.visited || (c.prev && c.stickers) ? ic('plane') : ic('lock')}</span>
      <span><b>${esc(pl.name)}</b><small>${esc(pl.country)} · ${esc(sub)}</small></span><span class="go">${ic('chev')}</span></button>`; }).join('')}</div></div>`;
  bindBack(); document.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => go('play/tour.' + b.dataset.pl, true));
};
function vPlace(p, g, id) { const k = CK(p), pl = placeOf(id), c = canGo(p, pl), T = k.tour[pl.id], rs = tourRs(pl), kit = pl.kit && IT[pl.kit];
  if (!T) { const open = c.prev && c.stickers, afford = coins(p) >= pl.ticket;
    $('#view').innerHTML = `<div class="stack">${back('World Tour')}<section class="place" style="--pg1:${pl.look.g1};--pg2:${pl.look.g2};--f1:${pl.flag[0]};--f2:${pl.flag[1]}"><span class="flag">${ic('plane')}</span><h1>${esc(pl.name)}</h1><p>${esc(pl.country)} · ${esc(pl.look.surface)}</p></section>
     <p>${esc(pl.blurb)}</p>${kit ? `<section class="card row" style="gap:12px"><div style="width:76px;flex:none">${avatar(p, { wear: { shirt: kit.id }, cls: 'mini' })}</div><div><b>Souvenir: ${esc(kit.name)}</b><div class="mute small">Win all three local matches to take it home.</div></div></section>` : ''}
     ${open ? `<button class="btn" id="tk" ${afford ? '' : 'disabled'}>${ic('plane')}${pl.ticket ? 'Buy a ticket: ' + pl.ticket + ' coins' : 'Go there'}</button>${afford ? '' : `<p class="mute small" style="margin:0">You have ${coins(p)} coins. Win stickers and game stars to earn more.</p>`}`
       : `<div class="card"><p style="margin:0">${ic('lock')} ${!c.prev ? 'Collect the stamp in ' + esc(RL.PLACES[RL.PLACES.indexOf(pl) - 1].name) + ' first.' : 'Collect ' + pl.need + ' stickers to travel here. You have ' + cnt(p) + '. Real practice gets you there!'}</p></div>`}</div>`;
    bindBack(); const tk = $('#tk'); if (tk) tk.onclick = () => { if (coins(p) < pl.ticket) return; k.spent += pl.ticket; k.tour[pl.id] = {}; k.at = pl.id; save(); confetti(); toast('Welcome to ' + pl.name + '!'); render(); };
    return; }
  const lesson = N.filter(n => pl.focus.includes(n.group) && !p.s[n.id] && status(n.id) === 'ready').sort((a, b) => a.s - b.s)[0];
  const st = stamps(p).includes(pl.id);
  $('#view').innerHTML = `<div class="stack">${back('World Tour')}<section class="place" style="--pg1:${pl.look.g1};--pg2:${pl.look.g2};--f1:${pl.flag[0]};--f2:${pl.flag[1]}"><span class="flag">${st ? ic('check') : ic('pin')}</span><h1>${esc(pl.name)}</h1><p>${esc(pl.country)} · ${esc(pl.look.surface)}</p></section>
   <p style="margin:0">${esc(pl.blurb)}</p>
   ${k.at !== pl.id ? `<button class="btn ghost" id="here">${ic('pin')}Play my other games here too</button>` : ''}
   <h2 class="sec" style="margin:4px 0 0">Local matches</h2>
   <div class="stack">${pl.matches.map((m, i) => { const s = T['m' + i] || 0, open = i === 0 || (T['m' + (i - 1)] || 0) > 0;
     return `<button class="mini" ${open ? `data-tm="${i}"` : 'disabled style="opacity:.55"'}><span class="tile" style="--c:${pl.flag[0] === '#fff' ? pl.flag[1] : pl.flag[0]};width:52px;height:52px;flex:none">${open ? '<span>' + (i + 1) + '</span>' : ic('lock')}</span><span><b>${esc(m.n)}</b><small>${s ? s + ' of 3 stars' : open ? 'Level ' + (m.lv + 1) + ' defence' : 'Win the match before'}</small></span><span class="go">${ic('chev')}</span></button>`; }).join('')}</div>
   ${st ? `<section class="card chal" style="--c:var(--grass)"><h2>Stamp collected!</h2><p style="margin:0">${kit ? 'The ' + esc(kit.name) + ' is in your Locker.' : 'On to the next stop of your tour.'}</p></section>` : kit ? `<p class="mute small" style="margin:0">Win all three to earn the stamp and the ${esc(kit.name)}.</p>` : ''}
   ${lesson ? `<h2 class="sec" style="margin:4px 0 0">Train like a local</h2><button class="mini" data-open="${esc(lesson.id)}">${tileH(lesson)}<span><b>${esc(lesson.label)}</b><small>${esc(pl.country === 'Home' ? 'A skill for this pitch' : pl.country + ' is famous for ' + lesson.group.toLowerCase())}. Film it to win the sticker.</small></span><span class="go">${ic('chev')}</span></button>` : ''}</div>`;
  bindBack(); bindOpen();
  const h = $('#here'); if (h) h.onclick = () => { k.at = pl.id; save(); toast('Your games are now played in ' + pl.name); render(); };
  document.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { const i = +b.dataset.tm, m = pl.matches[i], def = RL.tourDefence(pl, i, E.rng);
    playGame({ title: m.n, sub: 'World Tour · ' + pl.name, tip: i === 0 ? pl.blurb : '', rs, defence: def, squad: squadFor(p), seed: seedOf(pl.id + i + p.id), look: pl.look, onDone: res => {
      const had = stamps(p).includes(pl.id); if (res.stars > (T['m' + i] || 0)) T['m' + i] = res.stars;
      const now = stamps(p).includes(pl.id); if (now && !had && kit && !k.own.includes(kit.id)) k.own.push(kit.id); save();
      const extra = now && !had ? `<div class="card" style="text-align:left"><b>Passport stamp: ${esc(pl.name)}!</b>${kit ? ' The ' + esc(kit.name) + ' is in your Locker.' : ''}</div>` : '';
      resultScreen(res.stars ? (now && !had ? 'Stamp collected!' : 'You won!') : 'So close! Try again', res, extra, `<button class="btn" id="r1">Back to ${esc(pl.name)}</button>${now && !had && kit ? '<button class="btn sec" id="r2">Wear the new kit</button>' : ''}`);
      document.getElementById('r1').onclick = () => { closeFull(); render(); };
      const r2 = document.getElementById('r2'); if (r2) r2.onclick = () => { k.wear.shirt = kit.id; save(); closeFull(); go('me/locker', true); };
    } }); });
}
