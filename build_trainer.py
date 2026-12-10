#!/usr/bin/env python3
"""Build football-skills-trainer.html (adaptive trainer) from nodes.csv + edges.csv.
Usage: python3 build_trainer.py [folder]"""
import csv, json, os, sys

d = sys.argv[1] if len(sys.argv) > 1 else "."

def rows(fn):
    with open(os.path.join(d, fn), newline="") as f:
        return list(csv.DictReader(f))

nodes, edges = rows("nodes.csv"), rows("edges.csv")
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
    "ex": n["Example"], "check": n["ExamQ"], "age": n["Age"], "src": n["Source"], "corner": n.get("Corner", ""), "pre": pre[n["Id"]], "enc": enc[n["Id"]],
} for n in nodes]}

tpl = open(os.path.join(d, "trainer_template.html")).read()
blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
out = tpl.replace("__DATA__", blob)
open(os.path.join(d, "football-skills-trainer.html"), "w").write(out)
print("trainer built:", len(nodes), "skills,", sum(len(v) for v in pre.values()), "prereqs,",
      sum(len(v) for v in enc.values()), "encompassings")

jt = os.path.join(d, "journey_template.html")
if os.path.exists(jt):
    open(os.path.join(d, "football-journey.html"), "w").write(open(jt).read().replace("__DATA__", blob))
    print("journey built: football-journey.html")
