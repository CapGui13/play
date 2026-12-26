"""Conditional 4M vs 2M on fixed corpus; not a match of complete auctions.
Policy uses only opener's 13H own hand, known five-card major, vulnerability.
Fit actually guaranteed by 3-card support. Outcomes (DDS) never enter policy.
Train selection frozen before loading holdout; bootstrap CI descriptive.
"""
import json,sys,random,statistics,collections
from pathlib import Path
LIMITS=[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000]
def imp(x):return (-1 if x<0 else 1)*sum(abs(x)>=t for t in LIMITS)
def score(level,tricks,vul):
 if tricks<level+6:return -(100 if vul else 50)*(level+6-tricks)
 return 30*level+30*(tricks-level-6)+((500 if vul else 300) if level>=4 else 50)
def load(root):
 boards=json.loads((Path(root)/'tables-top16.json').read_text())['boards'];dds=json.loads((Path(root)/'dds-top16.json').read_text());out=[]
 for b,t in zip(boards,dds):
  o=b['dealer'];p='NESW'[('NESW'.index(o)+2)%4];ho=b['hands'][o].split('.');hp=b['hands'][p].split('.');v=b['vul'] in ('All','Both','NS' if o in 'NS' else 'EW')
  majors=[(m,i) for i,m in enumerate('SH') if len(ho[i])==3 and len(hp[i])==5 and len(hp[1-i])<=3 and (m!='H' or len(ho[0])<=3)]
  assert len(majors)==1
  m,j=majors[0];trump=ho[j]
  aces=sum('A' in s for s in ho);kings=sum('K' in s for s in ho)
  h=sum(r in 'AKQJ' for r in trump);quality=sum({'A':4,'K':3,'Q':2,'J':1}.get(r,0) for r in trump)
  side=[s for i,s in enumerate(ho) if i!=j]
  # conservative nominal length/shortness valuation, no hypothetical partner honors
  length=sum(max(0,len(s)-4) for s in ho if 'A' in s or 'K' in s or ('Q' in s and 'J' in s))
  short=sum(max(0,3-len(s))-min(max(0,3-len(s)),sum({'K':3,'Q':2,'J':1}.get(r,0) for r in s)) for s in side)
  d=imp(score(4,t[m][p],v)-score(2,t[m][p],v))
  out.append(dict(id=b['id'],vul=v,h=h,q=quality,aces=aces,controls=2*aces+kings,hld=13+length+short,d=d,tricks=t[m][p]))
 return out
# Candidate classes declared before examining training results; no thresholds fitted to holdout.
policies={
 'decline':lambda x:False,
 'accept':lambda x:True,
 'two-trump-honors':lambda x:x['h']>=2,
 'quality-5':lambda x:x['q']>=5,
 'hld-14':lambda x:x['hld']>=14,
 'controls-5':lambda x:x['controls']>=5,
 'honors-controls':lambda x:x['h']>=2 and x['controls']>=5,
 'honors-distribution':lambda x:x['h']>=2 and x['hld']>=14,
 'nv-honors':lambda x:not x['vul'] and x['h']>=2,
 'v-honors':lambda x:x['vul'] and x['h']>=2,
}
def calc(rows,k):return [r['d'] if policies[k](r) else 0 for r in rows]
def report(rows,k):
 x=calc(rows,k);rng=random.Random(2431);ci=sorted(statistics.mean(rng.choices(x,k=len(x))) for _ in range(1500))
 return {'n':len(x),'accepts':sum(policies[k](r) for r in rows),'imp_vs_decline':sum(x),'imp_vs_accept':sum(x)-sum(r['d'] for r in rows),'ci95_mean':[round(ci[37],3),round(ci[1462],3)],'wins':sum(v>0 for v in x),'losses':sum(v<0 for v in x)}
train=load(sys.argv[1]);train_stats={k:report(train,k) for k in policies}
winner=max(policies,key=lambda k:train_stats[k]['imp_vs_decline'])
print(json.dumps({'train':train_stats,'selected_on_train':winner},indent=2))
if len(sys.argv)>2:
 holdout=load(sys.argv[2]);out={'train':train_stats,'selected_on_train':winner,'holdout':{k:report(holdout,k) for k in ['decline','accept','two-trump-honors',winner]}}
 print(json.dumps(out['holdout'],indent=2));Path('roudi-13-calibration-results.json').write_text(json.dumps(out,indent=2))
