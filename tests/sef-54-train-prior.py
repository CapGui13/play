"""Offline estimate of contract feasibility for French 1NT-3M shortness.
No bid outputs or test corp used. Features use ONLY opener's hand + shortness
and candidate strain. Labels are double-dummy tricks; not real play.
Separate validation by entire deal; export small logistic regressions as JSON.
"""
import json, sys, pathlib, numpy as np
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score, log_loss
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'gc54-v50-training')
out=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else 'creole/v1/sef-54-prior.json')
boards=json.load(open(root/'tables-top16.json'))['boards'];dds=json.load(open(root/'dds-top16.json'))
assert len(boards)==len(dds)
S='SHDC';H=dict(A=4,K=3,Q=2,J=1)
def hc(c):return sum(H.get(x,0) for x in c)
def stopper(c):return int('A'in c or('K'in c and len(c)>=2)or('Q'in c and len(c)>=3))
def feat(hand,short,m):
    d=dict(zip(S,hand.split('.')));other='S' if short=='H' else 'H';otherm='D' if m=='C' else 'C'
    s,t,u,v=d[short],d[other],d[m],d[otherm]
    return [hc(hand),len(s),len(t),len(u),len(v),hc(s),hc(t),hc(u),hc(v),stopper(s),stopper(t),int('A'in s),int('K'in s),int('A'in u),int('K'in u),int('Q'in u),int('J'in u),int('T'in u),sum(int('A'in d[z]) for z in S),sum(int('A'in d[z] or 'K'in d[z]) for z in S)]
names=['hcp','short_len','other_major_len','minor_len','other_minor_len','short_hcp','other_major_hcp','minor_hcp','other_minor_hcp','short_stop','other_major_stop','short_ace','short_king','minor_ace','minor_king','minor_queen','minor_jack','minor_ten','aces','controls']
tasks={k:[] for k in ['nt','five','six']}
for b,t in zip(boards,dds):
    opener=b['dealer'];i='NESW'.index(opener);r=b['hands']['NESW'[(i+2)%4]].split('.');short='S' if len(r[0])==1 else 'H'
    assert sorted(map(len,r))==[1,3,4,5]
    for m in ['C','D']:
        x=feat(b['hands'][opener],short,m)
        for k,y in [('nt',t['N'][opener]>=9),('five',t[m][opener]>=11),('six',t[m][opener]>=12)]:
            tasks[k].append((x,int(y),b['id']))
res={'schema':1,'training_seed':2026122644,'training_boards':len(boards),'features':names,'models':{},'validation':{}}
for k,rows in tasks.items():
    X=np.array([r[0] for r in rows],dtype=float);y=np.array([r[1] for r in rows]);group=np.array([r[2] for r in rows])
    tr,va=next(GroupShuffleSplit(n_splits=1,test_size=.25,random_state=2644).split(X,y,groups=group));assert not set(group[tr])&set(group[va])
    scaler=StandardScaler().fit(X[tr]);model=LogisticRegression(C=.25,max_iter=500).fit(scaler.transform(X[tr]),y[tr]);p=model.predict_proba(scaler.transform(X[va]))[:,1]
    coef=model.coef_[0]/scaler.scale_;intercept=float(model.intercept_[0]-np.dot(coef,scaler.mean_))
    assert np.max(np.abs(p-1/(1+np.exp(-(X[va]@coef+intercept)))))<1e-10
    res['models'][k]={'coef':coef.tolist(),'intercept':intercept}
    res['validation'][k]={'deal_count':len(set(group[va])),'rows':len(y[va]),'prevalence':float(y[va].mean()),'brier':float(brier_score_loss(y[va],p)),'auc':float(roc_auc_score(y[va],p)),'logloss':float(log_loss(y[va],p)),'constant_brier':float(brier_score_loss(y[va],np.full(len(va),y[tr].mean())))}
    print(k,res['validation'][k])
out.write_text(json.dumps(res,indent=2)+'\n')
