"""Static eligibility before scoring: no weak 5+5 with 3-7H means V76 cannot act."""
import json,sys,pathlib
src,dst=map(pathlib.Path,sys.argv[1:]);p=json.load(open(src/'parallel-plan.json'));dst.mkdir(exist_ok=True)
def candidate(h):
 s=h.split('.'); points=sum({'A':4,'K':3,'Q':2,'J':1}.get(c,0) for c in h)
 return 3<=points<=7 and len(s[2])>=5 and len(s[3])>=5
sel=[b for b in p['boards'] if any(candidate(h) for h in b['hands'].values())]
out=dict(seed0=p['seed0'],attempts=p['attempts'],boards=sel,prefix=[],parts=4)
(dst/'parallel-plan.json').write_text(json.dumps(out))
(dst/'eligibility.json').write_text(json.dumps(dict(total=len(p['boards']),eligible=[b['id'] for b in sel],excluded=[b['id'] for b in p['boards'] if b not in sel])))
print(len(sel),'eligible of',len(p['boards']))
