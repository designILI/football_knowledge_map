/* Kickwise Play tab: the hub and its spokes. Loaded before the app script; it uses the
   app's globals (P, K, save, esc, full, closeFull, toast, confetti, TODAY, KITS, render, go)
   only inside functions, at call time. All modes run on KWEngine with KWRules layers. */
const E = self.KWEngine, RL = self.KWRules;
const VX0 = 8, VW = 52, VH = 34;               // the part of the half pitch we draw
let playView = 'hub', duelState = null;

/* ---------- profile game state ---------- */
function G(p) { p.g = p.g || {}; const g = p.g; g.tr = g.tr || 0; g.camp = g.camp || {}; g.botN = g.botN || 0; g.seen = g.seen || {}; g.ev = g.ev || {}; g.log = g.log || []; return g; }
const league = tr => RL.LEAGUES.filter(l => tr >= l[0]).pop();
const seedOf = s => parseInt(E.hash(s), 36) >>> 0;
const unlocked = (p, u) => { const r = RL.UNLOCKS[u]; return !r.any.length || r.any.some(id => p.s[id]); };
const squadFor = (p, loan) => loan || ['striker', unlocked(p, 'winger') ? 'winger' : 'rookie', unlocked(p, 'playmaker') ? 'playmaker' : 'rookie'];
const curEvent = () => RL.activeEvents(TODAY())[0];
const rsOf = (mode, ev, lvl) => E.resolve(RL.BASE, RL.MODES[mode], ev || null, lvl || null);
const rsKey = (mode, ev, lvl) => [mode, ev ? ev.id : '', lvl ? lvl.id : ''].join('|');
function rsFromKey(k) { const [m, e, l] = k.split('|'); return rsOf(m, e ? RL.EVENTS.find(x => x.id === e) : null, l ? RL.LEVELS.find(x => x.id === l) : null); }

/* ---------- share codes (no accounts) ---------- */
const enc = (pre, o) => pre + '.' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
function dec(pre, c) { try { c = (c || '').trim(); if (!c.startsWith(pre + '.')) return null; return JSON.parse(decodeURIComponent(escape(atob(c.slice(pre.length + 1))))); } catch (e) { return null; } }
const cleanDef = d => ({ keeper: d && d.keeper === 'sweeper' ? 'sweeper' : 'line', pieces: ((d && d.pieces) || []).slice(0, 9).map(x => ({ t: String(x.t), x: +x.x || 0, y: +x.y || 0 })) });
function defenceCode(p) { return enc('KWD1', { n: p.name, id: p.id, t: G(p).tr, d: G(p).def }); }
function resultCode(p, key, def, res, extra) { return enc('KWR1', Object.assign({ k: key, rh: E.hash(rsFromKey(key)), dh: E.hash(def), q: res.squad, s: res.seed, i: res.inputs, st: res.stars, sc: res.score, g: res.goals, a: p.name, aid: p.id }, extra || {})); }
/* Verify a result code against a defence we hold: same rules, same defence, same replay. */
function checkResult(o, def) {
  if (!o || !o.k || !Array.isArray(o.i)) return { ok: false, why: 'Not a Kickwise result code' };
  const rs = rsFromKey(o.k);
  if (E.hash(rs) !== o.rh) return { ok: false, why: 'Made with a different version of the rules' };
  if (E.hash(def) !== o.dh) return { ok: false, why: 'It was against a different defence' };
  const v = E.verify(rs, def, { squad: o.q, seed: o.s, inputs: o.i, stars: o.st, score: o.sc });
  return v.ok ? { ok: true, res: v.result } : { ok: false, why: 'The replay does not match the claimed score' };
}

