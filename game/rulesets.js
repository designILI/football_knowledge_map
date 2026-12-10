/* Kickwise game rulesets: the plug-in configs for the engine.
   BASE holds every default. Each MODE, EVENT and campaign LEVEL is a small layer of
   overrides, merged with KWEngine.resolve(BASE, mode, event, level). New modes and
   events are added here as data; the engine never changes. */
(function (root) {
'use strict';
const BASE = {
  id: 'base', v: 1,
  pitch: { w: 68, h: 52 },           // half pitch in metres; the goal line is y = 0
  goal: { w: 7.32, airMax: 0.18 },    // a chip still climbing near the end of its arc goes over the bar
  dt: 1 / 60,
  attempts: 3, touches: 4, clock: 120, touchTime: 2,
  power: 1, wind: 0,
  ball: { vmax: 27, drag: 0.32, roll: 2.2, r: 0.11, curveA: 4.5, curveT: 1.2, chipT: [0.5, 1.3] },
  keeper: {
    line:    { name: 'Line keeper', speed: 2.0, reach: 1.0, out: 0, claim: false, react: 0.25 },
    sweeper: { name: 'Sweeper keeper', speed: 2.4, reach: 1.0, out: 4, claim: true, react: 0.3 }
  },
  keeperCost: { line: 0, sweeper: 2 },
  def: {
    block: { name: 'Blocker', r: 0.8, cost: 2 },
    press: { name: 'Presser', r: 0.6, cost: 3, speed: 3, aggro: 9, leash: 6 },
    wall:  { name: 'Wall (3)', r: 0.42, n: 3, gap: 0.86, cost: 4 }
  },
  budget: 10, maxPieces: 5, zone: { y0: 4, y1: 20 },
  spawn: [[34, 27], [17, 19], [51, 19]], squadSize: 3,
  unitTypes: {
    rookie:    { name: 'Rookie', power: 0.8, ab: [] },
    striker:   { name: 'Striker', power: 1, ab: [] },
    winger:    { name: 'Winger', power: 0.9, ab: ['curve'] },
    playmaker: { name: 'Playmaker', power: 0.85, ab: ['chip'] }
  },
  units: { allow: null, ban: [] },
  abilities: { grant: [], ban: [] },
  receive: { stop: 2.2, through: 1.1, throughV: 8 },
  stars: [{ goals: 1 }, { goals: 2 }, { goals: 3 }],
  score: { goal: 1000, touch: 150, curve: 200, chip: 200, pass: 100 }
};

/* Units unlock from Kickwise stickers: real practice powers the game. */
const UNLOCKS = {
  striker:   { any: [], how: 'Always in your squad' },
  winger:    { any: ['dr_1v1', 'dr_feint', 'dr_pace', 'sh_curl'], how: 'Win a dribbling sticker: Beating a defender 1v1, Body feint or Change of pace' },
  playmaker: { any: ['ps_wall', 'ps_lofted', 'ps_chip', 'ps_weight'], how: 'Win a passing sticker: Wall pass, Pass weight or Lofted pass' }
};

/* The hub: each spoke is a ruleset layer plus a short description for the menu. */
const MODES = {
  campaign: { name: 'Academy', icon: 'academy', blurb: 'Solo levels that teach every trick. Play any time.', rules: {} },
  league:   { name: 'League', icon: 'trophy', blurb: 'Beat rival and friends\' defences. Win trophies.', rules: { attempts: 3, touches: 4 } },
  duel:     { name: 'Duel', icon: 'bolt', blurb: 'Two players, same defence, same conditions. Most stars wins.', rules: { attempts: 1, touches: 3, clock: 40, stars: [{ goals: 1 }, { goals: 1, maxTouches: 2 }, { goals: 1, minPasses: 1, maxTouches: 2 }] } },
  war:      { name: 'Team Match', icon: 'shield', blurb: 'Your team against another team. Pool your stars.', rules: { attempts: 2, touches: 4, stars: [{ goals: 1 }, { goals: 2 }, { goals: 2, maxTouches: 2 }] } },
  raid:     { name: 'Team Quest', icon: 'castle', blurb: 'Everyone attacks one big castle together. Every goal counts.', rules: { attempts: 3, touches: 5, budget: 16, maxPieces: 7 } },
  tour:     { name: 'World Tour', icon: 'plane', blurb: 'Travel to football countries. Win local matches, collect stamps and kits.', rules: { attempts: 3, touches: 4 } },
  practice: { name: 'Try my defence', icon: 'wall', blurb: 'Try to beat your own defence.', rules: {} }
};

/* Limited-time events: pure rule modifiers with a date window (inclusive, local dates). */
const EVENTS = [
  { id: 'curve-cup', name: 'Curve Cup', icon: 'curve', from: '2026-12-08', to: '2026-12-21', blurb: 'Everyone can bend it, and curved goals score triple bonus.', rules: { abilities: { grant: ['curve'] }, score: { curve: 600 } } },
  { id: 'mini-goals', name: 'Mini Goals', icon: 'shoot', from: '2026-12-22', to: '2027-01-04', blurb: 'Goals are 5 m wide and the clock is 45 seconds.', rules: { goal: { w: 5 }, clock: 45 } },
  { id: 'windy-day', name: 'Windy Day', icon: 'wind', from: '2027-01-05', to: '2027-01-18', blurb: 'A crosswind pushes the ball. Different every attack.', rules: { wind: 2.5 } },
  { id: 'no-chips', name: 'Feet on the floor', icon: 'move', from: '2027-01-19', to: '2027-02-01', blurb: 'No chips allowed, and passes are worth 400.', rules: { abilities: { ban: ['chip'] }, score: { pass: 400 } } },
  { id: 'strikers-only', name: 'Strikers only', icon: 'pass', from: '2027-02-02', to: '2027-02-15', blurb: 'Wingers and playmakers rest. Three strikers, more power.', rules: { units: { ban: ['winger', 'playmaker'] }, unitTypes: { rookie: { name: 'Striker', power: 1, ab: [] } }, power: 1.1 } }
];
/* An always-on rotation so there is an event every fortnight after the dated list ends. */
function activeEvents(today) {
  const on = EVENTS.filter(e => e.from <= today && today <= e.to);
  if (on.length) return on;
  const d = new Date(today + 'T12:00:00'), k = Math.floor(d.getTime() / 864e5 / 14);
  const e = EVENTS[k % EVENTS.length];
  return [Object.assign({}, e, { from: null, to: null })];
}

/* Campaign: tutorials first, then harder defences. Levels can loan units or grant abilities. */
const P = (t, x, y) => ({ t, x, y });
const LEVELS = [
  { id: 'c1', name: 'First touch', tip: 'Drag back from the ball like a slingshot, then let go. Aim for the goal at the top.', defence: { keeper: 'line', pieces: [] }, rules: { keeper: { line: { speed: 0.8, reach: 0.8 } }, stars: [{ goals: 1 }, { goals: 2 }, { goals: 3 }] } },
  { id: 'c2', name: 'Beat the keeper', tip: 'The keeper follows the ball. Aim for a corner, not the middle.', defence: { keeper: 'line', pieces: [] }, rules: {} },
  { id: 'c3', name: 'Pass and score', tip: 'A soft pass that stops near a teammate gives them the ball. Then shoot from a new angle.', defence: { keeper: 'line', pieces: [P('block', 34, 14)] }, rules: { stars: [{ goals: 1 }, { goals: 1, minPasses: 1 }, { goals: 2, minPasses: 1 }] } },
  { id: 'c4', name: 'Bend it', tip: 'Your Winger can curve the ball. Pick a curve direction below, then shoot around the wall.', defence: { keeper: 'line', pieces: [P('wall', 34, 14)] }, rules: { keeper: { line: { speed: 1.5 } }, abilities: { grant: ['curve'] }, stars: [{ goals: 1 }, { goals: 1, curve: true }, { goals: 2, curve: true }] }, loan: ['winger', 'winger', 'striker'] },
  { id: 'c5', name: 'Over the top', tip: 'Tap Chip to lift the ball over defenders. Too hard and it flies over the bar.', defence: { keeper: 'line', pieces: [P('block', 31, 12), P('block', 37, 12), P('block', 34, 18)] }, rules: { abilities: { grant: ['chip'] }, stars: [{ goals: 1 }, { goals: 1, chip: true }, { goals: 2 }] }, loan: ['playmaker', 'striker', 'striker'] },
  { id: 'c6', name: 'Pressure', tip: 'Pressers run at the ball. Move it quickly: pass before they arrive.', defence: { keeper: 'line', pieces: [P('press', 34, 19), P('press', 24, 12)] }, rules: {} },
  { id: 'c7', name: 'The sweeper', tip: 'This keeper rushes out and can claim chips. Low and hard to the corners works.', defence: { keeper: 'sweeper', pieces: [P('block', 34, 12)] }, rules: {} },
  { id: 'c8', name: 'Fortress', tip: 'Everything at once. Combine passing, curve and chips.', defence: { keeper: 'sweeper', pieces: [P('wall', 34, 10), P('press', 24, 14), P('block', 45, 13)] }, rules: { budget: 12, abilities: { grant: ['curve', 'chip'] } } }
];

/* Bots for the Rival league when no friend codes are loaded: seeded, harder with trophies. */
const BOT_NAMES = ['Riverside Rovers', 'Northgate United', 'Harbour City', 'Oakfield Athletic', 'Meadow Park', 'Stonebridge FC', 'Valley Rangers', 'Lakeside Town'];
function botDefence(seed, level, rng) {
  const r = rng(seed), budget = Math.min(10, 2 + level * 2), pieces = [];
  let cost = 0;
  const keeper = level >= 3 && r() < 0.5 ? 'sweeper' : 'line';
  if (keeper === 'sweeper') cost += 2;
  const kinds = level < 2 ? ['block'] : level < 3 ? ['block', 'press'] : ['block', 'press', 'wall'];
  for (let i = 0; i < 8 && pieces.length < 5; i++) {
    const t = kinds[Math.floor(r() * kinds.length)], c = BASE.def[t].cost;
    if (cost + c > budget) continue;
    const x = Math.round(10 + r() * 48), y = Math.round(5 + r() * 14);
    if (BASE.spawn.some(s => (s[0] - x) ** 2 + (s[1] - y) ** 2 < 16)) continue;
    pieces.push({ t, x, y }); cost += c;
  }
  return { keeper, pieces };
}

/* World Tour: places to travel to. Each place is a ruleset layer plus a pitch look, three
   local matches (bot defence levels) and the real skills its football style is known for.
   Tickets need stickers (real practice) and coins. Win all three matches for a passport stamp. */
const PLACES = [
  { id: 'park', name: 'Local park', country: 'Home', flag: ['#1f9d55', '#ffc93c'], seed: 11, need: 0, ticket: 0,
    blurb: 'Jumpers for goalposts. Every great player started somewhere like this.', look: { g1: '#2f8f3e', g2: '#2a8438', line: '#ffffffaa', surface: 'Park grass' },
    focus: ['Ball mastery'], kit: null, rules: {}, matches: [{ n: 'The kids next door', lv: 0 }, { n: 'Park regulars', lv: 1 }, { n: 'Sunday league dads', lv: 1 }] },
  { id: 'town', name: 'Town club', country: 'Home', flag: ['#3d8bff', '#fff'], seed: 23, need: 10, ticket: 60,
    blurb: 'Your first proper club pitch, with nets, corner flags and a few parents cheering.', look: { g1: '#1f7a3c', g2: '#1b6e35', line: '#ffffffcc', surface: 'Club grass' },
    focus: ['Passing', 'Receiving'], kit: null, rules: {}, matches: [{ n: 'Riverside Rovers U12', lv: 1 }, { n: 'Northgate United', lv: 2 }, { n: 'Meadow Park', lv: 2 }] },
  { id: 'city', name: 'City stadium', country: 'Home', flag: ['#221d42', '#ffc93c'], seed: 37, need: 25, ticket: 120,
    blurb: 'Floodlights and a real crowd. The keepers here react quicker.', look: { g1: '#18663a', g2: '#145a33', line: '#ffffff', surface: 'Stadium turf under lights' },
    focus: ['Shooting'], kit: null, rules: { keeper: { line: { react: 0.2 }, sweeper: { react: 0.25 } } }, matches: [{ n: 'City Academy', lv: 2 }, { n: 'Harbour City', lv: 3 }, { n: 'Stonebridge FC', lv: 3 }] },
  { id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', flag: ['#ffd400', '#1f9d55'], seed: 41, need: 40, ticket: 200,
    blurb: 'Beach football on the sand, where Brazil learns tricks, flair and close control. The ball rolls slower on sand.', look: { g1: '#ecd29a', g2: '#e3c788', line: '#ffffffdd', surface: 'Beach sand' },
    focus: ['Dribbling', 'Ball mastery'], kit: 'k_rio', rules: { ball: { roll: 3.2 } }, matches: [{ n: 'Copacabana Sand', lv: 2 }, { n: 'Ipanema Waves', lv: 3 }, { n: 'Sugarloaf Stars', lv: 4 }] },
  { id: 'ams', name: 'Amsterdam', country: 'Netherlands', flag: ['#ff6b35', '#fff'], seed: 53, need: 55, ticket: 250,
    blurb: 'Home of total football: everyone passes, everyone moves. Passes are worth extra here.', look: { g1: '#22844a', g2: '#1d7741', line: '#ffffffcc', surface: 'Canal-side grass' },
    focus: ['Passing', 'Movement'], kit: 'k_ams', rules: { score: { pass: 400 } }, matches: [{ n: 'Canal Kickers', lv: 3 }, { n: 'Windmill FC', lv: 3 }, { n: 'Tulip Total', lv: 4 }] },
  { id: 'bcn', name: 'Barcelona', country: 'Spain', flag: ['#d42a2a', '#ffc93c'], seed: 67, need: 70, ticket: 300,
    blurb: 'Rondos and quick passing in tight spaces. You get more touches but less time.', look: { g1: '#2b8a47', g2: '#257d40', line: '#ffffffcc', surface: 'Training pitch' },
    focus: ['Receiving', 'Passing'], kit: 'k_bcn', rules: { touches: 6, clock: 75 }, matches: [{ n: 'Rondo Masters', lv: 3 }, { n: 'Mediterranean FC', lv: 4 }, { n: 'Ramblas United', lv: 4 }] },
  { id: 'mun', name: 'Munich', country: 'Germany', flag: ['#221d42', '#fff'], seed: 79, need: 85, ticket: 350,
    blurb: 'Fit, organised and pressing hard. Their pressers sprint faster, so move the ball quickly.', look: { g1: '#1d7a3a', g2: '#186d33', line: '#ffffffdd', surface: 'Cold, firm grass' },
    focus: ['Defending', 'Movement'], kit: 'k_mun', rules: { def: { press: { speed: 3.6 } } }, matches: [{ n: 'Alpine Athletic', lv: 3 }, { n: 'Bavaria Press', lv: 4 }, { n: 'Isar Eleven', lv: 5 }] },
  { id: 'tok', name: 'Tokyo', country: 'Japan', flag: ['#fff', '#d42a2a'], seed: 83, need: 100, ticket: 400,
    blurb: 'Precise technique and respect for everyone on the pitch. The goals are a little smaller.', look: { g1: '#2a8c55', g2: '#24804d', line: '#ffffff', surface: 'Rooftop pitch' },
    focus: ['Ball mastery', 'Social'], kit: 'k_tok', rules: { goal: { w: 6.8 } }, matches: [{ n: 'Shibuya Samurai', lv: 3 }, { n: 'Cherry Blossom FC', lv: 4 }, { n: 'Rising Sun', lv: 5 }] },
  { id: 'bue', name: 'Buenos Aires', country: 'Argentina', flag: ['#7cc4f2', '#fff'], seed: 97, need: 120, ticket: 450,
    blurb: 'Street football in the potrero: concrete, fast and full of nerve. The ball zips along.', look: { g1: '#8d8f96', g2: '#83858c', line: '#ffffffaa', surface: 'Street concrete' },
    focus: ['Dribbling', 'Mental'], kit: 'k_bue', rules: { ball: { roll: 1.6 } }, matches: [{ n: 'Barrio Ballers', lv: 4 }, { n: 'Tango Street', lv: 4 }, { n: 'La Boca Cage', lv: 5 }] },
  { id: 'lon', name: 'London', country: 'England', flag: ['#fff', '#3d8bff'], seed: 101, need: 140, ticket: 500,
    blurb: 'Wind, rain and big crowds. A crosswind pushes the ball, so aim with care.', look: { g1: '#1c6f39', g2: '#176231', line: '#ffffffcc', surface: 'Rainy grass' },
    focus: ['Heading', 'Set pieces'], kit: 'k_lon', rules: { wind: 1.2 }, matches: [{ n: 'Thames Tigers', lv: 4 }, { n: 'Fog Town FC', lv: 5 }, { n: 'Big Smoke United', lv: 5 }] }
];
const tourDefence = (pl, i, rng) => botDefence(pl.seed * 10 + i, pl.matches[i].lv, rng);

/* Co-op raid: a weekly capital with three districts, each needing a number of team goals. */
function raidFor(weekKey, rng) {
  const s = parseInt(weekKey.replace(/\D/g, ''), 10) || 1;
  return [
    { id: 'd1', name: 'Gatehouse', hp: 6, defence: botDefence(s * 7 + 1, 2, rng) },
    { id: 'd2', name: 'Market Square', hp: 9, defence: botDefence(s * 7 + 2, 4, rng) },
    { id: 'd3', name: 'The Castle', hp: 12, defence: Object.assign(botDefence(s * 7 + 3, 5, rng), { keeper: 'sweeper' }) }
  ];
}

const LEAGUES = [[0, 'Bronze league', '#c47a3a'], [100, 'Silver league', '#9aabb6'], [300, 'Gold league', '#f0bd22'], [600, 'Champions league', '#b23fd6']];

const Rules = { BASE, UNLOCKS, MODES, EVENTS, activeEvents, LEVELS, BOT_NAMES, botDefence, raidFor, LEAGUES, PLACES, tourDefence };
if (typeof module !== 'undefined' && module.exports) module.exports = Rules; else root.KWRules = Rules;
})(typeof self !== 'undefined' ? self : this);
