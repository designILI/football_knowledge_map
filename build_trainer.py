#!/usr/bin/env python3
"""Build football-skills-trainer.html (adaptive trainer) from nodes.csv + edges.csv.
Usage: python3 build_trainer.py [folder]"""
import csv, json, os, sys

d = sys.argv[1] if len(sys.argv) > 1 else "."

def rows(fn):
    with open(os.path.join(d, fn), newline="") as f:
        return list(csv.DictReader(f))

nodes, edges = rows("nodes.csv"), rows("edges.csv")
DR = json.load(open(os.path.join(d, "drills.json"))) if os.path.exists(os.path.join(d, "drills.json")) else {}
miss = [n["Id"] for n in nodes if n["Id"] not in DR]
if DR and miss: raise SystemExit("drills.json is missing: " + ", ".join(miss))
pre = {n["Id"]: [] for n in nodes}
enc = {n["Id"]: {} for n in nodes}
for e in edges:
    if e["Relation"] == "prerequisite":
        pre[e["Target"]].append(e["Source"])
    elif e["Relation"] == "encompasses":
        enc[e["Source"]][e["Target"]] = float(e["Weight"])

data = {"nodes": [{
    "id": n["Id"], "label": n["Label"], "group": n["Category"], "type": n["Type"],
    "prio": n["Tier"], "stage": n["Paper"], "desc": n["Description"],
    "ex": n["Example"], "check": n["ExamQ"], "age": n["Age"], "src": n["Source"], "corner": n.get("Corner", ""), "drill": DR.get(n["Id"]), "pre": pre[n["Id"]], "enc": enc[n["Id"]],
} for n in nodes]}

tpl = open(os.path.join(d, "trainer_template.html")).read()
blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
out = tpl.replace("__DATA__", blob)
open(os.path.join(d, "football-skills-trainer.html"), "w").write(out)
print("trainer built:", len(nodes), "skills,", sum(len(v) for v in pre.values()), "prereqs,",
      sum(len(v) for v in enc.values()), "encompassings")

stages = json.dumps(json.load(open(os.path.join(d, "stages.json"))), ensure_ascii=False).replace("</", "<\\/")
for tp, outf in (("journey_template.html", "football-journey.html"), ("app_template.html", "index.html")):
    if os.path.exists(os.path.join(d, tp)):
        open(os.path.join(d, outf), "w").write(open(os.path.join(d, tp)).read().replace("__DATA__", blob).replace("__STAGES__", stages))
        print("built:", outf)

if DR:
    import urllib.parse
    STAGE = {"U6": "Kick-off (ages 4-6)", "U8": "Explore (ages 7-8)", "U10": "Master (ages 9-10)", "U12": "Connect (ages 11-12)",
             "U14": "Compete (ages 13-16)", "U16": "Compete (ages 13-16)", "U18": "Perform (ages 17+)"}
    CORN = ["Technical", "Tactical", "Physical", "Psychological", "Social"]
    CN = {"Technical": "Technique", "Tactical": "Game sense", "Physical": "Body", "Psychological": "Mind", "Social": "Team"}
    L = ["# Drill book", "", "One drill for every skill in the map, by stage and corner. Each has a setup, how it runs, coaching points, ways to make it easier or harder, and a YouTube search for demos.", ""]
    for st in dict.fromkeys(STAGE.values()):
        L += ["## " + st, ""]
        for c in CORN:
            ns = [n for n in nodes if STAGE[n["Age"]] == st and n.get("Corner") == c]
            if not ns: continue
            L += ["### " + CN[c], ""]
            for n in sorted(ns, key=lambda n: (n["Category"], n["Label"])):
                dr = DR[n["Id"]]
                L += ["#### %s: %s" % (n["Label"], dr["name"]), "", "*%s, %s.* Pass test: %s" % (n["Category"], n["Age"], n["ExamQ"]), "",
                      "**Setup:** " + dr["setup"], "", dr["how"], ""] + ["- " + p for p in dr["points"]] + [
                      "", "**Easier:** " + dr["easier"] + "  ", "**Harder:** " + dr["harder"] + "  ",
                      "[Watch demos on YouTube](https://www.youtube.com/results?search_query=%s)" % urllib.parse.quote_plus(dr["video"]), ""]
    open(os.path.join(d, "drill-book.md"), "w").write("\n".join(L))
    print("drill book: drill-book.md,", len(DR), "drills")
