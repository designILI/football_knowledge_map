# Football Skills Knowledge Map

A prerequisite map of football (soccer) skills, running from first touches to team tactics. It shows **what to learn first, and what each skill unlocks**.

- **162 skills** in 15 areas: Laws, Movement, Ball mastery, Dribbling, Receiving, Passing, Shooting, Heading, Defending, Goalkeeping, Awareness, Individual tactics, Team tactics, Set pieces, Mental
- **310 prerequisite links** ("master A before B"). The graph has no cycles, so every skill has a valid learning order.
- Each skill has a **description**, an **example** from a match and a **coach check**: a simple, observable test of whether the player has it.

## Open it

| File | What it is |
|---|---|
| `football-skills-map-interactive.html` | **Start here.** Open it in any browser; it works offline. Click a skill to see its full prerequisite chain (blue = needs first, green = unlocks), with its description, example and coach check. You can colour by skill area, type or priority, search, or show core skills only. |
| `study-order.md` | The whole map as one ordered list. Every skill appears after all its prerequisites. |
| `graph-vertical.mmd` / `graph-pretty.mmd` | Paste into mermaid.live. |
| `graph-vertical.dot` / `graph.dot` | Paste into edotor.net (Graphviz). |
| `graph-grouped.graphml` | Opens in yEd, already collapsed into skill-area boxes. |
| `kumu.json` + `kumu-settings.txt` | Import into Kumu to share or present the map. |
| `football-skills-map-obsidian-vault.zip` | Unzip it and open the folder as an Obsidian vault: one linked note per skill. |
| `nodes.csv`, `edges.csv`, `graph.json`, `graph.graphml` | Raw data for Neo4j, Gephi or code. |

## Two separate layers

1. **Order (prerequisites)** decides *what comes before what*. Only hard dependencies count as prerequisites. For example, *Inside-of-foot pass → Passing accuracy → Pass weight → One-touch passing → Wall pass → Combination play*.
2. **Priority** decides *what matters most in matches*:
   - Priority 1 = core skills that decide matches
   - Priority 2 = important
   - blank = specialist or flair

   A high-priority skill isn't necessarily one to learn early, and an early skill isn't necessarily high-priority.

The **stage** of each skill (Foundation / Development / Advanced) comes from its depth in the chain: Foundation is up to 2 levels deep, Development 3–5, and Advanced 6 or more. It is a rough guide, not a fixed age band.

## Edit and rebuild

All the content is in **`skills.py`**, with one line per skill:

```
id|label|area|type|priority|prereq_ids|description|example|coach check
```

```bash
python3 skills.py && python3 build_all.py . football-skills-map
```

`skills.py` refuses unknown prerequisite IDs and any cycle. `build_all.py` regenerates every view.

## Caveats

- The links and priorities are expert judgement, not research data. A coach should review them by asking, for each link, "does a player really need A before B?"
- Heading: follow your national association's youth guidance, which limits or bans heading for young age groups.
