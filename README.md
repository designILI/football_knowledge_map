# Football Skills Knowledge Map & Adaptive Trainer

A holistic map of what young football players learn, and when, from first kicks to senior football. It brings together the youth programmes of **the Netherlands, Belgium, England, Spain, Japan and the USA**.

- **208 skills** in five corners, based on The FA's 4 Corner Model with technical and tactical shown apart:
  - **Technique**
  - **Game sense**
  - **Body** (movement and healthy habits)
  - **Mind**
  - **Team** (social)
- **Six stages**:
  - **Play** (4–6, "me and the ball")
  - **Explore** (7–8, "me, the ball and an opponent")
  - **Master** (9–10, the golden age begins)
  - **Connect** (11–12, "me, team-mates and opponents")
  - **Team** (13–16)
  - **Perform** (17+)
- **375 prerequisite links** with no cycles, and **145 weighted "encompassing" links**: practising an advanced skill partly reviews the simpler skills inside it.
- **Every skill has a drill** (setup, how it runs, coaching points, easier and harder versions) and a YouTube search link for demo videos.
- **Every skill has an age band and a source.** A build check ensures no skill is introduced before the skills it builds on.

## Open it

| File | What it is |
|---|---|
| `index.html` | **Start here: the Kickwise app.** Players get a profile, a one-minute placement trial, a daily challenge with a drill, and a streak that allows two rest days a week. Stickers come in four tiers: bronze (I can do it), silver (a grown-up saw it), gold (a coach checked it) and shiny (done in a game). To win bronze, the player films a short clip of the skill; a parent or coach then watches that clip to award silver or gold. Clips stay on the device (IndexedDB) and are never uploaded; **Me → My clips** lists them for watching or deleting. Skills that can't be filmed (healthy habits, mental, social and laws) use a grown-up check instead. The app has five tabs: **Today**, **Skills** (the path), **Play** (the game), **Stickers** (the sticker book) and **Me** (player card, badges, kit and the grown-ups' tools). Several players can share one phone, and a player code backs up a sticker book. Built from `app_template.html` by `build_trainer.py`. |
| `football-journey.html` | **Kickwise Skill explorer.** The illustrated explorer, sharing stickers with the active Kickwise player. Pick a stage on a drawn pitch to see what each country's programme does at that age. The skills appear as stickers in the five corners: open one for its challenge, what it builds on and what it unlocks, then collect it. A player card shows the balance across the corners. |
| `football-skills-trainer.html` | The adaptive trainer: placement, today's session, skill map, progress and "How it works". It works offline, and progress is saved in your browser. |
| `football-skills-map-interactive.html` | The plain explorable map, with no player tracking. |
| `drill-book.md` | All 208 drills in one printable document, by stage and corner. |
| `study-order.md` | Every skill in one valid learning order. |
| `graph-*.mmd`, `graph*.dot`, `graph-grouped.graphml`, `kumu.json`, `*-obsidian-vault.zip` | The map for Mermaid, Graphviz, yEd, Kumu and Obsidian. |
| `nodes.csv`, `edges.csv`, `graph.json`, `graph.graphml` | Raw data. `nodes.csv` has `Age` and `Source` columns; `edges.csv` has `prerequisite` and weighted `encompasses` rows. |

## The Kickwise game (Play tab)

