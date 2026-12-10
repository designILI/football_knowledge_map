#!/usr/bin/env python3
"""Build every view of a subject knowledge graph from nodes.csv + edges.csv.
Node cols: Id,Label,Category,Type,Paper,Tier,Description,Example,ExamQ
Edge cols: Source,Target,Relation (prerequisite|corequisite|enables|part_of|is_a|explores|assessed_by|related)
The LEARNING PATH is computed from `prerequisite` edges ONLY. Usage: python3 build_all.py [folder] [slug]"""
import urllib.parse
import csv,json,html,os,re,sys,zipfile
from collections import deque
sys.setrecursionlimit(100000)
d   = sys.argv[1] if len(sys.argv)>1 else "."
slug= sys.argv[2] if len(sys.argv)>2 else "knowledge-graph"
def rows(fn):
    with open(os.path.join(d,fn),newline="") as f: return list(csv.DictReader(f))
nodes,edges=rows("nodes.csv"),rows("edges.csv")
byid={n["Id"]:n for n in nodes}
def g(n):
    c=n["Category"]; return c.split("_")[0] if "_" in c else c
def esc(x): return html.escape(str(x or ""))

PRE="prerequisite"; STRUCT={"part_of","is_a","explores"}
pre_out={n["Id"]:[] for n in nodes}; pre_in={n["Id"]:[] for n in nodes}
for e in edges:
    if e.get("Relation")==PRE and e["Source"] in byid and e["Target"] in byid:
        pre_out[e["Source"]].append(e["Target"]); pre_in[e["Target"]].append(e["Source"])
col={k:0 for k in byid}; cycles=[]
def dfs(u,stk):
    col[u]=1
    for v in pre_out[u]:
        if col[v]==1: cycles.append(stk+[v])
        elif col[v]==0: dfs(v,stk+[v])
    col[u]=2
for k in byid:
    if col[k]==0: dfs(k,[k])
adj={k:set(v) for k,v in pre_out.items()}
def reach(s):
    seen=set(); st=list(adj[s])
    while st:
        x=st.pop()
        if x not in seen: seen.add(x); st.extend(adj[x])
    return seen
REACH={k:reach(k) for k in adj}
redundant=set()
for u in adj:
    for v in adj[u]:
        if any(w!=v and v in REACH[w] for w in adj[u]): redundant.add((u,v))
reduced_pre=[(u,v) for u in adj for v in adj[u] if (u,v) not in redundant]
rank={k:0 for k in byid}
for _ in range(len(nodes)):
    ch=False
    for u in pre_out:
        for v in pre_out[u]:
            if rank[v]<rank[u]+1: rank[v]=rank[u]+1; ch=True
    if not ch: break
indeg={k:0 for k in byid}
for u in pre_out:
    for v in pre_out[u]: indeg[v]+=1
Q=deque(sorted([k for k in byid if indeg[k]==0],key=lambda k:byid[k]["Label"])); topo=[]
din=dict(indeg)
while Q:
    x=Q.popleft(); topo.append(x)
    for v in sorted(pre_out[x],key=lambda k:byid[k]["Label"]):
        din[v]-=1
        if din[v]==0: Q.append(v)
def ancestors(t):
    seen=set(); st=list(pre_in[t])
    while st:
        x=st.pop()
        if x not in seen: seen.add(x); st.extend(pre_in[x])
    return seen

GROUPS=[]
for n in nodes:
    if g(n) not in GROUPS: GROUPS.append(g(n))
PALETTE=["#4c8bf5","#2fa25a","#a05ff0","#d9772e","#e8467c","#00a3a3","#eab308","#6366f1","#14b8a6","#ef4444","#0ea5e9","#84cc16","#92400e","#475569","#9d174d","#c2410c","#0d9488"]
GC={grp:PALETTE[i%len(PALETTE)] for i,grp in enumerate(GROUPS)}
TYPE={"skill":"#4c8bf5","question":"#2fa25a","subskill":"#00a3a3","text":"#a05ff0","theme":"#f5a623","scene":"#d9772e","character":"#e8467c","concept":"#4c8bf5","topic":"#98a0ad","law":"#ef4444","principle":"#ef4444","numerical":"#2fa25a","derivation":"#eab308"}
NF=["Id","Label","Category","Type","Paper","Tier","Description","Example","ExamQ"]
TIER_FILL={"1":"#FFD54F","2":"#FFF3C4"}
draw=[{"Source":u,"Target":v,"Relation":PRE} for (u,v) in reduced_pre]+[e for e in edges if e.get("Relation") in STRUCT]

json.dump({"directed":True,
  "nodes":[{k.lower():n.get(k,"") for k in NF} for n in nodes],
  "edges":[{"source":e["Source"],"target":e["Target"],"relation":e.get("Relation","related")} for e in edges]},
  open(os.path.join(d,"graph.json"),"w"),indent=2)
