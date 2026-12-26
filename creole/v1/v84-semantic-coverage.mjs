// Research only: pure telemetry overlay, never changes calls, pending, routing,
// strict gate, model inputs or prior conflict. Requires known prior emitted rule.
const side=s=>'NS'.includes(s)?'NS':'EW';
const same=(a,b)=>side(a)===side(b);
const suits='SHDC';
export function certifyNaturalContinuation({history,seat,hand,base,priorRules=[]}) {
 const b=history.filter(x=>x.call!=='PASS');const c=b.map(x=>x.call).join(' ');
 const cards=Object.fromEntries([...suits].map((s,i)=>[s,hand.split('.')[i]]));
 const L=s=>cards[s].length;
 const own=b.every(x=>same(x.seat,seat));
 const has=(at,rule)=>priorRules.some(x=>x.at===at&&x.rule===rule);
 const index=x=>history.indexOf(x);
 const p=[...hand].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0);
 const forcing=/^1([HS]) 2([CDHS])$/.exec(c);
 // No claim about strength of the reverse / forced 3-level bid. Only a
 // genuine 5-5 in two distinct announced suits, and an already recognised
 // forcing response, makes the newly named own five-card suit natural.
 if(own&&forcing&&b[0].seat===seat&&has(index(b[1]),'major-forcing-change')) {
  const s=/^3([CD])$/.exec(base);
  if(s&&s[1]!==forcing[2]&&L(forcing[1])>=5&&L(s[1])>=5&&p>=12)
   return 'natural-forcing-five-five-rebid';
 }
 // Invitation/chelem intent is not inferred, only the contract selection.
 const fit=/^1[CD] 1([HS]) 1NT 2C 2[HS]$/.exec(c);
 if(own&&fit&&b[1].seat===seat&&has(index(b[3]),'roudi-start')&&has(index(b[4]),'roudi-three-fit')&&L(fit[1])>=5&&p>=11&&base==='4'+fit[1])
  return 'natural-roudi-game-in-established-fit';
 // A straightforward game call in the same known major after a genuine
 // 2-over-1 and own 7+ major. Does not imply a forcing or fast-arrival range.
 if(own&&forcing&&b[0].seat===seat&&has(index(b[1]),'major-forcing-change')&&L(forcing[1])>=7&&base==='4'+forcing[1])
  return 'natural-forcing-long-major-game';
 const done=/^1([HS]) 2([CDHS]) 4([HS])$/.exec(c);
 if(own&&done&&done[1]===done[3]&&b[1].seat===seat&&has(index(b[1]),'major-forcing-change')&&has(index(b[2]),'natural-forcing-long-major-game')&&L(done[1])>=2&&base==='PASS')
  return 'natural-forcing-long-major-game-stop';
 // Explicitly recognised Landy/Multi-Landy, adversaries then bid game,
 // no new own action before this pass. No ask-for-minor, penalty double,
 // undetermined Multi 2D or later competitive sequence interpreted here.
 if(b.length===3&&b[0].call==='1NT'&&!same(b[0].seat,seat)&&same(b[1].seat,seat)&&!same(b[2].seat,seat)&&base==='PASS') {
  const m=/^2([HS])$/.exec(b[1].call);
  if(m&&has(index(b[1]),'multi-landy-major-minor')&&b[2].call==='4'+(m[1]==='H'?'S':'H')&&(b[1].seat!==seat||(L(m[1])>=5&&Math.max(L('C'),L('D'))>=4)))return 'natural-pass-over-adverse-major-game';
  if(b[1].call==='2C'&&has(index(b[1]),'multi-landy-both-majors')&&b[2].call==='3NT'&&(b[1].seat!==seat||(L('H')>=4&&L('S')>=4)))return 'natural-pass-over-adverse-nt-game';
 }
 return null;
}
