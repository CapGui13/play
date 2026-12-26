"""Exact shape-based score comparison eligibility, not chosen from results."""
import pathlib,json,sys
src,dst=map(pathlib.Path,sys.argv[1:]);dst.mkdir(exist_ok=True)
boards=json.load(open(src/'tables-top16.json'))['boards'];dds=json.load(open(src/'dds-top16.json'))
def eligible(h):
    suits=h.split('.');p=sum({'A':4,'K':3,'Q':2,'J':1}.get(c,0) for c in h)
    lens=list(map(len,suits))
    return (3<=p<=7 and min(lens[2:])>=5) or (p>=10 and sorted(lens)==[1,4,4,4] and lens[3]!=1)
sel=[i for i,b in enumerate(boards) if any(eligible(h) for h in b['hands'].values())]
(dst/'tables-top16.json').write_text(json.dumps({'boards':[boards[i] for i in sel]}));(dst/'dds-top16.json').write_text(json.dumps([dds[i] for i in sel]))
(dst/'eligibility.json').write_text(json.dumps({'total':len(boards),'eligible':[boards[i]['id'] for i in sel],'excluded':[b['id'] for i,b in enumerate(boards) if i not in sel]}))
print(len(sel),'eligible of',len(boards))