gm=['<?xml version="1.0" encoding="UTF-8"?>','<graphml xmlns="http://graphml.graphdrawing.org/xmlns">']
for k in ["label","category","type","paper","tier","description"]:
    gm.append('<key id="%s" for="node" attr.name="%s" attr.type="string"/>'%(k,k))
gm.append('<key id="relation" for="edge" attr.name="relation" attr.type="string"/>'); gm.append('<graph edgedefault="directed">')
for n in nodes:
    gm.append('<node id="%s">'%esc(n["Id"]))
    for k in ["Label","Category","Type","Paper","Tier","Description"]: gm.append('<data key="%s">%s</data>'%(k.lower(),esc(n.get(k,""))))
    gm.append('</node>')
for i,e in enumerate(edges):
    gm.append('<edge id="e%d" source="%s" target="%s"><data key="relation">%s</data></edge>'%(i,esc(e["Source"]),esc(e["Target"]),esc(e.get("Relation","related"))))
gm.append('</graph></graphml>'); open(os.path.join(d,"graph.graphml"),"w").write("\n".join(gm))

grp_members={}
for n in nodes: grp_members.setdefault(g(n),[]).append(n)
def realizer(lbl,closed):
    return ('<y:GroupNode><y:Geometry height="60" width="180"/><y:Fill color="#ECEFF1" transparent="false"/>'
     '<y:BorderStyle color="#37474F" type="line" width="1.5"/>'
     '<y:NodeLabel alignment="right" autoSizePolicy="node_width" backgroundColor="#CFD8DC" fontSize="12" fontStyle="bold" modelName="internal" modelPosition="t" visible="true">%s</y:NodeLabel>'
     '<y:Shape type="roundrectangle"/><y:State closed="%s" closedHeight="60" closedWidth="180" innerGraphDisplayEnabled="false"/>'
     '<y:Insets bottom="15" left="15" right="15" top="15"/><y:BorderInsets bottom="0" left="0" right="0" top="0"/></y:GroupNode>')%(esc(lbl),"true" if closed else "false")
yg=['<?xml version="1.0" encoding="UTF-8"?>','<graphml xmlns="http://graphml.graphdrawing.org/xmlns" xmlns:y="http://www.yworks.com/xml/graphml" xmlns:yed="http://www.yworks.com/xml/yed/3">',
 '<key for="node" id="d0" yfiles.type="nodegraphics"/>','<key for="edge" id="d1" yfiles.type="edgegraphics"/>','<graph edgedefault="directed" id="G">']
for grp,mem in grp_members.items():
    gid="grp_"+re.sub(r'\W+','_',grp)
    yg.append('<node id="%s" yfiles.foldertype="group"><data key="d0"><y:ProxyAutoBoundsNode><y:Realizers active="1">%s%s</y:Realizers></y:ProxyAutoBoundsNode></data><graph edgedefault="directed" id="%s:">'%(gid,realizer(grp,False),realizer(grp,True),gid))
    for n in mem:
        fill=TIER_FILL.get(n.get("Tier",""),GC[grp])
        yg.append('<node id="%s"><data key="d0"><y:ShapeNode><y:Geometry height="34" width="150"/><y:Fill color="%s" transparent="false"/><y:BorderStyle color="#666" type="line" width="1.0"/><y:NodeLabel alignment="center" autoSizePolicy="content" fontSize="11" modelName="internal" modelPosition="c" visible="true">%s</y:NodeLabel><y:Shape type="roundrectangle"/></y:ShapeNode></data></node>'%(esc(n["Id"]),fill,esc(n["Label"])))
    yg.append('</graph></node>')
for i,e in enumerate(draw):
    rel=e.get("Relation"); dash="line" if rel==PRE else "dashed"; arrow="standard" if rel==PRE else "none"; col2="#455A64" if rel==PRE else "#90A4AE"
    yg.append('<edge id="e%d" source="%s" target="%s"><data key="d1"><y:PolyLineEdge><y:LineStyle color="%s" type="%s" width="1.0"/><y:Arrows source="none" target="%s"/></y:PolyLineEdge></data></edge>'%(i,esc(e["Source"]),esc(e["Target"]),col2,dash,arrow))
yg.append('</graph></graphml>'); open(os.path.join(d,"graph-grouped.graphml"),"w").write("\n".join(yg))

