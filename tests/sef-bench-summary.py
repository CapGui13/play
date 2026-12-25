"""Summarize paired board IMPs. Bootstrap resamples boards (not auctions)."""
import json,sys,random,statistics
r=json.load(open(sys.argv[1]));rows=r["results"]
def summarize(rr):
 v=[x["imp"] for x in rr];n=len(v)
 rng=random.Random(2026122602)
 boot=sorted(sum(rng.choices(v,k=n))/n for _ in range(5000))
 return {"boards":n,"imp":sum(v),"imp_per_board":round(sum(v)/n,3),"ci95_mean":[round(boot[125],3),round(boot[4874],3)],"wins":sum(x>0 for x in v),"losses":sum(x<0 for x in v),"ties":sum(x==0 for x in v),"changed":sum(bool(x["ns"]["overrides"] or x["ew"]["overrides"]) for x in rr),"uncovered":sum(bool(x["ns"]["uncovered"] or x["ew"]["uncovered"]) for x in rr),"reserved":sum(bool(x["ns"].get("reservedConflicts") or x["ew"].get("reservedConflicts")) for x in rr) if all("reservedConflicts" in x["ns"] and "reservedConflicts" in x["ew"] for x in rr) else None}
out={"all":summarize(rows),"families":{k:summarize([x for x in rows if x.get("family","top16")==k]) for k in sorted({x.get("family","top16") for x in rows})}}
print(json.dumps(out,indent=2))
