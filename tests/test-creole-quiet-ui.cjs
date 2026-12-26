const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),js=fs.readFileSync(path.join(root,'app.js'),'utf8');
const selector=html.match(/<select id="robotEngineSelect"[\s\S]*?<\/select>/)[0];
assert.deepEqual([...selector.matchAll(/<option value="(creole[^"]*)">([^<]+)<\/option>/g)].map(x=>[x[1],x[2]]),[['creole-auto','Creole']]);
for(const id of ['creoleLandingCacheSettings','creoleAutoCacheRow']){
 const details=html.match(new RegExp('<details id="'+id+'"[^>]*>[\\s\\S]*?<\\/details>'))[0];
 assert(!/^<details[^>]*\bopen\b/.test(details));assert.match(details,/type="checkbox"/);
 if(id==='creoleAutoCacheRow')assert.match(details,/id="creoleEngineStatus"/);
}
const norm=js.match(/function normalizeRobotEngine\(value\) \{[\s\S]*?\n\}/)[0];
const context={};vm.runInNewContext(norm,context);
for(const v of ['creole','creole-server','creole-auto'])assert.equal(context.normalizeRobotEngine(v),'creole-auto');
assert.equal(context.normalizeRobotEngine('pons'),'pons');assert.equal(context.normalizeRobotEngine('brl-sl'),'brl-sl');
const diag=js.slice(js.indexOf('function uiReportEntryBug()'),js.indexOf('async function uiReportBug()'));
assert.match(diag,/entryDiagnosticClose/);assert.match(diag,/Escape/);assert.match(diag,/cross\.addEventListener\('click',dismiss\)/);
assert.match(diag,/close\.addEventListener\('click',dismiss\)/);
console.log('PASS quiet UI: single Creole, old preferences migrate, controls collapsed, diagnostic close and Escape');
