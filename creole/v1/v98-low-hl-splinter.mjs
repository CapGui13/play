import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function prepareV98Splinter(q,{requiresMask=false,profileBlocked=false}={}){
 if(requiresMask||profileBlocked||typeof q?.hand!=='string')return null;const a=[];for(const x of q.history||[]){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,'4D',q.seat)||a.some(x=>x.seat===q.seat))return null;
 const b=a.filter(x=>x.call!=='PASS');if(b.length!==1||b[0].call!=='1S'||side(b[0].seat)!==side(q.seat)||b[0].seat===q.seat)return null;
 const hh=q.hand.split('.'),f=fitEvaluation(q.hand,'S',5);
 // GC's explicit 4D splinter on 4-6-1-2, 7H/9HL, 13HLD. Narrow
 // generalization: same suit pattern and low HL, game support but not 2/1.
 if(!f||hh.map(x=>x.length).join('')!=='4612'||f.h<7||f.h>8||f.h+f.l>10||f.hld<13||f.hld>15)return null;
 return{kind:'v98-low-hl-diamond-splinter',allowed:['4D']};
}
export function resolveV98Splinter(q,base,view,out){if(view?.kind!=='v98-low-hl-diamond-splinter'||base!=='4D'||out.call!=='4D'||out.conflict||out.profileBlocked||!isCallLegal(q.history,base,q.seat))throw Error('v98-mask-inconsistent');return{...out,coverage:'explicit',semanticRule:view.kind,maskRule:view.kind,pending:true};}
