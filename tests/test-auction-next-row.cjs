'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const start=src.indexOf('function renderAuctionLedger()'),end=src.indexOf('// Sélection temporaire du palier',start);assert(start>=0&&end>start);
const SEATS=['N','E','S','W'];let history=[],dealer='N',updates=0;
function element(){return {children:[],closest:()=>null,set innerHTML(v){this.markup=v;this.children=[...v.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m=>({children:[...m[1].matchAll(/<td([^>]*)>(.*?)<\/td>/gs)].map(c=>({classList:{contains:()=>false,add(){},remove(){}},content:c[2],cls:c[1]}))}));},get innerHTML(){return this.markup;}}}
const body=element(),header=element();
const ctx={SEATS,currentDeal:()=>({dealer,vulnerable:'None',board:1}),boardIndex:0,currentRoomCode:'test',showLedgerNames:false,myRole:'guest',mySeats:['N'],pendingLatestCallFlash:false,
 document:{getElementById:id=>id==='auctionLedgerBody'?body:id==='auctionLedgerHeader'?header:null},
 captureMobileLedgerViewportAnchor:()=>null,scheduleMobileLedgerViewportRestore:()=>updates++,
 isAuctionOver:h=>h.length>=4&&h.slice(-3).every(e=>e.call==='PASS')&&(h.some(e=>e.call!=='PASS')||h.length===4),
 currentTurnSeat:(d,h)=>SEATS[(SEATS.indexOf(d)+h.length)%4],partnershipOf:s=>['N','S'].includes(s)?'NS':'EW',
 seatRelationClass:()=>'',ledgerSeatLabel:s=>s,ledgerSeatLabelHtml:s=>s,playerNameLengthClass:()=>'',formatCallCellHtml:e=>e.call,publicRobotAlert:()=>null,creoleAlertDialogContext:null,syncPlayTurnClock(){}};
vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
let count=0;
for(const d of SEATS){
 dealer=d;
 for(let n=0;n<=12;n++){
  history=Array.from({length:n},(_,i)=>({seat:SEATS[(SEATS.indexOf(d)+i)%4],call:String(1+Math.floor(i/5))+['C','D','H','S','NT'][i%5]}));
  ctx.auctionHistory=history;ctx.renderAuctionLedger();let slot=SEATS.indexOf(d)+n;
  assert.equal(body.children.length,Math.floor(slot/4)+1);assert.equal(body.children[Math.floor(slot/4)].children[slot%4].content,'');
  if(n>0)assert.equal(body.children[Math.floor((slot-1)/4)].children[(slot-1)%4].content,history[n-1].call);
  count+=2+(n>0);
  // A finished auction must never gain an empty next round.
  if(n>=4){ctx.auctionHistory=history.map((e,i)=>i>=n-3?{...e,call:'PASS'}:e);ctx.renderAuctionLedger();assert.equal(body.children.length,Math.max(1,Math.ceil(slot/4)));count++;}
 }
}
// Screenshot: N 1H, E Pass, S 1S, W Pass. Next row exists before N acts.
dealer='N';ctx.auctionHistory=['1H','PASS','1S','PASS'].map((call,i)=>({seat:SEATS[i],call}));
ctx.renderAuctionLedger();assert.equal(body.children.length,2);assert.match(body.children[1].children[0].cls,/turn-column-cell/);
ctx.auctionHistory.push({seat:'N',call:'PASS'},{seat:'E',call:'PASS'});ctx.renderAuctionLedger();assert.equal(body.children.length,2);
ctx.auctionHistory=[];ctx.renderAuctionLedger();assert.equal(body.children.length,1);
console.log('PASS '+(count+4)+' assertions, every dealer, live row, completed auction, screenshot/undo/reset');