**Coins and the Locker.** Coins are worked out from progress: every sticker tier, training day, game star and tour stamp adds to them. In **Me → Locker** a player spends them on shirts, boots, extras (headbands, sweatbands, keeper gloves, captain's armband) and goal celebrations, and picks their own look. The drawn footballer wears it all, and the game uses the player's shirt colours and celebration. Rare items also need a level, a streak or a gold or shiny sticker.

A top-down football game where one engine runs every mode. Your **defence** (keeper, blockers, pressers, walls) is your base: other players attack it while you're offline. Your **squad** (Striker, Winger who can curve, Playmaker who can chip) unlocks from real skill stickers, so practice in the real world powers the game.

| Mode | How it works |
|---|---|
| Academy | 8 solo levels that teach shooting, passing, curve and chips. The best run is stored with its inputs and replayed to check it. |
| League | Asynchronous PvP: attack bot defences or a friend's **defence code** and win trophies. Losing never costs trophies. Send back a **result code**, which the defender's app replays to check before it counts. |
| Duel | Two players on one phone, same defence and same random seed, three rounds. Most stars wins. |
| Team Match | Prep phase: collect member defences into a **team pack** and swap packs with the rival captain. Battle phase: attack rival bases, up to 2 attacks each, and pool the stars. Result codes from both teams are checked by replay. |
| Team Quest | A weekly castle with three parts. Everyone's goals are pooled, with 3 attacks per player per week; teammates' quest codes are checked by replay. |
| Events | Fortnightly rule modifiers, such as Curve Cup, Mini Goals, Windy Day, Feet on the floor and Strikers only, applied to the league and an event challenge. |
| World Tour | Travel from the local park to Rio, Amsterdam, Barcelona, Munich, Tokyo, Buenos Aires and London. Each place has its own pitch (sand, street concrete, rain) and rule twist, three local matches, and a real skill from that country's football style. Tickets need stickers and coins; winning all three matches earns a passport stamp and a souvenir kit. |

**How it's built** (hub and spoke):
- `game/engine.js` is the core simulation. It's deterministic (fixed time step, seeded random numbers, integer inputs), so any attack can be replayed from its inputs. It knows nothing about modes.
- `game/rulesets.js` holds every mode, event and campaign level as a data layer merged onto `BASE` with `KWEngine.resolve(BASE, mode, event, level)`. To add a mode or event, add an entry here; the engine doesn't change.
- `game/play.js` is the Play tab: the hub, the canvas game, the defence builder and one screen per mode.
- `game/career.js` holds coins, the Locker items, the drawn footballer and the World Tour screens.
- `node game/test.js` checks that runs are deterministic, that replays reject inflated scores, that every event changes the rules, that defences are validated, and that every campaign level can be beaten.

Multiplayer uses share codes, with no accounts or server. Live duels are pass-and-play for now. Because the engine only needs the inputs, a server can sync duels, leagues and wars later without changing it.

## Youth soccer program

[`youth-program/`](youth-program/) is a plug-and-play club curriculum for ages 5 to 14. It covers the age-group pathway, game-day rules, the session blueprint, 8-week training blocks for each stage, a futsal module and a coach onboarding checklist. It draws on U.S. Soccer, England, Scotland, Norway, Australia, FIFA, Belgium, the Netherlands, Spain, France, Brazil, Argentina and Japan, and every skill it names links back to this map and its drill book.

## Install the app

Kickwise, the Skill explorer, the Coach planner and the Skill map make one installable web app. It works offline once opened, has its own icon and opens full screen. App shortcuts go straight to today's challenge, the Coach planner and the Skill map.

- **Address:** https://designili.github.io/football_knowledge_map/ once GitHub Pages is switched on (Settings > Pages > Deploy from a branch: `main`, `/ (root)`).
- **Android, Chrome or Edge:** tap **Install app** in the header, or use the browser menu's Install option.
- **iPhone or iPad:** open the address in Safari, tap **Share**, then **Add to Home Screen**.

Progress is saved on each device, so a phone and a laptop keep separate sticker books. The trainer's **Copy progress** and **Load pasted progress** buttons move a player between devices.

## How the trainer works

1. **Age and role.** Pick the player's age band. Skills more than one band ahead stay hidden. The band also sets:
   - the session length and the small-sided game (3v3 at U-6, 4v4 at U-8, 6v6 at U-10, …);
   - the priority order (e.g. U-6: fitness › technique › psychology › tactics).

   Goalkeeping starts at U-10.
2. **Placement.** Rate each area from "new to it" to "expert", then answer yes/no coach-check questions on the borderline skills. A yes credits everything underneath, and a no rules out everything that depends on it. A placement takes about 15 ratings and 20–30 questions. Placed skills are *conditionally* mastered: if one fails its first review, it falls back to the frontier and its foundations are checked.
3. **Knowledge frontier.** New skills come only from those whose prerequisites are all mastered. Two new skills in one session never share an area or a direct link, which avoids interference. A failed new skill is halted and retried later; if it fails twice, its prerequisites get remedial reviews.
4. **Spaced reviews with fractional implicit credit.**
   - Mastered skills return at growing intervals, scaled by the player's learning speed on that skill (0.5×–2×).
   - Passing an advanced drill sends discounted credit down its encompassing links, which can count as a review of the simpler skills.
   - Skills the player finds hard always get an explicit review.
   - Failing a skill brings forward the advanced skills that rely on it.
5. **Session planner.** New skills come first. Due reviews are then *compressed*: the planner picks drills whose implicit credit covers the most due reviews. Each card shows:
   - why it was chosen;
   - the drill;
   - an opposition level that rises as the skill matures (none → passive → semi-active → full);
   - the pass test.

   Every session ends with the band's small-sided game. It focuses on two moments of the game up to U-10, and all four from U-11.

## Sources

| Country | Source | What it gave the map |
|---|---|---|
| England | The FA: 4 Corner Model; England DNA Foundation Phase (5–11) and Youth Development Phase (12–16) | The five corners, and the phase boundaries for stages |
| Netherlands | KNVB, new youth game formats (2016 decision) | 2v2 for first steps; 4v4 at U7; 6v6 at U8–U10; 8v8 at U11–U12; two-footedness (via hobbit.football) |
| Belgium | RBFA, via FIFA Training Centre ("green bananas"; Michel Sablon) | Player-first approach; creativity; mistakes as part of learning; 1v1 and 2v2 for young children; playing up or down an age group. Belgian ages from slides are marked secondary |
| Spain | FC Barcelona, "The foundations of Barça football"; The FA on how Spain play | Rondos; positional play; every player knows every position |
| Japan | JFA U-6 and U-8/U-10 handbooks (Japanese) | Movement play; ball feeling; "me and the ball" progression; golden age 9–12; eating habits; speaking up when hurt |
| USA | US Youth Soccer Player Development Model (2014); U.S. Soccer game models; Edison United skills by age | When most skills are introduced (page cited); two moments of the game up to U-10 and four from U-11; ball-mastery moves (bells, push-pull, swipes, L-turns, chops, roulettes) and 15 minutes of home practice a day |

Math Academy's *How Our AI Works* is the model for the trainer's scheduling: the knowledge graph, encompassings, fractional implicit repetition, diagnostic placement, the frontier, compression, interference and remediation.

Some sources could not be used directly:
- RFEF and RBFA official curricula are not openly online, so Spanish age categories and some Belgian ages come from secondary articles and slides, and are marked that way.
- Barça Innovation Hub blocked automated access.

## Edit and rebuild

All content lives in **`skills.py`**:
- `SKILLS`: one line per skill;
- `ENCOMPASS`: weighted component links;
- `AGES`: band and source for each skill;
- `CORNER`: which corner each area belongs to;
- `drills.json`: the drill and video search for each skill. The build stops if a skill has no drill.

The explorer's stage descriptions and country notes are in `journey_template.html`.

```bash
python3 skills.py && python3 build_all.py . football-skills-map && python3 build_trainer.py && python3 build_app.py
```

`skills.py` refuses unknown IDs, cycles, and encompassing links that aren't real prerequisites. It also prints an **AGE CHECK** line for any skill introduced younger than one of its prerequisites; there are currently none.

## Caveats

- The video links are YouTube searches, not hand-picked videos. Watch before you show one to players.
- Heading drills for younger players use light balls and low numbers. Check your federation's current heading guidance before running them.

- The links, weights, priorities and coach checks are coaching judgement, checked against the sources above. They are not measured data, and a coach should review them.
- The 2014 model introduces heading at U-10 with a soft ball. Many federations now restrict heading for younger players, so follow your federation's current rules.