/* ---------- drawing ---------- */
function sizeCanvas(cv) { const w = cv.parentElement.clientWidth, h = Math.round(w * VH / VW), d = devicePixelRatio || 1; cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.setTransform(d * w / VW, 0, 0, d * w / VW, -VX0 * d * w / VW, 0); return c; }
function drawPitch(c, rs, look) {
  const W = rs.pitch.w, gw = rs.goal.w, cx = W / 2, L = look || { g1: '#1f7a3c', g2: '#1b6e35', line: '#ffffffcc' };
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? L.g1 : L.g2; c.fillRect(0, i * 4, W, 4); }
  c.strokeStyle = L.line; c.fillStyle = L.line; c.lineWidth = 0.18;
  c.strokeRect(cx - 20.16, 0, 40.32, 16.5); c.strokeRect(cx - 9.16, 0, 18.32, 5.5);
  c.beginPath(); c.arc(cx, 11, 0.2, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0, 0.05); c.lineTo(W, 0.05); c.stroke();
  c.beginPath(); c.arc(cx, 11, 9.15, 0.65, Math.PI - 0.65); c.stroke();
  c.fillStyle = '#ffffff'; c.fillRect(cx - gw / 2 - 0.15, 0, 0.3, 0.9); c.fillRect(cx + gw / 2 - 0.15, 0, 0.3, 0.9);
  c.fillStyle = '#ffffff55'; c.fillRect(cx - gw / 2, 0, gw, 0.6);
  c.setLineDash([0.6, 0.6]); c.strokeStyle = '#ffffff40'; c.strokeRect(2, rs.zone.y0, W - 4, rs.zone.y1 - rs.zone.y0); c.setLineDash([]);
}
function dot(c, x, y, r, fill, ring) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); if (ring) { c.lineWidth = 0.2; c.strokeStyle = ring; c.stroke(); } }
function label(c, x, y, t, col) { c.fillStyle = col || '#fff'; c.font = '800 1.25px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.05); }
/* defenders are red unless the player's own shirt is red or orange: then they switch to indigo */
let DEFC = ['#e23b3b', '#b52323'];
function defColsFor(hex) { const n = parseInt(String(hex).slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx - mn < 60) return ['#e23b3b', '#b52323']; let h = mx === r ? ((g - b) / (mx - mn)) * 60 : mx === g ? (2 + (b - r) / (mx - mn)) * 60 : (4 + (r - g) / (mx - mn)) * 60; if (h < 0) h += 360;
  return h < 45 || h > 320 ? ['#4b4fc9', '#33369a'] : ['#e23b3b', '#b52323']; }
function drawDefence(c, rs, d, presses) {
  let pi = 0;
  d.pieces.forEach(p => {
    const t = rs.def[p.t];
    if (p.t === 'wall') for (let k = 0; k < t.n; k++) dot(c, p.x + (k - (t.n - 1) / 2) * t.gap, p.y, t.r, DEFC[0], '#fff');
    else if (p.t === 'press') { const q = presses && presses[pi++]; dot(c, q ? q[0] : p.x, q ? q[1] : p.y, t.r, DEFC[0], '#ffe14d'); label(c, q ? q[0] : p.x, q ? q[1] : p.y, '!', '#ffe14d'); }
    else dot(c, p.x, p.y, t.r, DEFC[1], '#fff');
  });
}
function drawKeeper(c, x, y, style) { dot(c, x, y, 0.95, style === 'sweeper' ? '#ff9f1c' : '#ffe14d', '#122018'); label(c, x, y, 'GK', '#122018'); }
function drawAttackers(c, at, kit, carrier, kit2, txt) { at.att.forEach((a, i) => { dot(c, a.x, a.y, 1.05, kit, i === carrier ? '#ffe14d' : (kit2 || '#ffffffaa')); label(c, a.x, a.y, at.units[i].name[0], txt); }); }
function drawBall(c, x, y, h) { const s = 1 + h * 0.15; if (h > 0) dot(c, x + h * 0.3, y + h * 0.3, 0.3, '#0005'); dot(c, x, y - h * 0.5, 0.5 * s, '#fff', '#122018'); }

/* ---------- the game screen (shared by every mode) ---------- */
function playGame(o) {
  const p = P(), sh = shirtOf(p, CK(p).wear.shirt), kit = sh.c1, kit2 = sh.c2, txt = ['#fff', '#f4f4f4', '#ffd400', '#ffc93c', '#7cc4f2'].includes(sh.c1) ? '#221d42' : '#fff', look = o.look || lookOf(p), cel = (IT[CK(p).wear.cel] || IT.c_fist).t, _d = (DEFC = defColsFor(kit)), at = new E.Attack(o.rs, o.defence, o.squad, o.seed);
  let spin = 0, chip = 0, busy = false, drag = null, msg = '';
  full(`<div class="in" style="max-width:640px;gap:10px">
   <div class="row" style="align-items:flex-start"><div><h1 style="font-size:30px">${esc(o.title)}</h1><p class="small" style="margin:2px 0 0">${esc(o.sub || '')}</p></div><button class="btn sec" id="gq" style="flex:none;width:auto;min-height:40px;padding:8px 14px">Quit</button></div>
   <div class="hud" id="hud"></div>
   <div style="position:relative;border-radius:14px;overflow:hidden;touch-action:none"><canvas id="cv" style="display:block;width:100%" aria-label="Pitch. Drag back from the ball to aim and set power, then let go to kick."></canvas><div class="gmsg" id="gmsg"></div></div>
   <div class="ctl" id="ctl"></div>
   ${o.tip ? `<p class="small" style="margin:0">${ic('bulb')} ${esc(o.tip)}</p>` : ''}
  </div>`);
  const cv = document.getElementById('cv'); let c = sizeCanvas(cv);
  const hud = () => { const st = at.state; document.getElementById('hud').innerHTML = `<span>Attempt <b>${Math.min(st.attempt + 1, o.rs.attempts)}/${o.rs.attempts}</b></span><span>Touches <b>${Math.max(0, o.rs.touches - st.touches)}</b></span><span>Goals <b>${at.attempts.filter(a => a.outcome === 'goal').length}</b></span><span>Time <b>${Math.max(0, Math.ceil(o.rs.clock - st.clock))}s</b></span>`; };
  const ctl = () => { const u = at.state.unit; document.getElementById('ctl').innerHTML = `<span class="small" style="font-weight:800">${esc(u.name)} on the ball</span>` +
    (u.ab.has('curve') ? `<div class="seg" role="group" aria-label="Curve">${[[-100, 'Curve left'], [0, 'Straight'], [100, 'Curve right']].map(s => `<button data-sp="${s[0]}" aria-pressed="${spin === s[0]}">${s[1]}</button>`).join('')}</div>` : '') +
    (u.ab.has('chip') ? `<div class="seg"><button id="chip" aria-pressed="${!!chip}">Chip</button></div>` : '');
    document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { spin = +b.dataset.sp; ctl(); });
    const ch = document.getElementById('chip'); if (ch) ch.onclick = () => { chip = chip ? 0 : 1; ctl(); }; };
  const draw = (f) => {
    const st = at.state; drawPitch(c, o.rs, look); drawDefence(c, o.rs, o.defence, f ? f[5] : st.bodies.filter(b => b.t === 'press').map(b => [b.x, b.y]));
    drawKeeper(c, f ? f[3] : st.keeper.x, f ? f[4] : st.keeper.y, o.defence.keeper); drawAttackers(c, at, kit, st.carrier, kit2, txt);
    const bx = f ? f[0] : st.ball.x, by = f ? f[1] : st.ball.y; drawBall(c, bx, by, f ? f[2] : 0);
    if (drag && drag.p > 0.04) { const L = 4 + drag.p * 14; c.setLineDash([0.5, 0.5]); c.strokeStyle = drag.p > 0.85 ? '#ff6a1f' : '#ffe14d'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + drag.ux * L, by + drag.uy * L); c.stroke(); c.setLineDash([]); dot(c, bx + drag.ux * L, by + drag.uy * L, 0.3, c.strokeStyle); }
  };
  const say = (t, ms) => { const m = document.getElementById('gmsg'); m.textContent = t; m.classList.add('on'); setTimeout(() => m.classList.remove('on'), ms || 900); };
  const OUT = { goal: 'GOAL!', saved: 'Saved by the keeper', blocked: 'Blocked!', out: 'Missed: out of play', lost: 'The ball stopped', timeout: 'Out of time', pass: 'Pass! Now shoot' };
  const toPitch = e => { const r = cv.getBoundingClientRect(); return [VX0 + (e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
  cv.addEventListener('pointerdown', e => { if (busy || at.done) return; cv.setPointerCapture(e.pointerId); drag = { s: toPitch(e), p: 0, ux: 0, uy: -1 }; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const q = toPitch(e), dx = drag.s[0] - q[0], dy = drag.s[1] - q[1], l = Math.sqrt(dx * dx + dy * dy); if (l > 0.01) { drag.ux = dx / l; drag.uy = dy / l; } drag.p = Math.min(1, l / 12); draw(); });
  const release = () => { if (!drag) return; const d = drag; drag = null; if (d.p < 0.08) { draw(); return; }
    const m = Math.max(Math.abs(d.ux), Math.abs(d.uy)); kick({ dx: Math.round(d.ux / m * 1000), dy: Math.round(d.uy / m * 1000), p: Math.max(1, Math.round(d.p * 100)), s: spin, c: chip }); };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', () => { drag = null; draw(); });
  function kick(inp) {
    busy = true; const r = at.kick(inp); let i = 0; const t0 = performance.now(), fr = r.frames;
    const anim = now => { i = Math.min(fr.length - 1, Math.floor((now - t0) / 33)); draw(fr[i]); if (i < fr.length - 1) requestAnimationFrame(anim); else end(); };
    const end = () => { say(r.outcome === 'goal' ? 'GOAL! ' + cel : OUT[r.outcome] || r.outcome, r.outcome === 'goal' ? 1300 : 1000); if (r.outcome === 'goal') confetti();
      setTimeout(() => { busy = false; chip = 0; spin = 0; hud(); ctl(); draw(); if (at.done) finish(); }, r.outcome === 'goal' ? 1300 : 1000); };
    requestAnimationFrame(anim);
  }
  function finish() { const res = at.result(); o.onDone(res, at); }
  document.getElementById('gq').onclick = () => { if (at.inputs.length && !confirm('Quit this attack? It will count as finished.')) return; while (!at.done) at.endAttempt('lost'); finish(); };
  addEventListener('resize', () => { if (document.getElementById('cv')) { c = sizeCanvas(cv); draw(); } });
  hud(); ctl(); draw();
}
function resultScreen(title, res, lines, buttons) {
  full(`<div class="in cel">${starsH(res.stars)}<h1>${esc(title)}</h1>
   <p>${res.goals} goal${res.goals === 1 ? '' : 's'} · ${res.score} points</p>${lines || ''}${(cg => cg ? `<div class="xp">+${cg} coins</div>` : '')(coinGain(P()))}<div class="stack">${buttons}</div></div>`);
  if (res.stars) confetti();
}

/* ---------- hub ---------- */
function vPlay(p) {
  const g = G(p), lg = league(g.tr), ev = curEvent();
  if (playView !== 'hub') { const [v, a] = playView.split('.'); if (v === 'tour' && a) return vPlace(p, g, a); if (SPOKES[v]) return SPOKES[v](p, g); }
  const campStars = Object.values(g.camp).reduce((a, x) => a + x.st, 0);
  const sq = squadFor(p);
  const MC = { campaign: 'var(--sky)', tour: 'var(--sun)', league: 'var(--tang)', duel: 'var(--berry)', war: 'var(--grass)', raid: 'var(--mint)' };
  const mode = (k, extra) => { const m = RL.MODES[k]; return `<button class="mode ${k === 'tour' ? 'dark' : ''}" data-pv="${k}" style="--mc:${MC[k]}">${ic(m.icon)}<b>${esc(m.name)}</b><small>${esc(extra || m.blurb)}</small></button>`; };
  $('#view').innerHTML = `<div class="stack">
   <div class="pagehd"><h1>Play</h1><span class="count"><span style="color:${lg[2]}">${ic('trophy')} ${g.tr}</span> ${coinH(coins(p))}</span></div>
   <p class="lede">${esc(lg[1])} · playing in ${esc(placeOf(CK(p).at).name)}. Win real skill stickers to make your squad stronger.</p>
   <section class="card chal dark" style="--c:var(--sun)">${ic(ev.icon, 'big')}<h2>${esc(ev.name)}</h2><div class="meta"><span>Event</span>${ev.to ? '<span>Until ' + ev.to.slice(5).replace('-', '/') + '</span>' : ''}</div><p>${esc(ev.blurb)}${g.ev[ev.id] ? ' Your best: ' + g.ev[ev.id].sc + ' points.' : ''}</p><button class="btn" data-pv="event">Play the event</button></section>
   <div class="modes">
   ${mode('campaign', `${campStars} of ${RL.LEVELS.length * 3} stars. Solo levels that teach every trick.`)}
   ${mode('tour', `${stamps(p).length} of ${RL.PLACES.length} stamps. Travel to football countries and win their kits.`)}
   ${mode('league')}
   ${mode('duel', 'Pass the phone. Same defence, most stars wins.')}
   ${mode('war')}
   ${mode('raid')}
   </div>
   <section class="card"><div class="row"><h2 class="sec" style="flex:none;margin:0">Your squad</h2><button class="btn ghost" data-pv="defence" style="flex:none;width:auto">${ic('wall')} My defence</button></div>
    <div class="stack" style="margin-top:10px">${['striker', 'winger', 'playmaker'].map(u => { const t = RL.BASE.unitTypes[u], on = unlocked(p, u);
      return `<div class="row" style="gap:12px"><span class="av" style="--kit:${on ? KITS[p.kit][1] : '#888'};flex:none">${t.name[0]}</span><div style="flex:1"><b>${t.name}</b>${t.ab.length ? ` · can ${t.ab.join(', ')}` : ' · full power'}<div class="mute small">${on ? 'In your squad' : 'Locked: ' + esc(RL.UNLOCKS[u].how)}</div></div></div>`; }).join('')}</div>
    <p class="mute small" style="margin:10px 0 0">A Rookie fills any locked place. Squad today: ${sq.map(u => RL.BASE.unitTypes[u].name).join(', ')}.</p></section>
  </div>`;
  document.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => go('play/' + b.dataset.pv, true));
}
const back = (t) => `<div class="pagehd" style="min-height:0"><button class="back" id="pback">${ic('back')}${t || 'Play'}</button></div>`;
function bindBack() { const b = document.getElementById('pback'); if (b) b.onclick = () => { if (history.state && history.state.kw) history.back(); else go('play'); }; }
function addLog(g, t) { g.log.unshift(TODAY() + ' · ' + t); g.log = g.log.slice(0, 30); }

/* ---------- spokes ---------- */
const SPOKES = {
  /* Solo campaign: completion stored with its replay and re-verified on display. */
  campaign(p, g) {
    $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>${RL.MODES.campaign.name}</h1></div><p class="mute" style="margin:0">Each level teaches one trick. Get a star to open the next.</p>
    <div class="stack">${RL.LEVELS.map((L, i) => { const r = g.camp[L.id], open = i === 0 || (g.camp[RL.LEVELS[i - 1].id] || {}).st > 0;
      let ver = ''; if (r) { const v = E.verify(rsOf('campaign', null, L), L.defence, { squad: r.q, seed: r.s, inputs: r.i, stars: r.st, score: r.sc }); ver = v.ok ? ' · replay checked' : ' · replay failed'; }
      return `<button class="mini" ${open ? `data-lv="${L.id}"` : 'disabled style="opacity:.5"'}><span class="tile" style="--c:var(--sky);width:52px;height:52px;font-size:22px;flex:none">${open ? '<span>' + (i + 1) + '</span>' : ic('lock')}</span><span><b>${esc(L.name)}</b><small>${r ? r.st + ' of 3 stars · ' + r.sc + ' pts' + ver : open ? esc(L.tip) : 'Win a star on the level before'}</small></span><span class="go">${ic('chev')}</span></button>`; }).join('')}</div></div>`;
    bindBack();
    document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => {
      const L = RL.LEVELS.find(x => x.id === b.dataset.lv), rs = rsOf('campaign', null, L);
      playGame({ title: L.name, sub: RL.MODES.campaign.name, tip: L.tip, rs, defence: L.defence, squad: squadFor(p, L.loan), seed: seedOf(L.id), onDone: res => {
        const old = g.camp[L.id];
        if (!old || res.stars > old.st || (res.stars === old.st && res.score > old.sc)) g.camp[L.id] = { st: res.stars, sc: res.score, q: res.squad, s: res.seed, i: res.inputs };
        save(); resultScreen(res.stars ? 'Level complete!' : 'Not this time', res, `<p class="small">Your best run is saved with its replay, so it can be checked.</p>`, `<button class="btn" id="r1">Back to the Academy</button><button class="btn sec" id="r2">Try again</button>`);
        document.getElementById('r1').onclick = () => { closeFull(); render(); };
        document.getElementById('r2').onclick = () => b.onclick(); } });
    });
  },

  /* Asynchronous PvP: attack saved defences (bots or friends' codes) while they're offline. */
  league(p, g) {
    const lv = Math.min(5, Math.floor(g.tr / 60)), ev = curEvent(), seed = seedOf('bot' + p.id + g.botN), name = RL.BOT_NAMES[seedOf(p.id + g.botN) % RL.BOT_NAMES.length];
    const bot = RL.botDefence(seed, lv, E.rng);
    $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>League</h1><span class="count">${ic('trophy')} ${g.tr}</span></div>
    <p class="mute" style="margin:0">Attack defences that other players saved. They don't need to be online. ${esc(ev.name)} rules are on this week.</p>
    <section class="card"><h2 style="font-size:28px;margin:0 0 4px">Next up: ${esc(name)}</h2><p class="mute small" style="margin:0 0 10px">${bot.pieces.length} defenders · ${bot.keeper} keeper · level ${lv + 1}</p><button class="btn" id="lb">Attack</button></section>
    <section class="card"><h2 style="font-size:24px">Attack a friend</h2><p class="mute small" style="margin:4px 0 10px">Paste the defence code a friend sent you.</p><textarea id="fd" placeholder="KWD1.…" aria-label="Friend's defence code"></textarea><button class="btn sec" id="fa" style="margin-top:8px">Attack their defence</button></section>
    <section class="card"><h2 style="font-size:24px">Attacks on my defence</h2><p class="mute small" style="margin:4px 0 10px">Paste result codes friends send back. Kickwise replays each one to check it.</p><textarea id="rc" placeholder="KWR1.…" aria-label="Result codes"></textarea><button class="btn sec" id="ra" style="margin-top:8px">Check results</button></section>
    ${g.log.length ? `<section class="card"><h2 style="font-size:24px">Recent</h2><ul class="small" style="margin:6px 0 0;padding-left:18px">${g.log.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}</div>`;
    bindBack();
    const key = rsKey('league', ev), rs = rsOf('league', ev);
    const trophies = st => st ? st * 8 + (st === 3 ? 4 : 0) : 0;
    document.getElementById('lb').onclick = () => playGame({ title: name, sub: 'League · ' + ev.name, rs, defence: bot, squad: squadFor(p), seed, onDone: res => {
      const d = trophies(res.stars); g.tr = Math.max(0, g.tr + d); g.botN++; addLog(g, `${name}: ${res.stars} stars (+${d} trophies)`); save();
      resultScreen(res.stars ? 'You won!' : 'So close! Try again', res, `<p><b>${d ? '+' + d + ' trophies' : 'No trophies lost. Have another go!'}</b></p>`, `<button class="btn" id="r1">Next opponent</button>`);
      document.getElementById('r1').onclick = () => { closeFull(); render(); }; } });
    document.getElementById('fa').onclick = () => {
      const o = dec('KWD1', document.getElementById('fd').value); if (!o || !o.d) return toast('That is not a defence code');
      const def = cleanDef(o.d), v = E.validateDefence(rs, def); if (!v.ok) return toast('That defence breaks the rules: ' + v.err[0]);
      if (o.id === p.id) return toast('That is your own defence. Use "Try my defence".');
      const sd = seedOf(E.hash(def) + p.id + g.botN);
      playGame({ title: o.n + "'s defence", sub: 'League · ' + ev.name, rs, defence: def, squad: squadFor(p), seed: sd, onDone: res => {
        const d = trophies(res.stars); g.tr = Math.max(0, g.tr + d); g.botN++; addLog(g, `${o.n}: ${res.stars} stars (+${d} trophies)`); save();
        const code = resultCode(p, key, def, res, { to: o.id });
        resultScreen(res.stars ? 'You broke through!' : 'They held on', res, `<p><b>${d > 0 ? '+' : ''}${d} trophies</b>. Send this result code to ${esc(o.n)} so they see your attack:</p><textarea readonly id="rcode">${esc(code)}</textarea>`, `<button class="btn" id="r0">Copy result code</button><button class="btn sec" id="r1">Done</button>`);
        document.getElementById('r0').onclick = () => copy(code);
        document.getElementById('r1').onclick = () => { closeFull(); render(); }; } });
    };
    document.getElementById('ra').onclick = () => {
      const codes = document.getElementById('rc').value.split(/\s+/).filter(Boolean); if (!codes.length) return;
      if (!g.def) return toast('Build your defence first');
      let n = 0;
      codes.forEach(c => { const o = dec('KWR1', c); if (!o) return; const h = E.hash(c); if (g.seen[h]) return; const r = checkResult(o, g.def);
        if (!r.ok) { addLog(g, `${o.a || '?'}'s attack: not counted (${r.why})`); return; }
        g.seen[h] = 1; n++; const d = r.res.stars ? 0 : 5; g.tr = Math.max(0, g.tr + d); addLog(g, `${o.a} attacked you: ${r.res.stars} stars, checked (+${d} trophies)`); });
      save(); toast(n ? n + ' result' + (n > 1 ? 's' : '') + ' checked' : 'No new results'); render();
    };
  },

  /* Defence builder: the "base" others attack. */
  defence(p, g) {
    const rs = rsOf('league', curEvent()); let d = cleanDef(g.def || { keeper: 'line', pieces: [] }), tool = 'block';
    $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>My defence</h1><span class="count" id="bud"></span></div>
    <p class="mute" style="margin:0">Tap the dashed zone to place a defender, and tap one again to remove it. Friends attack this while you're away.</p>
    <div class="seg" id="tools">${Object.keys(rs.def).map(k => `<button data-tool="${k}">${esc(rs.def[k].name)} · ${rs.def[k].cost}</button>`).join('')}<button data-kp="1"></button></div>
    <div style="border-radius:14px;overflow:hidden;touch-action:manipulation"><canvas id="dcv" style="display:block;width:100%"></canvas></div>
    <p class="small" id="derr" style="margin:0;color:var(--tech)"></p>
    <div class="row"><button class="btn" id="dsave">Save defence</button><button class="btn sec" id="dtest">Test it</button></div>
    <section class="card"><h2 style="font-size:22px">Share it</h2><p class="mute small" style="margin:4px 0 10px">Send your defence code to friends. They attack it in the League and send back a result code.</p><button class="btn ghost" id="dshare">Copy my defence code</button></section></div>`;
    bindBack();
    const cv = document.getElementById('dcv'); let c = sizeCanvas(cv);
    const upd = () => { const v = E.validateDefence(rs, d); document.getElementById('bud').textContent = v.cost + '/' + rs.budget;
      document.getElementById('derr').textContent = v.ok ? '' : v.err[0];
      document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
      const kb = document.querySelector('[data-kp]'); kb.textContent = (d.keeper === 'sweeper' ? 'Sweeper keeper · 2' : 'Line keeper · 0'); kb.setAttribute('aria-pressed', d.keeper === 'sweeper');
      DEFC = ['#e23b3b', '#b52323']; drawPitch(c, rs); drawDefence(c, rs, d); drawKeeper(c, rs.pitch.w / 2, 0.6, d.keeper);
      rs.spawn.forEach(s => { dot(c, s[0], s[1], 0.8, '#ffffff33', '#ffffff88'); }); return v; };
    document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; upd(); });
    document.querySelector('[data-kp]').onclick = () => { d.keeper = d.keeper === 'sweeper' ? 'line' : 'sweeper'; upd(); };
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = Math.round(VX0 + (e.clientX - r.left) / r.width * VW), y = Math.round((e.clientY - r.top) / r.height * VH);
      const hit = d.pieces.findIndex(q => (q.x - x) ** 2 + (q.y - y) ** 2 < (q.t === 'wall' ? 4 : 2.5));
      if (hit >= 0) d.pieces.splice(hit, 1); else { const t = { t: tool, x, y }, v = E.validateDefence(rs, { keeper: d.keeper, pieces: d.pieces.concat(t) }); if (!v.ok) return toast(v.err[v.err.length - 1]); d.pieces.push(t); }
      upd(); });
    document.getElementById('dsave').onclick = () => { if (!upd().ok) return toast('Fix the defence first'); g.def = cleanDef(d); save(); toast('Defence saved'); };
    document.getElementById('dtest').onclick = () => { if (!upd().ok) return toast('Fix the defence first'); const rt = rsOf('practice');
      playGame({ title: 'Try my defence', sub: 'Practice', rs: rt, defence: cleanDef(d), squad: squadFor(p), seed: seedOf(String(Date.now())), onDone: res => {
        resultScreen(res.stars ? 'Your defence leaks!' : 'Solid defence', res, '', `<button class="btn" id="r1">Back to the builder</button>`); document.getElementById('r1').onclick = () => { closeFull(); render(); }; } }); };
    document.getElementById('dshare').onclick = () => { if (!g.def) return toast('Save your defence first'); copy(defenceCode(p)); };
    upd();
  },

  /* Duel: two players, same defence, same seed, taking turns on one device (pass and play).
     Inputs are the whole match, so a network version can sync just inputs later. */
  duel(p) {
    const opts = K.players.map(q => `<option value="${esc(q.id)}">${esc(q.name)}</option>`).join('') + '<option value="guest">Guest</option>';
    if (!duelState || duelState.done) {
      $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>Duel</h1></div><p class="mute" style="margin:0">Pass the phone. Three rounds; both players attack the same defence in the same conditions. Most stars wins; points break ties.</p>
      <section class="card stack"><label><b>Player 1</b><br><select id="d1" style="font:inherit;padding:10px;border-radius:12px;width:100%">${opts}</select></label><label><b>Player 2</b><br><select id="d2" style="font:inherit;padding:10px;border-radius:12px;width:100%">${opts}</select></label><button class="btn" id="dgo">Kick off</button></section>
      ${duelState && duelState.done ? duelBoard() : ''}</div>`;
      bindBack();
      const s2 = document.getElementById('d2'); s2.value = K.players.length > 1 ? K.players.find(q => q.id !== p.id).id : 'guest'; document.getElementById('d1').value = p.id;
      document.getElementById('dgo').onclick = () => { const a = document.getElementById('d1').value, b = s2.value; if (a === b && a !== 'guest') return toast('Pick two different players');
        const nm = id => id === 'guest' ? 'Guest' : K.players.find(q => q.id === id).name, base = seedOf('duel' + Date.now());
        duelState = { pl: [{ id: a, n: nm(a), st: 0, sc: 0 }, { id: b, n: nm(b), st: 0, sc: 0 }], round: 0, turn: 0, base, rounds: [] }; duelTurn(); };
      return;
    }
    duelTurn();
  },

  /* Team war: preparation phase (collect defences) then battle phase (attack the rival's). */
  war(p, g) {
    const W = K.war;
    if (!W) {
      $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>Team Match</h1></div><p class="mute" style="margin:0">Your team against another team. <b>Prep:</b> everyone builds a defence and the captains swap team packs. <b>Battle:</b> attack the rival bases and pool your stars. Results are checked by replay.</p>
      <section class="card stack"><label><b>Our team name</b><input id="wu" maxlength="24" style="font:inherit;width:100%;padding:10px;border:1px solid var(--line);border-radius:12px" placeholder="e.g. Blue Hawks U10"></label><button class="btn" id="wgo">Start a war (I'm the captain)</button></section></div>`;
      bindBack();
      document.getElementById('wgo').onclick = () => { const u = document.getElementById('wu').value.trim(); if (!u) return toast('Name your team'); K.war = { us: u, them: '', phase: 'prep', ours: [], theirs: [], hits: [], their: [] }; save(); render(); };
      return;
    }
    const rs = rsOf('war'), key = rsKey('war');
    // our pack = this device's saved defences + pasted teammate defence codes
    const devDefs = K.players.filter(q => q.g && q.g.def).map(q => ({ n: q.name, id: q.id, d: q.g.def }));
    const ours = devDefs.concat(W.ours.filter(o => !devDefs.some(x => x.id === o.id)));
    const best = {}; W.hits.forEach(h => { best[h.dh] = Math.max(best[h.dh] || 0, h.st); });
    const theirBest = {}; W.their.forEach(h => { theirBest[h.dh] = Math.max(theirBest[h.dh] || 0, h.st); });
    const usStars = Object.values(best).reduce((a, b) => a + b, 0), themStars = Object.values(theirBest).reduce((a, b) => a + b, 0);
    const pack = enc('KWT1', { team: W.us, m: ours.map(o => ({ n: o.n, id: o.id, d: o.d })) });
    $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>${esc(W.us)}</h1><span class="count">${W.phase === 'prep' ? 'Prep' : W.phase === 'battle' ? 'Battle' : 'Final'}</span></div>
    ${W.phase !== 'prep' ? `<section class="card" style="text-align:center"><div class="row"><div><b class="dsp" style="font-size:40px">${usStars}</b><br>${esc(W.us)}</div><div class="dsp" style="font-size:26px;flex:none">v</div><div><b class="dsp" style="font-size:40px">${themStars}</b><br>${esc(W.them || 'Rival')}</div></div></section>` : ''}
    <section class="card"><h2 style="font-size:22px">1 · Our defences (${ours.length})</h2><p class="mute small" style="margin:4px 0 8px">Players on this phone are added when they save a defence. Paste teammates' defence codes below.</p>
     <ul class="small" style="margin:0 0 8px;padding-left:18px">${ours.map(o => `<li>${esc(o.n)}${theirBest[E.hash(o.d)] != null ? ' · attacked: ' + theirBest[E.hash(o.d)] + ' stars' : ''}</li>`).join('') || '<li>None yet</li>'}</ul>
     ${W.phase === 'prep' ? `<textarea id="wd" placeholder="Teammates' KWD1 codes"></textarea><button class="btn ghost" id="wda" style="margin-top:6px">Add defences</button>` : ''}
     <button class="btn ghost" id="wpack" style="margin-top:6px">Copy our team pack for the rival captain</button></section>
    <section class="card"><h2 style="font-size:22px">2 · Rival bases</h2>
     ${W.theirs.length ? `<div class="stack" style="margin-top:8px">${W.theirs.map((o, i) => `<button class="mini" ${W.phase === 'battle' ? `data-base="${i}"` : 'disabled'}><span class="tile" style="--c:var(--tech);width:44px;height:44px;font-size:18px;flex:none"><span>${i + 1}</span></span><span><b>${esc(o.n)}</b><small>${o.d.pieces.length} defenders · ${best[E.hash(o.d)] ? 'best ' + best[E.hash(o.d)] + ' stars' : 'no stars yet'}</small></span>${W.phase === 'battle' ? '<span class="go">' + ic('chev') + '</span>' : ''}</button>`).join('')}</div>`
       : `<p class="mute small" style="margin:4px 0 8px">Paste the rival captain's team pack.</p><textarea id="wt" placeholder="KWT1.…"></textarea><button class="btn ghost" id="wta" style="margin-top:6px">Load rival bases</button>`}</section>
    ${W.phase === 'prep' ? `<button class="btn" id="wbat" ${ours.length && W.theirs.length ? '' : 'disabled style="opacity:.5"'}>Start the battle phase</button>` : ''}
    ${W.phase === 'battle' ? `<section class="card"><h2 style="font-size:22px">3 · Share results</h2><p class="mute small" style="margin:4px 0 8px">Teammates on other phones: paste their war result codes. Rival attacks on our bases: paste the rival captain's results. Every code is replayed to check it.</p>
      <textarea id="wr" placeholder="KWR1 codes"></textarea><button class="btn ghost" id="wra" style="margin-top:6px">Check codes</button><button class="btn ghost" id="wout" style="margin-top:6px">Copy all our results for the rival captain</button></section>
      <button class="btn grn" id="wend">End the war</button>` : ''}
    ${W.phase === 'done' ? `<section class="card chal" style="--c:var(--soc)"><h2>${usStars > themStars ? 'We won the match!' : usStars < themStars ? esc(W.them) + ' won this one' : 'A draw!'}</h2><p>${usStars} stars to ${themStars}.</p></section>` : ''}
    <button class="btn ghost" id="wdel">${W.phase === 'done' ? 'Start a new war' : 'Cancel this war'}</button></div>`;
    bindBack();
    const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    on('wpack', () => copy(pack));
    on('wda', () => { let n = 0; document.getElementById('wd').value.split(/\s+/).forEach(c => { const o = dec('KWD1', c); if (!o || !o.d) return; const d = cleanDef(o.d); if (!E.validateDefence(rs, d).ok) return; W.ours = W.ours.filter(x => x.id !== o.id).concat({ n: o.n, id: o.id, d }); n++; }); save(); toast(n + ' defence' + (n === 1 ? '' : 's') + ' added'); render(); });
    on('wta', () => { const o = dec('KWT1', document.getElementById('wt').value); if (!o || !Array.isArray(o.m)) return toast('That is not a team pack');
      W.them = String(o.team || 'Rival').slice(0, 24); W.theirs = o.m.map(x => ({ n: String(x.n).slice(0, 24), id: x.id, d: cleanDef(x.d) })).filter(x => E.validateDefence(rs, x.d).ok).slice(0, 15); save(); render(); });
    on('wbat', () => { W.phase = 'battle'; W.ourHashes = ours.map(o => E.hash(o.d)); W.oursFrozen = ours; save(); render(); });
    on('wend', () => { if (!confirm('End the war and show the final score?')) return; W.phase = 'done'; save(); render(); });
    on('wdel', () => { if (W.phase !== 'done' && !confirm('Cancel this war?')) return; K.war = null; save(); render(); });
    on('wout', () => copy(W.hits.map(h => h.code).join('\n')));
    on('wra', () => { let n = 0, bad = 0; const defs = (W.oursFrozen || ours); document.getElementById('wr').value.split(/\s+/).filter(Boolean).forEach(c => {
      const o = dec('KWR1', c); if (!o) return; const h = E.hash(c); if (W.hits.some(x => x.h === h) || W.their.some(x => x.h === h)) return;
      const mine = W.theirs.find(x => E.hash(x.d) === o.dh), theirs = defs.find(x => E.hash(x.d) === o.dh);
      const target = mine || theirs; if (!target) { bad++; return; } const r = checkResult(o, target.d); if (!r.ok) { bad++; return; }
      (mine ? W.hits : W.their).push({ h, dh: o.dh, st: r.res.stars, a: o.a, code: c }); n++; }); save(); toast(n + ' checked' + (bad ? ', ' + bad + ' not counted' : '')); render(); });
    document.querySelectorAll('[data-base]').forEach(b => b.onclick = () => { const o = W.theirs[+b.dataset.base], mine = W.hits.filter(h => h.a === p.name).length;
      if (mine >= 2) return toast(p.name + ' has used both war attacks');
      playGame({ title: o.n + "'s base", sub: 'Team Match · attack ' + (mine + 1) + ' of 2', rs, defence: o.d, squad: squadFor(p), seed: seedOf('war' + E.hash(o.d) + p.id + mine), onDone: res => {
        const code = resultCode(p, key, o.d, res); W.hits.push({ h: E.hash(code), dh: E.hash(o.d), st: res.stars, a: p.name, code }); save();
        resultScreen(res.stars + ' star' + (res.stars === 1 ? '' : 's') + ' for the team', res, '', `<button class="btn" id="r1">Back to the war</button>`); document.getElementById('r1').onclick = () => { closeFull(); render(); }; } }); });
  },

  /* Co-op raid: a weekly capital everyone attacks together; goals are pooled. */
  raid(p) {
    const wk = weekKey(), rs = rsOf('raid'), key = rsKey('raid');
    if (!K.raid || K.raid.week !== wk) K.raid = { week: wk, hits: [] };
    const R = K.raid, ds = RL.raidFor(wk, E.rng);
    let pool = R.hits.reduce((a, h) => a + h.g, 0); const st = ds.map(d => { const got = Math.min(d.hp, pool); pool -= got; return got; });
    const cur = ds.findIndex((d, i) => st[i] < d.hp), mine = R.hits.filter(h => h.aid === p.id).length;
    $('#view').innerHTML = `<div class="stack">${back()}<div class="pagehd"><h1>Team Quest</h1><span class="count">Week ${wk.slice(-2)}</span></div>
    <p class="mute" style="margin:0">Your whole team attacks the same capital this week. Every goal knocks down its walls. Three attacks each.</p>
    ${ds.map((d, i) => `<section class="card"><div class="row"><b class="dsp" style="font-size:24px;flex:none">${ic(i < cur || cur < 0 ? 'check' : i === cur ? 'castle' : 'lock')} ${esc(d.name)}</b><span class="mute small" style="text-align:right">${st[i]}/${d.hp} goals</span></div><div class="lvl" style="margin-top:8px"><i style="width:${Math.round(st[i] / d.hp * 100)}%;background:linear-gradient(90deg,var(--tech),var(--sun))"></i></div></section>`).join('')}
    ${cur < 0 ? '<section class="card chal" style="--c:var(--soc)"><h2>Castle taken!</h2><p>Great teamwork. A new castle opens next week.</p></section>' : `<button class="btn" id="rgo" ${mine >= 3 ? 'disabled style="opacity:.5"' : ''}>${mine >= 3 ? p.name + ' has used all 3 attacks' : 'Attack ' + esc(ds[cur].name) + ' (' + (3 - mine) + ' left)'}</button>`}
    <section class="card"><h2 style="font-size:22px">Raiders</h2><ul class="small" style="margin:6px 0 8px;padding-left:18px">${Object.entries(R.hits.reduce((a, h) => (a[h.n] = (a[h.n] || 0) + h.g, a), {})).map(([n, gg]) => `<li>${esc(n)}: ${gg} goal${gg === 1 ? '' : 's'}</li>`).join('') || '<li>No attacks yet this week</li>'}</ul>
     <p class="mute small" style="margin:0 0 8px">Teammates on other phones send their quest codes; paste them here. They're replayed to check them.</p><textarea id="rr" placeholder="KWR1 codes"></textarea><div class="row" style="margin-top:6px"><button class="btn ghost" id="rra">Add codes</button><button class="btn ghost" id="rro">Copy my quest codes</button></div></section></div>`;
    bindBack();
    const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    on('rgo', () => { const d = ds[cur]; playGame({ title: d.name, sub: 'Team Quest · attack ' + (mine + 1) + ' of 3', rs, defence: d.defence, squad: squadFor(p), seed: seedOf(wk + d.id + p.id + mine), onDone: res => {
      const code = resultCode(p, key, d.defence, res, { w: wk }); R.hits.push({ h: E.hash(code), aid: p.id, n: p.name, g: res.goals, code }); save();
      resultScreen(res.goals + ' goal' + (res.goals === 1 ? '' : 's') + ' for the quest', res, '', `<button class="btn" id="r1">Back to the quest</button>`); document.getElementById('r1').onclick = () => { closeFull(); render(); }; } }); });
    on('rro', () => { const c = R.hits.filter(h => h.aid === p.id).map(h => h.code).join('\n'); if (!c) return toast('No quest attacks yet'); copy(c); });
    on('rra', () => { let n = 0, bad = 0; document.getElementById('rr').value.split(/\s+/).filter(Boolean).forEach(c => { const o = dec('KWR1', c); if (!o || o.w !== wk) { bad++; return; } const h = E.hash(c); if (R.hits.some(x => x.h === h)) return;
      const d = ds.find(x => E.hash(x.defence) === o.dh); const r = d && checkResult(o, d.defence); if (!r || !r.ok) { bad++; return; }
      if (R.hits.filter(x => x.aid === o.aid).length >= 3) { bad++; return; } R.hits.push({ h, aid: o.aid, n: String(o.a).slice(0, 24), g: r.res.goals, code: c }); n++; }); save(); toast(n + ' added' + (bad ? ', ' + bad + ' not counted' : '')); render(); });
  },

  /* Limited-time event: the event's rule layer on a seeded defence; best score kept. */
  event(p, g) {
    const ev = curEvent(), rs = rsOf('league', ev), def = RL.botDefence(seedOf(ev.id), 3, E.rng), b = g.ev[ev.id];
    $('#view').innerHTML = `<div class="stack">${back()}<section class="card chal" style="--c:var(--berry)">${ic(ev.icon, 'big')}<h2>${esc(ev.name)}</h2><div class="meta"><span>Event</span>${ev.to ? '<span>Until ' + ev.to.slice(5).replace('-', '/') + '</span>' : ''}</div><p>${esc(ev.blurb)}</p><button class="btn" id="ego">Play</button></section>
    <p class="mute" style="margin:0">Same defence for everyone. Beat your best score: ${b ? b.sc + ' points, ' + b.st + ' stars' : 'none yet'}.</p></div>`;
    bindBack();
    document.getElementById('ego').onclick = () => playGame({ title: ev.name, sub: 'Event', rs, defence: def, squad: squadFor(p), seed: seedOf(ev.id + p.id + Date.now()), onDone: res => {
      const nb = !b || res.score > b.sc; if (nb) g.ev[ev.id] = { st: res.stars, sc: res.score }; save();
      resultScreen(nb ? 'New best!' : 'Good try', res, '', `<button class="btn" id="r1">Done</button>`); document.getElementById('r1').onclick = () => { closeFull(); render(); }; } });
  }
};
function duelTurn() {
  const D = duelState, pl = D.pl[D.turn], seed = D.base + D.round, def = RL.botDefence(seed, 2 + D.round, E.rng), rs = rsOf('duel');
  full(`<div class="in cel"><div class="hero sky">${ic('bolt')}</div><h1>Round ${D.round + 1} of 3</h1><p>Pass the phone to <b>${esc(pl.n)}</b>.</p>${duelBoard()}<button class="btn" id="dgo2">${esc(pl.n)}: ready!</button><button class="btn sec" id="dx">Stop the duel</button></div>`);
  document.getElementById('dx').onclick = () => { duelState = null; closeFull(); render(); };
  document.getElementById('dgo2').onclick = () => playGame({ title: pl.n, sub: 'Duel · round ' + (D.round + 1), rs, defence: def, squad: squadFor(K.players.find(q => q.id === pl.id) || P()), seed, onDone: res => {
    pl.st += res.stars; pl.sc += res.score; D.rounds.push({ r: D.round, n: pl.n, st: res.stars, sc: res.score });
    if (D.turn === 0) D.turn = 1; else { D.turn = 0; D.round++; }
    if (D.round >= 3) { D.done = true; const [a, b] = D.pl, w = a.st !== b.st ? (a.st > b.st ? a : b) : a.sc !== b.sc ? (a.sc > b.sc ? a : b) : null;
      full(`<div class="in cel"><div class="hero sun">${ic('trophy')}</div><h1>${w ? esc(w.n) + ' wins!' : 'A draw!'}</h1>${duelBoard()}<button class="btn" id="dd">Done</button></div>`); if (w) confetti();
      document.getElementById('dd').onclick = () => { closeFull(); render(); }; }
    else duelTurn(); } });
}
function duelBoard() { const D = duelState; if (!D) return ''; return `<div class="card" style="text-align:left"><table style="width:100%;border-collapse:collapse">${D.pl.map(x => `<tr><td><b>${esc(x.n)}</b></td><td style="text-align:right">${x.st} stars</td><td style="text-align:right;color:var(--mute)">${x.sc} pts</td></tr>`).join('')}</table></div>`; }
function weekKey() { const d = new Date(TODAY() + 'T12:00:00'); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y = d.getFullYear(), w1 = new Date(y, 0, 4); return y + '-W' + String(1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); }
function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied'), () => { prompt('Copy this code:', t); }); }
