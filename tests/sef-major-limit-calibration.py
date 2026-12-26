"""Calibrate only the ambiguous nominal HLD 15 limit-fit game choice.
Conditional synthetic corpus, no inference at runtime, no hidden cards
used by proposed decision. Double-dummy game-vs-partial comparison on
same declarer/trump; not full partnership auction nor human card-play
prediction. Fit/vulnerability strata fixed before reading train results.
"""
import argparse,json,random,statistics
from pathlib import Path
from collections import defaultdict
T=[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000]
def imp(v):return (1 if v>=0 else -1)*sum(abs(v)>=x for x in T)
def score(level,tricks,vul):
    if tricks<level+6:return -(100 if vul else 50)*(level+6-tricks)
    return 30*tricks-180+(500 if vul else 300) if level==4 else 30*tricks-180+50
def read(directory):
    p=Path(directory);a=json.load(open(p/'tables-top16.json'))['boards'];b=json.load(open(p/'dds-top16.json'));assert len(a)==len(b)
    result=defaultdict(list)
    for x,y in zip(a,b):
        _,fit,hld=x['family'].split('-');hld=int(hld);fit=int(fit);d=x['dealer'];suits=x['hands'][d].split('.')
        m=[m for m,i in [('S',0),('H',1)] if len(suits[i])>=5];assert len(m)==1
        vul=x['vul']=='All' or x['vul']==('NS' if d in 'NS' else 'EW')
        tricks=y[m[0]][d]
        delta=imp(score(4,tricks,vul)-score(3,tricks,vul))
        result[(fit,hld,vul)].append((tricks,delta))
    return result
def summary(a):
    d=[x[1] for x in a];rng=random.Random(9202610);n=len(d)
    m=sorted(sum(rng.choices(d,k=n))/n for _ in range(3000))
    return dict(n=n,game_made=sum(x[0]>=10 for x in a),imp_delta_total=sum(d),mean_imp=round(statistics.mean(d),3),ci95_mean=[round(m[75],3),round(m[2924],3)])
def label(k):return '-'.join(map(str,k))
p=argparse.ArgumentParser();p.add_argument('stage',choices=['train','validate']);p.add_argument('directory');p.add_argument('policy');args=p.parse_args()
a=read(args.directory)
report={label(k):summary(v) for k,v in sorted(a.items())}
if args.stage=='train':
    # Maximize expected duplicate IMP only at 15 HLD; 14 and 16 controls aren't
    # allowed to change this preregistered candidate. No complex learner.
    policy={label(k):('game' if sum(x[1] for x in v)>0 else 'partscore') for k,v in a.items() if k[1]==15}
    Path(args.policy).write_text(json.dumps(policy,indent=2)+'\n')
    print(json.dumps({'strata':report,'policy':policy},indent=2))
else:
    policy=json.load(open(args.policy))
    delta_vs_always_decline=delta_vs_always_accept=0
    for k,v in a.items():
        if k[1]!=15:continue
        choice=policy[label(k)];d=sum(x[1] for x in v)
        if choice=='game':delta_vs_always_decline+=d
        else:delta_vs_always_accept-=d
    print(json.dumps({'strata':report,'policy':policy,'delta_vs_always_decline':delta_vs_always_decline,'delta_vs_always_accept':delta_vs_always_accept},indent=2))
