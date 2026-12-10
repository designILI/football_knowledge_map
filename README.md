# Football Skills Knowledge Map & Adaptive Trainer

A prerequisite map of football (soccer) skills, and an adaptive training planner built on top of it. The map shows **what to learn first and what each skill unlocks**. The trainer works out **what a particular player should practise today**.

- **177 skills** in 15 areas, with **322 prerequisite links** and no cycles.
- **130 weighted "encompassing" links**: practising an advanced skill also partly reviews the simpler skills inside it.
- **Every skill has an age band** (U-6 to U-18+). 140 skills cite a page of the US Youth Soccer *Player Development Model* (2014); the other 37 are marked "judgement".
- Each skill has a description, a match example and a **coach check**: a simple, observable pass test.

## Open it

| File | What it is |
|---|---|
| `football-skills-trainer.html` | **Start here.** The adaptive trainer: placement, today's session, skill map, progress and "How it works". It works offline, and progress is saved in your browser. |
| `football-skills-map-interactive.html` | The plain explorable map, with no player tracking. |
| `study-order.md` | Every skill in one valid learning order. |
| `graph-*.mmd`, `graph*.dot`, `graph-grouped.graphml`, `kumu.json`, `*-obsidian-vault.zip` | The map for Mermaid, Graphviz, yEd, Kumu and Obsidian. |
| `nodes.csv`, `edges.csv`, `graph.json`, `graph.graphml` | Raw data. `nodes.csv` has `Age` and `Source` columns; `edges.csv` has `prerequisite` and weighted `encompasses` rows. |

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

- **US Youth Soccer, *Player Development Model* (2014)**: age bands, game formats, priorities by band, and when each skill is introduced. Each skill is cited by page in `skills.py`.
- **U.S. Soccer, *Game Models*** (ussoccer.com): two moments of the game up to U-10, four from U-11.
- **KNVB Dutch youth development**, via a hobbit.football summary (a secondary source): 4v4, progressive resistance, game-form training and two-footedness.
- **Math Academy, *How Our AI Works***: knowledge graph, encompassings, fractional implicit repetition, diagnostic placement, the frontier, repetition compression, interference and remediation.
- JFA *Players First*: the web page holds only the child-centred principle; its curriculum is in handbooks. Barça Innovation Hub's page blocked automated access and was not used.

## Edit and rebuild

All content lives in **`skills.py`**:
- `SKILLS`: one line per skill;
- `ENCOMPASS`: weighted component links;
- `AGES`: band and source for each skill.

```bash
python3 skills.py && python3 build_all.py . football-skills-map && python3 build_trainer.py
```

`skills.py` refuses unknown IDs, cycles, and encompassing links that aren't real prerequisites. It also prints an **AGE CHECK** line for any skill introduced younger than one of its prerequisites; there are currently none.

## Caveats

- The links, weights, priorities and coach checks are coaching judgement, checked against the sources above. They are not measured data, and a coach should review them.
- The 2014 model introduces heading at U-10 with a soft ball. Many federations now restrict heading for younger players, so follow your federation's current rules.
