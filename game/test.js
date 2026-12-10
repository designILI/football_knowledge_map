// node game/test.js : engine determinism, replay verification, rulesets and campaign solvability
const E = require('./engine.js'), R = require('./rulesets.js');
let fail = 0; const dir = (x, y) => { const m = Math.max(Math.abs(x), Math.abs(y)) || 1; return { dx: Math.round(x / m * 1000), dy: Math.round(y / m * 1000) }; };
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const rsFor = (...l) => E.resolve(R.BASE, ...l);

// 1. every campaign level validates and can be beaten (search over simple attacks)
function search(rs, def, squad, maxTouch) {
  const cx = rs.pitch.w / 2, P = [60, 70, 80, 90, 100], S = [0, -30, 30, -60, 60, -100, 100];
  const shots = [];
  for (let gx = cx - 7; gx <= cx + 7; gx += 0.25) for (const p of P) for (const s of S) for (const c of [0, 1]) shots.push({ gx, p, s, c });
  const one = (at, sh) => { const b = at.state.ball; return Object.assign(dir(sh.gx - b.x, -b.y), { p: sh.p, s: sh.s, c: sh.c }); };
  for (const sh of shots) { const at = new E.Attack(rs, def, squad, 7); const r = at.kick(one(at, sh)); if (r.outcome === 'goal') return { inputs: at.inputs, how: 'direct' }; }
  if (maxTouch < 2) return null;
  for (const to of [1, 2]) for (const pp of [20, 25, 30, 35, 40]) for (const off of [-1.5, 0, 1.5]) for (const sh of shots.filter((_, i) => i % 3 === 0)) {
    const at = new E.Attack(rs, def, squad, 7), a = at.state.att[0], t = at.state.att[to];
    const r1 = at.kick(Object.assign(dir(t.x - a.x, t.y + off - a.y), { p: pp, s: 0, c: 0 }));
    if (r1.outcome !== 'pass') continue;
    if (at.kick(one(at, sh)).outcome === 'goal') return { inputs: at.inputs, how: 'pass+shot' };
  }
  return null;
}
for (const L of R.LEVELS) {
  const rs = rsFor(R.MODES.campaign, L), sq = L.loan || ['striker', 'winger', 'playmaker'];
  const v = E.validateDefence(rs, L.defence); ok(v.ok, L.id + ' defence ' + v.err);
  const f = search(rs, L.defence, sq, rs.touches);
  ok(f, L.id + ' has a scoring attack');
  console.log(L.id, L.name.padEnd(16), f ? f.how + ' ' + JSON.stringify(f.inputs) : 'NO GOAL FOUND');
}
// 2. determinism + replay verification
{
  const L = R.LEVELS[5], rs = rsFor(R.MODES.campaign, L), sq = ['striker', 'winger', 'playmaker'];
  const ins = [[300, -1000, 80, 0, 0], [-1000, -400, 30, 0, 0], [500, -1000, 90, 40, 0], [0, -1000, 100, 0, 0]];
  const a = E.simulate(rs, L.defence, sq, 42, ins), b = E.simulate(rs, L.defence, sq, 42, ins);
  ok(E.canon(a) === E.canon(b), 'deterministic');
  ok(E.verify(rs, L.defence, a).ok, 'verify accepts true claim');
  ok(!E.verify(rs, L.defence, Object.assign({}, a, { stars: a.stars + 1 })).ok, 'verify rejects inflated stars');
  ok(!E.verify(rs, L.defence, Object.assign({}, a, { score: a.score + 500 })).ok, 'verify rejects inflated score');
}
// 3. events change rules without engine changes
{
  const base = rsFor(R.MODES.league);
  R.EVENTS.forEach(e => { const rs = rsFor(R.MODES.league, e); ok(E.hash(rs) !== E.hash(base), e.id + ' changes rules'); });
  const strk = rsFor(R.MODES.league, R.EVENTS.find(e => e.id === 'strikers-only'));
  ok(E.legalSquad(strk, ['winger', 'playmaker', 'striker']).join() === 'rookie,rookie,striker', 'event bans units');
  const nochip = rsFor(R.MODES.league, R.EVENTS.find(e => e.id === 'no-chips'));
  const at = new E.Attack(nochip, { keeper: 'line', pieces: [] }, ['playmaker'], 1); at.kick({ dx: 0, dy: -1000, p: 50, c: 1 });
  ok(at.inputs[0][4] === 0, 'event bans chip ability');
  ok(R.activeEvents('2026-12-10')[0].id === 'curve-cup', 'dated event active');
  ok(R.activeEvents('2027-06-01').length === 1, 'rotation fallback');
}
// 4. defence validation and bots
{
  const rs = rsFor(R.MODES.league);
  ok(!E.validateDefence(rs, { keeper: 'sweeper', pieces: [{ t: 'wall', x: 34, y: 10 }, { t: 'wall', x: 20, y: 10 }, { t: 'wall', x: 48, y: 10 }] }).ok, 'over budget rejected');
  ok(!E.validateDefence(rs, { keeper: 'line', pieces: [{ t: 'block', x: 34, y: 30 }] }).ok, 'zone rejected');
  for (let lv = 0; lv < 6; lv++) for (let s = 0; s < 20; s++) ok(E.validateDefence(rs, R.botDefence(s, lv, E.rng)).ok, 'bot ' + lv + '/' + s);
  R.raidFor('2026-W50', E.rng).forEach(d => ok(E.validateDefence(rsFor(R.MODES.raid), d.defence).ok, 'raid ' + d.id));
}
// 5. World Tour: every place changes nothing it shouldn't, every match validates and can be won
for (const pl of R.PLACES) {
  const rs = E.resolve(R.BASE, R.MODES.tour, null, { id: pl.id, rules: pl.rules });
  pl.matches.forEach((m, i) => {
    const def = R.tourDefence(pl, i, E.rng), v = E.validateDefence(rs, def);
    ok(v.ok, pl.id + ' match ' + i + ' defence ' + v.err);
    const f = search(rs, def, ['striker', 'winger', 'playmaker'], rs.touches);
    ok(f, pl.id + ' match ' + i + ' has a scoring attack');
    if (!f) console.log('tour', pl.id, i, 'NO GOAL FOUND', JSON.stringify(def));
  });
}
console.log('tour: ' + R.PLACES.length + ' places checked');
console.log(fail ? fail + ' FAILED' : 'all tests passed');
process.exit(fail ? 1 : 0);
