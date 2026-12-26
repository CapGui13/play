"""Independent validation of trained prior, no holdout fitting."""
import json,sys,pathlib,numpy as np
from sklearn.metrics import brier_score_loss,roc_auc_score
# Keep feature order exactly aligned with training. Importing trainer would retrain.
P=json.load(open('creole/v1/sef-54-prior.json'));H=dict(A=4,K=3,Q=2,J=1);S='SHDC'
def hc(c):return sum(H.get(x,0) for x in c)
def stop(c):return int('A'in c or('K'in c and len(c)>=2)or('Q'in c and len(c)>=3))
def feat(hand,short,m):
 d=dict(zip(S,hand.split('.')));s=d[short];t=d['S' if short=='H' else 'H'];u=d[m];v=d['D' if m=='C' else 'C']
 return [hc(hand),len(s),len(t),len(u),len(v),hc(s),hc(t),hc(u),hc(v),stop(s),stop(t),int('A'in s),int('K'in s),int('A'in u),int('K'in u),int('Q'in u),int('J'in u),int('T'in u),sum(int('A'in d[z]) for z in S),sum(int('A'in d[z] or 'K'in d[z]) for z in S)]
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'gc-minor-v38-holdout');boards=json.load(open(root/'tables-top16.json'))['boards'];dds=json.load(open(root/'dds-top16.json'));tasks={k:[] for k in P['models']}
triggers={'slam':0,'game':0,'boards':0}
for b,t in zip(boards,dds):
 op=b['dealer'];r=b['hands']['NESW'[('NESW'.index(op)+2)%4]].split('.')
 if sorted(map(len,r))!=[1,3,4,5]:continue
 short='S' if len(r[0])==1 else 'H';hand=b['hands'][op];triggers['boards']+=1;rows=[]
 for m in ['C','D']:
  x=feat(hand,short,m);probs={}
  for k,y in [('nt',t['N'][op]>=9),('five',t[m][op]>=11),('six',t[m][op]>=12)]:
   a=P['models'][k];p=float(1/(1+np.exp(-(a['intercept']+np.dot(x,a['coef'])))));tasks[k].append((int(y),p));probs[k]=p
  if len(hand.split('.')[S.index(m)])>=4:rows.append(probs)
 if rows:
  p=max(rows,key=lambda a:(a['six'],a['five']))
  if p['six']>=.65 and p['five']>=.85 and p['five']>=p['nt']-.10:triggers['slam']+=1
  elif p['five']>=.85 and p['nt']<=.45:triggers['game']+=1
for k,row in tasks.items():
 y,p=zip(*row);print(k,{'rows':len(y),'brier':float(brier_score_loss(y,p)),'auc':float(roc_auc_score(y,p)),'prevalence':float(np.mean(y))})
print('policy triggers',triggers)
