"""Static exact exclusion test for V60: no eligible hand => no new rule can fire.
Derive subset before scoring, never filter on native value or result."""
import json,sys,pathlib
mode,source,target=sys.argv[1:]
def read(p):return json.load(open(p))
def save(p,v):json.dump(v,open(p,'w'),separators=(',',':'))
def eligible(h):
 suit=h.split('.')
 return any(len(suit[i])>=6 and all(len(suit[j])<=3 for j in range(4) if j!=i) for i in [2,3])
def keep(b):return any(eligible(h) for h in b['hands'].values())
target=pathlib.Path(target);target.mkdir(exist_ok=True,parents=True);source=pathlib.Path(source)
if mode=='existing':
 boards=read(source/'tables-top16.json')['boards'];dds=read(source/'dds-top16.json');mask=[keep(b) for b in boards]
 save(target/'tables-top16.json',{'boards':[b for b,k in zip(boards,mask) if k]});save(target/'dds-top16.json',[d for d,k in zip(dds,mask) if k])
elif mode=='newplan':
 plan=read(source/'parallel-plan.json');boards=plan['boards'];mask=[keep(b) for b in boards];plan['boards']=[b for b,k in zip(boards,mask) if k];assert not plan['prefix'];save(target/'parallel-plan.json',plan)
else:raise ValueError(mode)
save(target/'filter-manifest.json',{'total':len(boards),'eligible':sum(mask),'excluded':len(boards)-sum(mask),'eligibleIds':[b['id'] for b,k in zip(boards,mask) if k],'excludedIds':[b['id'] for b,k in zip(boards,mask) if not k],'rule':'any hand with one 6+ minor and three other suits <=3'})
print('total',len(boards),'eligible',sum(mask),'excluded',len(boards)-sum(mask))
