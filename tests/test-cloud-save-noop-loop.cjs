'use strict';
// Run: node tests/test-cloud-save-noop-loop.cjs [app.js] [--baseline]
// Pure VM of the actual payload/merge/push functions; no external I/O.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||'app.js','utf8');
const baseline=process.argv.includes('--baseline');
const extract=name=>{
  const start=source.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  if(name==='isDirectPlayRoomCode')return source.slice(start,source.indexOf('\n',start));
  return source.slice(start,source.indexOf('\n}',start)+2);
};
const names=['cloneCloudData','sameCloudData','arrayIsPrefix','mergeAuctionHistoryThreeWay','mergeSimpleThreeWay','mergeChatThreeWay','mergeDealThreeWay','mergeDealsThreeWay','mergeCloudStatesThreeWay','reconcileSuccessfulCloudPush','prepareCloudResumeCandidate','buildCloudStatePayload','pushCloudGameState'];
if(source.includes('function isDirectPlayRoomCode(')) names.push('isDirectPlayRoomCode');
if(source.includes('function sameCloudSnapshot(')) names.push('sameCloudSnapshot');
const clone=value=>JSON.parse(JSON.stringify(value));
let count=0;
function check(condition,label) { count++; assert.ok(condition,label); }
function make({guest=false}={}) {
  let now=1000; const inflight=[], writes=[], updates=[], log=[], rec={};
  const c=vm.createContext({
    Date:{now:()=>++now},
    structuredClone,
    deals:[{dealer:'N',auctionHistory:[]}], boardIndex:0,
    currentRoomCode:'1234', seatAssignment:{N:'host',E:null,S:null,W:null},
    participants:[{id:'host',name:'Host',disconnected:false,savedAt:10}],
    autoPassSeats:['E','S','W'], chatMessages:[],
    myRole:guest?'guest':'host', roomCreatorName:'Host', deferredRoomMode:false,
    roomCreatorToken:'h', currentHostReconnectToken:'h',
    creoleServerRoom:false, robotEngine:'brl-rl',
    localRoomEngineMetadata:()=>({}), getReconnectToken:()=>guest?'g':'h',
    cloneDealsForCloudPayload:clone, SEATS:['N','E','S','W'],
    currentClientParticipantCredentialForCloudWrite:()=>guest?'g':null,
    currentClientHasHostCloudWriteAuthority:()=>!guest,
    captureCloudSyncContext:roomCode=>({roomCode,generation:c.generation}),
    isCloudSyncContextActive:ctx=>ctx.generation===c.generation && ctx.roomCode===c.currentRoomCode,
    generation:0, lastKnownCloudVersion:1, cloudLastSyncedState:null,
    cloudPushInFlight:false, cloudPushQueued:false,
    renderPlaySaveIndicator:()=>{}, pushDebugLog:m=>log.push(m),
    notePlaySaveFailure:()=>{}, capturePlaySaveContext:()=>({}),
    recordSyncTrace:()=>{},
    validateCloudSnapshot:r=>r && r.state && r.state.roomCode===c.currentRoomCode?r:null,
    currentTurnSeat:(dealer,h)=>['N','E','S','W'][h.length%4],isCallLegal:()=>true,
    readCloudExitRecoveryMap:()=>rec,
    clearCloudExitRecovery:room=>delete rec[room],
    CLOUD_EXIT_RECOVERY_MAX_AGE_MS:100000,
    applyCloudUpdate:r=>{
      updates.push(clone(r));
      for(const field of ['deals','boardIndex','seatAssignment','participants','autoPassSeats','chatMessages']) if(field in r.state)c[field]=clone(r.state[field]);
    },
    pushSessionState:(room,payload,version,opts)=>{
      // Record the actual network serialization while returning controllable latency.
      const sent=clone(payload); writes.push({payload:sent,version,room});
      return new Promise(resolve=>inflight.push({resolve,sent,opts,version}));
    }
  });
  vm.runInContext(names.map(extract).join('\n'),c);
  c.cloudLastSyncedState=clone(c.buildCloudStatePayload());
  const flush=()=>new Promise(setImmediate);
  const ack=async(kind='host',state=null,version=null)=>{
    const req=inflight.shift(); assert.ok(req,'pending PUT');
    if(kind==='conflict') {req.opts.onConflict({version:version||req.version+1,state});req.resolve(null);}
    else if(kind==='failure') req.resolve(null);
    else req.resolve({version:version||req.version+1,...(kind==='restricted'?{state:state||req.sent}:{})});
    await flush();
  };
  return {c,inflight,writes,updates,log,rec,ack};
}
(async()=>{
  {
    const x=make(); x.c.pushCloudGameState();
    for(let i=0;i<8&&x.inflight.length;i++) await x.ack();
    check(x.writes.length===(baseline?9:1),'unchanged host snapshot must terminate after first ACK');
    console.log('unchanged ACK: '+x.writes.length+' PUTs'+(baseline?' (manually stopped at 8 ACKs)':''));
  }
  if(baseline) return;
  {
    const x=make(); x.c.pushCloudGameState(); x.c.pushCloudGameState(); x.c.pushCloudGameState(); await x.ack();
    check(x.writes.length===1 && !x.c.cloudPushInFlight,'duplicate same-state calls coalesced');
  }
  for(const [label,mutate,validate] of [
    ['nested chat mutation',x=>x.c.chatMessages.push({text:'new',savedAt:720}),p=>p.chatMessages[0].text==='new'],
    ['nested participant savedAt mutation',x=>x.c.participants[0].savedAt=20,p=>p.participants[0].savedAt===20],
    ['seat assignment mutation',x=>x.c.seatAssignment.S='guest',p=>p.seatAssignment.S==='guest'],
    ['new bid',x=>x.c.deals[0].auctionHistory.push({seat:'N',call:'1H'}),p=>p.deals[0].auctionHistory[0].call==='1H'],
    ['navigation',x=>x.c.boardIndex=1,p=>p.boardIndex===1]
  ]) {
    const x=make();x.c.pushCloudGameState();mutate(x);await x.ack();
    check(x.writes.length===2,label+' requeued even without explicit save');
    check(validate(x.writes[1].payload),label+' sent');
    await x.ack();check(x.writes.length===2,label+' terminates');
  }
  {
    const x=make();x.c.pushCloudGameState();x.c.chatMessages.push({text:'temporary'});x.c.pushCloudGameState();x.c.chatMessages.pop();await x.ack();
    check(x.writes.length===1,'reverted while inflight not rewritten');
  }
  {
    const x=make({guest:true});x.c.pushCloudGameState();await x.ack('restricted');
    check(x.writes.length===1,'restricted guest ACK no loop');
  }
  {
    const x=make({guest:true});x.c.pushCloudGameState();x.c.chatMessages.push({text:'new'});
    await x.ack('restricted');
    check(x.writes.length===2 && x.writes[1].payload.chatMessages[0].text==='new','restricted ACK retains local progress');
    await x.ack('restricted'); check(x.writes.length===2,'restricted ACK terminates');
  }
  {
    const x=make();x.c.pushCloudGameState();const state=clone(x.inflight[0].sent);state.savedAt=9999;
    await x.ack('conflict',state);
    check(x.writes.length===1,'409 with timestamp-only difference no rewrite');
    check(x.c.lastKnownCloudVersion===2,'409 advances baseline');
  }
  {
    const x=make();x.c.pushCloudGameState();const state=clone(x.inflight[0].sent);state.savedAt=9999;
    x.c.chatMessages.push({text:'local'});
    await x.ack('conflict',state);
    check(x.writes.length===2 && x.writes[1].payload.chatMessages[0].text==='local','409 preserves local chat');
    await x.ack();check(x.writes.length===2,'409 retry terminates');
  }
  {
    const x=make();x.c.pushCloudGameState(); x.c.lastKnownCloudVersion=5;await x.ack('host',null,2);
    check(x.writes.length===2 && x.writes[1].version===5,'stale ACK retries current CAS');
    await x.ack();check(x.writes.length===2,'stale ACK terminates');
  }
  {
    const x=make();x.c.pushCloudGameState();x.c.currentRoomCode='2345';x.c.generation++;x.c.cloudPushInFlight=false;x.c.cloudPushQueued=false;await x.ack();
    check(x.writes.length===1,'late ACK after room change ignored');
  }
  {
    const x=make();x.c.pushCloudGameState();await x.ack('failure');
    check(!x.c.cloudPushInFlight && x.writes.length===1,'failure clears lock');
    x.c.pushCloudGameState();await x.ack();check(x.writes.length===2,'manual retry remains possible');
  }
  {
    const x=make();const state=clone(x.c.buildCloudStatePayload());
    x.rec['1234']={savedAt:1001,version:1,baseState:state,localState:{...state,savedAt:3210}};
    const r=x.c.prepareCloudResumeCandidate({version:2,state:{...state,savedAt:4321}},'1234');
    check(!r._needsPush && !x.rec['1234'],'exit resume timestamp-only not rewritten');
  }
  {
    const x=make();const state=clone(x.c.buildCloudStatePayload());
    x.rec['1234']={savedAt:1001,version:1,baseState:state,localState:{...state,chatMessages:[{text:'restore'}]}};
    const r=x.c.prepareCloudResumeCandidate({version:2,state:{...state,savedAt:4321}},'1234');
    check(r._needsPush && r.state.chatMessages[0].text==='restore','exit resume changes retained');
  }
  console.log(count+' assertions passed');
})().catch(err=>{console.error(err);process.exitCode=1;});