def dot(vertical):
    o=['digraph G {','  rankdir=%s; splines=true; concentrate=true; nodesep=0.3; ranksep=%s; bgcolor="%s";'%("TB" if vertical else "LR","0.7" if vertical else "0.9","#0f1117" if vertical else "white"),
       '  node [shape=box, style="rounded,filled", fontname="Helvetica", fontsize=10];','  edge [arrowsize=0.6];']
    for n in nodes:
        fill=TIER_FILL.get(n.get("Tier",""), ("#1b1e27" if vertical else GC[g(n)]))
        fc="#222" if (n.get("Tier") in ("1","2") or not vertical) else "#e8eaed"
        o.append('  "%s" [label="%s", fillcolor="%s", fontcolor="%s", color="#3a3f4b"];'%(n["Id"],n["Label"],fill,fc))
    for e in draw:
        if e["Relation"]==PRE: o.append('  "%s" -> "%s" [color="%s", penwidth=1.3];'%(e["Source"],e["Target"],"#8892a0" if vertical else "#546E7A"))
        else: o.append('  "%s" -> "%s" [style=dashed, arrowhead=none, color="#5a6270"];'%(e["Source"],e["Target"]))
    o.append('}'); return "\n".join(o)
open(os.path.join(d,"graph.dot"),"w").write(dot(False)); open(os.path.join(d,"graph-vertical.dot"),"w").write(dot(True))
def ml(s): return s.replace('"',"'").replace("&","and").replace("·","-")
def mermaid(vertical):
    o=["flowchart "+("TB" if vertical else "LR")]
    if not vertical:
        for grp,mem in grp_members.items():
            o.append('  subgraph %s["%s"]'%(re.sub(r'\W+','_',grp),grp))
            for n in mem: o.append('    %s["%s"]'%(n["Id"],ml(n["Label"])))
            o.append("  end")
    else:
        for n in nodes: o.append('  %s["%s"]'%(n["Id"],ml(n["Label"])))
    for e in draw:
        o.append("  %s %s %s"%(e["Source"],"-->" if e["Relation"]==PRE else "-.->",e["Target"]))
    hot=[n["Id"] for n in nodes if n.get("Tier")=="1"]
    if hot: o.append("  classDef hot fill:#ffd54f,stroke:#c8931a,color:#222,font-weight:bold;"); o.append("  class "+",".join(hot)+" hot;")
    return "\n".join(o)
open(os.path.join(d,"graph-pretty.mmd"),"w").write(mermaid(False)); open(os.path.join(d,"graph-vertical.mmd"),"w").write(mermaid(True))

so=["# Suggested learning order (topological over prerequisites)","",
    "Every node appears after all its prerequisites. 'needs' = size of its full prerequisite closure.",""]
if cycles: so+=["> WARNING: prerequisite cycle(s) detected — fix these, a learning path needs a DAG:"]+["> - "+" -> ".join(byid[x]["Label"] for x in c) for c in cycles[:20]]+[""]
for i,k in enumerate(topo,1):
    n=byid[k]; anc=ancestors(k)
    so.append("%d. **%s** — %s%s (needs %d prior)"%(i,n["Label"],n["Type"],(" · Priority "+n["Tier"]) if n.get("Tier") else "",len(anc)))
open(os.path.join(d,"study-order.md"),"w").write("\n".join(so))

