"""Paired comparison of two frozen Creole/SEF variants on identical boards."""
import argparse, json, random, statistics
from collections import defaultdict
p=argparse.ArgumentParser()
p.add_argument('a');p.add_argument('b')
args=p.parse_args()
a=json.load(open(args.a))['results']; b=json.load(open(args.b))['results']
assert len(a)==len(b)
families=defaultdict(list)
for x,y in zip(a,b):
    assert (x['id'],x['family'])==(y['id'],y['family'])
    assert x['baseline']['history']==y['baseline']['history'], (x['id'],'baseline history')
    assert x['baseline']['ns']==y['baseline']['ns'], (x['id'],'baseline score')
    families['all'].append((x['imp'],y['imp']))
    families[x['family']].append((x['imp'],y['imp']))
def summary(items):
    n=len(items);d=[y-x for x,y in items];rng=random.Random(2741226)
    # Bootstrap the within-board difference, not two independent means.
    means=sorted(sum(rng.choices(d,k=n))/n for _ in range(5000))
    return dict(boards=n,imp_a=sum(x for x,y in items),imp_b=sum(y for x,y in items),
                delta_imp=sum(d),delta_per_board=round(statistics.mean(d),5),
                ci95_delta_mean=[round(means[125],5),round(means[4874],5)],
                better=sum(x>0 for x in d),worse=sum(x<0 for x in d),ties=sum(x==0 for x in d))
print(json.dumps({k:summary(v) for k,v in families.items()},indent=2))
