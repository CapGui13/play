// Research only. Small regression learned entirely offline from conditional
// synthetic deals. Input is opener's own hand and disclosed shortness.
// Estimate is against double-dummy labels, not guaranteed table success.
import fs from 'node:fs'; // research Node only; production must use verified data import
const model=JSON.parse(fs.readFileSync(new URL('./sef-54-prior.json',import.meta.url)));
const S='SHDC',H={A:4,K:3,Q:2,J:1},hc=s=>[...s].reduce((n,r)=>n+(H[r]||0),0),stop=c=>Number(c.includes('A')||(c.includes('K')&&c.length>=2)||(c.includes('Q')&&c.length>=3));
export function estimate54(hand,short,m){
 if(typeof hand!=='string'||!['H','S'].includes(short)||!['C','D'].includes(m))return null;
 const hh=hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(s=>!/^[AKQJT98765432]*$/.test(s)||new Set(s).size!==s.length))return null;
 const d=Object.fromEntries([...S].map((s,i)=>[s,hh[i]])),s=d[short],t=d[short==='H'?'S':'H'],u=d[m],v=d[m==='C'?'D':'C'];
 const p=hc(hand);if(p<15||p>17||!['4333','4432','5332'].includes(hh.map(s=>s.length).sort((a,b)=>b-a).join('')))return null;
 const x=[p,s.length,t.length,u.length,v.length,hc(s),hc(t),hc(u),hc(v),stop(s),stop(t),Number(s.includes('A')),Number(s.includes('K')),Number(u.includes('A')),Number(u.includes('K')),Number(u.includes('Q')),Number(u.includes('J')),Number(u.includes('T')),[...S].filter(z=>d[z].includes('A')).length,[...S].filter(z=>/[AK]/.test(d[z])).length];
 return Object.fromEntries(Object.entries(model.models).map(([k,a])=>[k,1/(1+Math.exp(-(a.intercept+x.reduce((n,v,i)=>n+v*a.coef[i],0))))]));
}