with open(os.path.join(d,"kumu-elements.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["Label","Type","Category","Paper","Tier","Description"])
    for n in nodes: w.writerow([n["Label"],n["Type"],g(n),n.get("Paper",""),n.get("Tier",""),n.get("Description","")])
with open(os.path.join(d,"kumu-connections.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["From","To","Type","Direction"])
    for e in edges: w.writerow([byid[e["Source"]]["Label"],byid[e["Target"]]["Label"],e.get("Relation","related"),"directed"])
json.dump({"elements":[{"label":n["Label"],"type":n["Type"],"attributes":{"category":g(n),"paper":n.get("Paper",""),"tier":(n.get("Tier") or "-"),"description":n.get("Description",""),"example":n.get("Example",""),"exam question":n.get("ExamQ","")}} for n in nodes],
 "connections":[{"from":byid[e["Source"]]["Label"],"to":byid[e["Target"]]["Label"],"direction":"directed","type":e.get("Relation","related")} for e in edges]},
 open(os.path.join(d,"kumu.json"),"w"),indent=2)
ks=["@settings {","  element-color: #98a0ad;","  connection-color: #cfd5dd;","  element-font-size: 12;","}",""]
for grp in GROUPS: ks.append('element["category"="%s"] { color: %s; }'%(grp,GC[grp]))
ks+=['','element["tier"="1"] { border-color: #f5a623; border-width: 4; }','','connection["type"="prerequisite"] { color: #8892a0; }','connection["type"="related"] { color: #dfe3e9; }']
open(os.path.join(d,"kumu-settings.txt"),"w").write("\n".join(ks))

vault=os.path.join(d,"obsidian-vault")
DR={}
if os.path.exists(os.path.join(d,"drills.json")): DR=json.load(open(os.path.join(d,"drills.json")))
def safe(s): return re.sub(r'[\\/:*?"<>|]+',' - ',s).strip()
outE={}; inE={}
for e in edges:
    outE.setdefault(e["Source"],[]).append((e["Target"],e.get("Relation","related")))
    inE.setdefault(e["Target"],[]).append((e["Source"],e.get("Relation","related")))
for n in nodes:
    sub=os.path.join(vault,safe(g(n))); os.makedirs(sub,exist_ok=True)
    L=["---",'label: "%s"'%n["Label"],"id: %s"%n["Id"],"category: %s"%n["Category"],"type: %s"%n["Type"],
       "paper: %s"%n.get("Paper",""),"tier: %s"%(n.get("Tier") or "-"),"---","","# "+n["Label"],
       "*%s - %s%s*"%(n["Type"],g(n),(" - Tier "+n["Tier"]) if n.get("Tier") else "")]
    if n.get("Description"): L+=["","> "+n["Description"]]
    if n.get("Example"): L+=["","**Example:** "+n["Example"]]
    if n.get("ExamQ"): L+=["","**Coach check:** "+n["ExamQ"]]
    dr=DR.get(n["Id"])
    if dr:
        L+=["","## Drill: "+dr["name"],"","**Setup:** "+dr["setup"],"",dr["how"],""]+["- "+p for p in dr["points"]]
        L+=["","**Easier:** "+dr["easier"],"","**Harder:** "+dr["harder"],"","[Watch demos on YouTube](%s%s)"%("https://www.youtube.com/results?search_query=",urllib.parse.quote_plus(dr["video"]))]
    pre=[byid[s]["Label"] for s,r in inE.get(n["Id"],[]) if r==PRE]
    leads=[byid[t]["Label"] for t,r in outE.get(n["Id"],[]) if r==PRE]
    parts=[byid[t]["Label"] for t,r in outE.get(n["Id"],[]) if r in STRUCT]
    rel=[byid[t]["Label"] for t,r in outE.get(n["Id"],[]) if r in ("related","corequisite","enables")]+[byid[s]["Label"] for s,r in inE.get(n["Id"],[]) if r in ("related","corequisite","enables")]
    if pre:   L+=["","## Learn first (prerequisites)"]+["- [[%s]]"%safe(x) for x in pre]
    if leads: L+=["","## Unlocks"]+["- [[%s]]"%safe(x) for x in leads]
    if parts: L+=["","## Contains / explores"]+["- [[%s]]"%safe(x) for x in parts]
    if rel:   L+=["","## Related"]+["- [[%s]]"%safe(x) for x in sorted(set(rel))]
    L+=["","## My notes",""]
    open(os.path.join(sub,safe(n["Label"])+".md"),"w").write("\n".join(L))
idx=["# Map of Content","","Open this folder in Obsidian (Open folder as vault). See study-order.md for a suggested sequence.","","## Priority 1 - core skills"]
idx+=["- [[%s]]"%safe(n["Label"]) for n in nodes if n.get("Tier")=="1"]
os.makedirs(vault,exist_ok=True); open(os.path.join(vault,"_Index.md"),"w").write("\n".join(idx))
with zipfile.ZipFile(os.path.join(d,"%s-obsidian-vault.zip"%slug),"w",zipfile.ZIP_DEFLATED) as z:
    for root,_,fs in os.walk(vault):
        for fn in fs: z.write(os.path.join(root,fn),os.path.relpath(os.path.join(root,fn),d))

jnodes=[{"id":n["Id"],"label":n["Label"],"tier":str(n.get("Tier","") or ""),"group":g(n),"type":n["Type"],"stage":n.get("Paper",""),
         "desc":n.get("Description",""),"example":n.get("Example",""),"examq":n.get("ExamQ",""),"drill":DR.get(n["Id"])} for n in nodes]
jedges=[{"s":e["Source"],"t":e["Target"],"r":e["Relation"]} for e in draw]
DATA=json.dumps({"nodes":jnodes,"edges":jedges}); GCJSON=json.dumps(GC); TYJSON=json.dumps(TYPE); TITLE=slug.replace("-"," ").title()
TPL=open(os.path.join(d,"_interactive_template.html")).read()
open(os.path.join(d,"%s-interactive.html"%slug),"w").write(TPL.replace("__DATA__",DATA).replace("__GROUPCOLORS__",GCJSON).replace("__TYPECOLORS__",TYJSON).replace("__TITLE__",TITLE))
print("built:",len(nodes),"nodes",len(edges),"edges;",len(reduced_pre),"reduced-prereq;",len(cycles),"cycles;",len(GROUPS),"groups")
