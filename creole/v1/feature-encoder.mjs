const seats='NESW', suits='SHDC', ranks='AKQJT98765432', strains='CDHSN';
const systems=["VieNNa","SAYC","2/1","wb5","gib_bbo","brl_fsp","brl_sl","D75","e2b","E46","E49B","E28","ep_21gf","ep_sayc","ep_acol","ep_wj","ep_prec","ep_gib","ep_wb5","ep_ben","hi3_lo","hi52k","ep_robo-sayc","ep_shark-sayc","ep_qplus-21gf","ep_ben-21gf","ep_gib-21gf","ep_lia-21gf","ep_meadowlark","ep_ben-ucbc","ep_wbridge5-21gf","ep_bluechip-sayc","ep_brill"];
function code(s){s=s.toUpperCase();if(s==='PASS'||s==='P')return 35;if(s==='X')return 36;if(s==='XX')return 37;return (Number(s[0])-1)*5+strains.indexOf(s[1]);}
function legalCalls(history){const ids=history.map(code);let last=-1,who=-1,doubled=0,passes=0;for(let i=0;i<ids.length;i++){const c=ids[i];if(c===35){passes++;continue;}passes=0;if(c<35){last=c;who=i;doubled=0;}else if(c===36)doubled=1;else if(c===37)doubled=2;}if((last<0&&passes>=4)||(last>=0&&passes>=3))throw Error('auction ended');let mask=Array(38).fill(0);mask[35]=1;for(let i=last+1;i<35;i++)mask[i]=1;const opponents=who>=0&&(who%2)!==(ids.length%2);if(last>=0&&doubled===0&&opponents)mask[36]=1;if(last>=0&&doubled===1&&!opponents)mask[37]=1;return mask;}
function encode(q){
 const dealer=seats.indexOf(q.dealer),n=q.history.length,T=n+1,seat=(dealer+n)%4,ns=['NS','Both','All'].includes(q.vul),ew=['EW','Both','All'].includes(q.vul);if(n>=47)throw Error('window cutoff; PASS under native rule');
 let flags=new Uint8Array(52);q.hand.split('.').forEach((rs,i)=>[...rs].forEach(r=>{if(r!=='-')flags[i*13+ranks.indexOf(r)]=1;}));if(flags.reduce((a,b)=>a+b,0)!==13)throw Error('invalid hand');
 let x=new Float32Array(T*1272), events=new BigInt64Array(T),rel=new BigInt64Array(T),sys=new BigInt64Array([BigInt(systems.indexOf(q.system)),BigInt(systems.indexOf(q.theirSystem))]);
 const mod=(a)=>((a%4)+4)%4;
 for(let k=0;k<T;k++){
 const off=k*1272; x.set(flags,off);x[off+104]=Number(seat%2===0?ns:ew);x[off+105]=Number(seat%2===0?ew:ns);
 x[off+106+mod(dealer-seat)]=1;
 x[off+111+mod(dealer+k-seat)]=1;x[off+115]=Number((dealer+k)%4===seat);
 events[k]=BigInt(k?code(q.history[k-1]):90);rel[k]=BigInt(k?mod(dealer+k-1-seat):4);
 }
 return {x,events,rel,systems:sys,T}
}
export {encode,legalCalls};
