'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const start = source.indexOf('const BUG_REPORT_REMOTE_BUDGET_MS =');
const end = source.indexOf('async function uiReportBug()', start);
assert(start >= 0 && end > start);
const program = source.slice(start, end).replace('BUG_REPORT_REMOTE_BUDGET_MS = 2500', 'BUG_REPORT_REMOTE_BUDGET_MS = 20');
async function run(remote, flush = async () => {}) {
    const entries = [{ at: 1000, label: 'cloud.get-session', phase: 'timeout', ms: 12000, id: 'test-1' }];
    const sandbox = { currentRoomCode: '1234', myRole: 'host', mySeats: ['N'], navigator: { userAgent: 'test' },
        debugLogLines: ['journal local'], syncTraceEntries: [{ event:'sync' }], getPlayNetworkTrace: () => entries.slice(),
        flushRemoteLogQueue: flush, pullSessionLog: remote, setTimeout, clearTimeout };
    return vm.runInNewContext(program + '\nbuildBugReportText(20000)', sandbox);
}
(async () => {
    const ok = await run(async () => [{ts:1000,from:'hôte',text:'journal combiné'}]);
    assert.match(ok, /journal combiné/); assert.match(ok, /Trace synchro locale/); assert.match(ok, /cloud.get-session · timeout · 12.00 s/);
    const stalled = await run(() => new Promise(() => {}));
    assert.match(stalled, /journal local/); assert.match(stalled, /délai dépassé/); assert.match(stalled, /cloud.get-session/);
    let pulled = false;
    const stuckFlush = await run(async () => { pulled = true; return []; }, () => new Promise(() => {}));
    assert.match(stuckFlush, /journal local/); assert.equal(pulled, false);
    const failed = await run(async () => { throw Error('offline'); });
    assert.match(failed, /journal local/); assert.match(failed, /cloud.get-session/);
    console.log('Bug report: shared/local/network trace and bounded fallback OK');
})().catch(err => { console.error(err); process.exitCode = 1; });
