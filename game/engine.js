/* Kickwise game engine: one deterministic simulation that every mode plugs into.
   A ruleset (plain data) decides everything mode-specific: attempts, touches, clock,
   goal size, keeper and defender behaviour, units allowed, abilities granted or banned,
   wind, scoring and stars. Modes and events never change this file.
   Determinism: fixed time step, a seeded PRNG, integer inputs and only + - * / sqrt
   in the physics, so replaying the same inputs gives the same result on any device. */
(function (root) {
'use strict';
const VERSION = 1;

/* ---------- helpers ---------- */
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) { // deep merge; arrays and scalars in b replace a
  const o = Array.isArray(a) ? a.slice() : Object.assign({}, a);
  for (const k in b) o[k] = isObj(b[k]) && isObj(a && a[k]) ? merge(a[k], b[k]) : b[k];
  return o;
}
function resolve(...layers) { return layers.filter(Boolean).reduce((a, l) => merge(a, l.rules || l), {}); }
function canon(v) { // stable JSON for hashing
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (isObj(v)) return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function hash(v) { const s = typeof v === 'string' ? v : canon(v); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const int = (v, lo, hi) => clamp(Math.round(+v || 0), lo, hi);

/* ---------- defence validation ---------- */
function validateDefence(rs, d) {
  const err = [];
  if (!d || !Array.isArray(d.pieces)) return { ok: false, cost: 0, err: ['No defence'] };
  if (!rs.keeper[d.keeper || 'line']) err.push('Unknown keeper style');
  let cost = rs.keeperCost[d.keeper || 'line'] || 0;
  if (d.pieces.length > rs.maxPieces) err.push('Too many pieces (max ' + rs.maxPieces + ')');
  d.pieces.forEach((p, i) => {
    const t = rs.def[p.t];
    if (!t) { err.push('Unknown piece ' + p.t); return; }
    cost += t.cost;
    if (p.x < 2 || p.x > rs.pitch.w - 2 || p.y < rs.zone.y0 || p.y > rs.zone.y1) err.push('Piece ' + (i + 1) + ' is outside the defending zone');
    rs.spawn.forEach(s => { const dx = p.x - s[0], dy = p.y - s[1]; if (dx * dx + dy * dy < 16) err.push('Piece ' + (i + 1) + ' is too close to an attacker'); });
  });
  if (cost > rs.budget) err.push('Over budget: ' + cost + '/' + rs.budget);
  return { ok: !err.length, cost, err };
}

/* ---------- squad ---------- */
function unitFor(rs, id) {
  const u = rs.unitTypes[id] || rs.unitTypes.rookie;
  const ab = new Set(u.ab || []);
  (rs.abilities.grant || []).forEach(a => ab.add(a));
  (rs.abilities.ban || []).forEach(a => ab.delete(a));
  return { id: rs.unitTypes[id] ? id : 'rookie', name: u.name, power: u.power, ab };
}
function legalSquad(rs, squad) {
  const n = rs.squadSize, out = [];
  for (let i = 0; i < n; i++) {
    let id = (squad || [])[i];
    if (!rs.unitTypes[id] || (rs.units.ban || []).includes(id) || (rs.units.allow && !rs.units.allow.includes(id))) id = 'rookie';
    out.push(id);
  }
  return out;
}

/* ---------- the simulation ---------- */
class Attack {
  constructor(rs, defence, squad, seed) {
    this.rs = rs; this.seed = seed >>> 0; this.rand = rng(this.seed);
    this.defence = { keeper: defence.keeper || 'line', pieces: (defence.pieces || []).map(p => ({ t: p.t, x: +p.x, y: +p.y })) };
    this.squad = legalSquad(rs, squad);
    this.units = this.squad.map(id => unitFor(rs, id));
    this.inputs = []; this.attempts = []; this.attempt = 0; this.clock = 0; this.done = false;
    this.windX = rs.wind ? (this.rand() * 2 - 1) * rs.wind : 0;
    this.reset();
  }
  reset() {
    const rs = this.rs;
    this.att = this.units.map((u, i) => ({ x: rs.spawn[i][0], y: rs.spawn[i][1] }));
    this.carrier = 0; this.touches = 0; this.passes = 0; this.flags = { curve: false, chip: false };
    this.ball = { x: this.att[0].x, y: this.att[0].y, vx: 0, vy: 0, air: 0, airT: 0, spin: 0, t: 0 };
    this.bodies = [];
    this.defence.pieces.forEach(p => {
      const d = rs.def[p.t];
      if (p.t === 'wall') { for (let k = 0; k < d.n; k++) this.bodies.push({ t: 'wall', x: p.x + (k - (d.n - 1) / 2) * d.gap, y: p.y, ox: 0, oy: 0, r: d.r }); }
      else this.bodies.push({ t: p.t, x: p.x, y: p.y, ox: p.x, oy: p.y, r: d.r });
    });
    const k = rs.keeper[this.defence.keeper];
    this.keeper = { x: rs.pitch.w / 2, y: 0.6, k };
  }
  get state() {
    return { ball: this.ball, att: this.att, carrier: this.carrier, bodies: this.bodies, keeper: this.keeper,
      attempt: this.attempt, touches: this.touches, clock: this.clock, done: this.done, unit: this.units[this.carrier] };
  }
  /* input: {dx,dy} direction (ints, any length), p power 1..100, s spin -100..100, c chip 0|1 */
  kick(inp) {
    if (this.done) return { outcome: 'done', frames: [] };
    const rs = this.rs, u = this.units[this.carrier];
    let dx = int(inp.dx, -1000, 1000), dy = int(inp.dy, -1000, 1000);
    if (!dx && !dy) dy = -1;
    const p = int(inp.p, 1, 100), s = u.ab.has('curve') ? int(inp.s, -100, 100) : 0, c = u.ab.has('chip') && inp.c ? 1 : 0;
    this.inputs.push([dx, dy, p, s, c]);
    const len = Math.sqrt(dx * dx + dy * dy), sp = rs.ball.vmax * u.power * rs.power * p / 100;
    const b = this.ball;
    b.vx = dx / len * sp; b.vy = dy / len * sp; b.spin = s / 100; b.t = 0;
    b.air = b.airT = c ? rs.ball.chipT[0] + (rs.ball.chipT[1] - rs.ball.chipT[0]) * p / 100 : 0;
    if (s) this.flags.curve = true;
    if (c) this.flags.chip = true;
    this.touches++; this.clock += rs.touchTime;
    { const kp = this.keeper, cx = rs.pitch.w / 2, half = rs.goal.w / 2 - 0.3; kp.x = clamp(cx + (b.x - cx) * 0.25, cx - half, cx + half); kp.y = 0.6; }
    const frames = []; let out = null, steps = 0;
    while (!out && steps < 1200) { out = this.step(); steps++; if (steps % 2 === 0 || out) frames.push(this.frame()); }
    if (!out) out = 'lost';
    let ev = out;
    if (out === 'pass') { if (this.touches >= rs.touches) ev = 'lost'; else return { outcome: 'pass', to: this.carrier, frames }; }
    this.endAttempt(ev);
    return { outcome: ev, frames, attemptDone: true };
  }
  frame() {
    const b = this.ball;
    let h = 0;
    if (b.air > 0) { const f = 1 - b.air / b.airT; h = b.airT * 2.2 * f * (1 - f) * 4; }
    return [b.x, b.y, h, this.keeper.x, this.keeper.y, this.bodies.filter(o => o.t === 'press').map(o => [o.x, o.y])];
  }
  step() {
    const rs = this.rs, dt = rs.dt, b = this.ball, B = rs.ball, P = rs.pitch;
    const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    let ax = this.windX, ay = 0;
    if (b.spin && sp > 0.5 && b.t < B.curveT) { ax += -b.vy / sp * b.spin * B.curveA; ay += b.vx / sp * b.spin * B.curveA; }
    if (sp > 0) {
      const dec = B.drag * sp + (b.air > 0 ? 0 : B.roll);
      ax -= b.vx / sp * dec; ay -= b.vy / sp * dec;
    }
    b.vx += ax * dt; b.vy += ay * dt;
    if ((b.vx * b.vx + b.vy * b.vy) > sp * sp && sp < 0.3) { b.vx = 0; b.vy = 0; } // friction never reverses
    b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
    if (b.air > 0) b.air = Math.max(0, b.air - dt);
    this.clock += dt;
    // keeper
    const kp = this.keeper, K = kp.k, half = rs.goal.w / 2 - 0.3, cx = P.w / 2;
    let tx = clamp(b.x, cx - half, cx + half), ty = 0.6;
    if (K.out) { const dist = Math.sqrt((b.x - cx) * (b.x - cx) + b.y * b.y); ty = 0.6 + clamp((24 - dist) / 24, 0, 1) * K.out; }
    const kx = tx - kp.x, ky = ty - kp.y, kd = Math.sqrt(kx * kx + ky * ky), km = b.t < K.react ? 0 : K.speed * dt;
    if (km === 0) {} else if (kd > km) { kp.x += kx / kd * km; kp.y += ky / kd * km; } else { kp.x = tx; kp.y = ty; }
    // pressing defenders
    const D = rs.def.press;
    this.bodies.forEach(o => {
      if (o.t !== 'press') return;
      const ex = b.x - o.x, ey = b.y - o.y, e = Math.sqrt(ex * ex + ey * ey);
      if (e < D.aggro && e > 0.01) {
        const nx = o.x + ex / e * D.speed * dt, ny = o.y + ey / e * D.speed * dt, lx = nx - o.ox, ly = ny - o.oy;
        if (lx * lx + ly * ly <= D.leash * D.leash) { o.x = nx; o.y = ny; }
      }
    });
    // collisions
    const r = B.r;
    if (b.air <= 0) for (const o of this.bodies) { const ex = b.x - o.x, ey = b.y - o.y, rr = o.r + r; if (ex * ex + ey * ey < rr * rr) return 'blocked'; }
    { const ex = b.x - kp.x, ey = b.y - kp.y; if ((b.air <= 0 || K.claim) && ex * ex + ey * ey < K.reach * K.reach) return 'saved'; }
    if (b.y <= 0) return Math.abs(b.x - cx) < rs.goal.w / 2 && b.air <= rs.goal.airMax ? 'goal' : 'out';
    if (b.x < 0 || b.x > P.w || b.y > P.h) return 'out';
    if (this.clock > rs.clock) return 'timeout';
    // receiving: a slow ball through a teammate, or a ball stopping near one
    const nsp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (b.air <= 0) {
      let best = -1, bd = 1e9;
      this.att.forEach((a, i) => {
        if (i === this.carrier) return;
        const ex = b.x - a.x, ey = b.y - a.y, e2 = ex * ex + ey * ey;
        const lim = nsp < 0.25 ? rs.receive.stop : nsp < rs.receive.throughV ? rs.receive.through : 0;
        if (e2 < lim * lim && e2 < bd) { bd = e2; best = i; }
      });
      if (best >= 0) { this.carrier = best; this.passes++; b.x = this.att[best].x; b.y = this.att[best].y; b.vx = b.vy = 0; b.spin = 0; return 'pass'; }
      if (nsp < 0.25) return 'lost';
    }
    return null;
  }
  endAttempt(outcome) {
    const S = this.rs.score;
    const goal = outcome === 'goal';
    const pts = goal ? S.goal + S.touch * (this.rs.touches - this.touches) + (this.flags.curve ? S.curve : 0) + (this.flags.chip ? S.chip : 0) + S.pass * this.passes : 0;
    this.attempts.push({ outcome, touches: this.touches, passes: this.passes, curve: this.flags.curve, chip: this.flags.chip, pts });
    this.attempt++;
    if (this.attempt >= this.rs.attempts || this.clock > this.rs.clock) this.done = true; else this.reset();
  }
  result() {
    const a = this.attempts, goals = a.filter(x => x.outcome === 'goal');
    const score = goals.reduce((s, x) => s + x.pts, 0);
    const stars = this.rs.stars.filter(rule => {
      const g = goals.filter(x => (rule.maxTouches == null || x.touches <= rule.maxTouches) && (!rule.curve || x.curve) && (!rule.chip || x.chip) && (rule.minPasses == null || x.passes >= rule.minPasses));
      return g.length >= (rule.goals || 1);
    }).length;
    return { stars, score, goals: goals.length, attempts: a, inputs: this.inputs.slice(), seed: this.seed, squad: this.squad.slice() };
  }
}

/* Replay: re-run the inputs and check the claimed result. Used for campaign completion,
   async PvP result codes, war and raid scores. */
function simulate(rs, defence, squad, seed, inputs) {
  const at = new Attack(rs, defence, squad, seed);
  for (const i of inputs || []) { if (at.done) break; at.kick({ dx: i[0], dy: i[1], p: i[2], s: i[3], c: i[4] }); }
  // an attack ends when the player stops kicking: unfinished attempts count as lost
  while (!at.done) at.endAttempt('lost');
  return at.result();
}
function verify(rs, defence, claim) {
  const r = simulate(rs, defence, claim.squad, claim.seed, claim.inputs);
  return { ok: r.stars === claim.stars && r.score === claim.score, result: r };
}

const Engine = { VERSION, resolve, merge, hash, canon, rng, Attack, simulate, verify, validateDefence, legalSquad };
if (typeof module !== 'undefined' && module.exports) module.exports = Engine; else root.KWEngine = Engine;
})(typeof self !== 'undefined' ? self : this);
