/* Deliberately only loaded in solo.html, never normal rooms. Fail closed. */
(() => {
    'use strict';
    const originalFetch=window.fetch.bind(window);
    const allowed=(input,init)=>{
        const u=new URL(typeof input==='string'||input instanceof URL?String(input):input.url,location.href);
        const method=String(init?.method||(typeof input==='object'&&input.method)||'GET').toUpperCase();
        if(!['GET','HEAD'].includes(method))return false;
        if(u.origin===location.origin && !/\/api(?:\/|$)/.test(u.pathname))return true;
        return u.protocol==='https:'&&u.hostname==='raw.githubusercontent.com'&&u.pathname.startsWith('/brannondorsey/nickel-bridge/')&&u.pathname.includes('/packages/ai/models/')&&!u.search&&!u.hash;
    };
    window.fetch=(input,init)=>allowed(input,init)?originalFetch(input,init):Promise.reject(new Error('PLAY solo : réseau de salle désactivé'));
    try{navigator.sendBeacon=()=>false;}catch(_){}
    if(typeof initPlayIncidents==='function')window.initPlayIncidents=()=>{};
    if(typeof reportPlayIncident==='function')window.reportPlayIncident=()=>{};
    if(typeof ensurePeerJsReady==='function')ensurePeerJsReady=async()=>null;
})();
