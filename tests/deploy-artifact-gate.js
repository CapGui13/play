'use strict';

const fs = require('fs');
const path = require('path');

function fail(message) {
    throw new Error(message);
}

function assert(condition, message) {
    if (!condition) fail(message);
}

const ROOT = path.resolve(__dirname, '..');
const siteArg = process.argv[2] || '_site';
const SITE = path.resolve(ROOT, siteArg);

assert(fs.existsSync(SITE) && fs.statSync(SITE).isDirectory(),
    `R129: artefact Pages introuvable: ${SITE}`);

const required = [
    'index.html',
    'styles.css',
    'whitewolf-avatar.svg',
    'shashi-avatar.svg',
    'app.js',
    'ui-events.js',
    'bidding-rules.js',
    'dealer-par.js',
    'statistical-par.js',
    // R143.1 : R141/R142 fait partie du runtime de production, pas d'un fichier de dev.
    'statistical-par-runtime-patch.js',
    'deal-parser.js',
    'peer-connection.js',
    'session-storage.js',
    'realtime-updates.js',
    'manifest.json',
    'sw.js',

    // BRL : adaptateur navigateur + attribution/licence des poids Apache-2.0.
    'brl/brl-engine.js',
    'brl/brl-keycard.js',
    'brl/brl-public-alerts.js',
    'brl/NOTICE.txt',
    'brl/LICENSE-BRL-APACHE-2.0.txt',

    // R133 : DDS officiel exécuté localement dans un Web Worker.
    'dds/local-dds-worker.js',
    'dds/dds_web_wasm.js',
    'dds/dds_web_wasm.wasm',
    'dds/dds_web_contract_v1.js',
    'dds/dds_web_contract_v1.wasm',
    'dds/DDS_LICENSE.txt',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/apple-icon-180.png',

    // PONS : chemin normal + fallbacks de résilience. R129 ne retire aucun de ces fichiers.
    'pons/bridge-engine-v1-browser.js',
    'pons/canonical-rules-v1.json',
    'pons/canonical-rules-v1.js',
    'pons/fiches-engine-v1-app.js',
    'pons/pons-critic.js',
    'pons/pons-engine.js',
    'pons/pons-semantic.js',
    'pons/pons-wasm-runtime.js',
    'pons/pons_wasm_bg.wasm',
    'pons/pons-wasm-embedded.js'
];

for (const rel of required) {
    const file = path.join(SITE, rel);
    assert(fs.existsSync(file), `R129: ressource runtime absente de Pages: ${rel}`);
    assert(fs.statSync(file).isFile(), `R129: ressource runtime invalide: ${rel}`);
    assert(fs.statSync(file).size > 0, `R129: ressource runtime vide: ${rel}`);
}

// R133 : le calcul double-mort doit être réellement local. Une régression ne doit ni
// republier un bundle WASM tronqué, ni réintroduire les anciens endpoints DDS Vercel.
assert(fs.statSync(path.join(SITE, 'dds/dds_web_wasm.wasm')).size > 100_000,
    'R133: DDS WASM local anormalement petit');
assert(fs.statSync(path.join(SITE, 'dds/dds_web_wasm.js')).size > 50_000,
    'R133: loader DDS WASM local anormalement petit');
// The versioned DDS optimized pair is immutable; its older pair remains
// available for older clients and interrupted/corrupt new module downloads.
const ddsPair = {
    'dds/dds_web_contract_v1.js': '84923c077f546720eaebc804f07d6655954dfc0ac62f53d5e22b78daa321ee18',
    'dds/dds_web_contract_v1.wasm': '3527d4a63c1b69d9f14750a9b07b51681cc936f52415cb91eaf07a4e4bda010b'
};
for (const [file, hash] of Object.entries(ddsPair)) {
    assert(require('crypto').createHash('sha256').update(fs.readFileSync(path.join(SITE, file))).digest('hex') === hash,
        'Paire DDS optimisée tronquée ou mélangée: ' + file);
}
assert(WebAssembly.validate(fs.readFileSync(path.join(SITE, 'dds/dds_web_contract_v1.wasm'))),
    'Module DDS optimisé invalide');
const appJs = fs.readFileSync(path.join(SITE, 'app.js'), 'utf8');
assert(/LOCAL_DDS_WORKER_URL\s*=\s*['"]dds\/local-dds-worker\.js['"]/.test(appJs),
    'R133: app.js ne référence pas le Worker DDS local');
assert(!/play-dds-native\.vercel\.app\/api\/dds-[ab]/.test(appJs),
    'R133: ancien endpoint play-dds-native réintroduit dans app.js');
assert(!/api-gen-beta\.vercel\.app\/api\/dds/.test(appJs),
    'R133: ancien endpoint api-gen DDS réintroduit dans app.js');

// L'ancien moteur de 519 ko n'est plus chargé par index.html et ne doit plus être publié.
assert(!fs.existsSync(path.join(SITE, 'bidding-engine.js')),
    'R129: bidding-engine.js mort est encore publié');

// Les fichiers de développement ne doivent plus partir sur GitHub Pages.
for (const rel of ['.git', '.github', 'tests', '_site']) {
    assert(!fs.existsSync(path.join(SITE, rel)),
        `R129: contenu de développement publié par erreur: ${rel}`);
}

const index = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
assert(!/\bbidding-engine\.js\b/.test(index),
    'R129: index.html référence encore bidding-engine.js');

// R143.1 — le patch R141/R142 doit être CHARGÉ, et après app.js car il enveloppe
// plusieurs fonctions définies dans app.js.
const appScriptAt = index.indexOf('src="app.js"');
const runtimePatchScriptAt = index.indexOf('src="statistical-par-runtime-patch.js"');
assert(runtimePatchScriptAt >= 0,
    'R143.1: statistical-par-runtime-patch.js n’est plus chargé par index.html');
assert(appScriptAt >= 0 && runtimePatchScriptAt > appScriptAt,
    'R143.1: statistical-par-runtime-patch.js doit être chargé après app.js');

// Vérifie les src/href locaux statiques du shell. Les URL absolues, data:, mailto:,
// ancres et ressources générées dynamiquement sont volontairement ignorées.
for (const match of index.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
    let ref = match[1].trim();
    if (!ref ||
        ref.startsWith('#') ||
        ref.startsWith('data:') ||
        ref.startsWith('mailto:') ||
        ref.startsWith('tel:') ||
        /^https?:\/\//i.test(ref) ||
        ref.startsWith('//')) {
        continue;
    }
    ref = ref.split('#')[0].split('?')[0];
    if (!ref || ref === './' || ref === '/') continue;
    ref = ref.replace(/^\.\//, '');
    const resolved = path.join(SITE, ref);
    assert(fs.existsSync(resolved), `R129: référence locale index.html manquante: ${ref}`);
}

// Vérifie que tout le pré-cache du Service Worker pointe vers un fichier réellement livré.
const sw = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
// Le diagnostic doit identifier le JS effectivement chargé et la page, pas seulement le SW.
const deployedCacheBuild = sw.match(/const CACHE_NAME = 'play-normal-shell-([0-9a-f]{8})';/);
const deployedAppBuild = appJs.match(/const PLAY_APP_BUILD = '([0-9a-f]{8})';/);
const deployedHtmlBuild = index.match(/<meta name="play-shell-build" content="([0-9a-f]{8})">/);
assert(deployedCacheBuild && deployedAppBuild && deployedHtmlBuild, 'Version PLAY normale non marquée dans l’artefact');
assert(deployedCacheBuild[1] === deployedAppBuild[1] && deployedAppBuild[1] === deployedHtmlBuild[1], 'Versions cache / JS / HTML PLAY incohérentes');

const assetsMatch = sw.match(/const\s+CORE_ASSETS\s*=\s*\[([\s\S]*?)\]\s*;/);
assert(assetsMatch, 'R129: CORE_ASSETS introuvable dans sw.js');
// Retire les commentaires avant d'extraire les littéraux : une apostrophe dans un
// commentaire (ex. l'installation) ne doit jamais devenir un faux nom de ressource.
const coreAssetsSource = assetsMatch[1]
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
const coreAssets = Array.from(coreAssetsSource.matchAll(/['"]([^'"]+)['"]/g), m => m[1]);

// R143.1 — le Service Worker doit aussi pré-cacher ce runtime ; sinon une mise à jour
// hors ligne / PWA peut charger app.js sans les garanties R141/R142.
assert(coreAssets.includes('./statistical-par-runtime-patch.js'),
    'R143.1: statistical-par-runtime-patch.js absent de CORE_ASSETS');

for (let ref of coreAssets) {
    if (ref === './' || ref === '/') continue;
    ref = ref.split('#')[0].split('?')[0].replace(/^\.\//, '');
    assert(fs.existsSync(path.join(SITE, ref)),
        `R129: CORE_ASSETS référence une ressource absente: ${ref}`);
}

// R144/R145 — reprise dans le patch chargé après app.js ; identité sémantique
// des contraintes PONS désormais native dans app.js (plus dans le patch).
const statRuntimePatch = fs.readFileSync(path.join(SITE, 'statistical-par-runtime-patch.js'), 'utf8');
assert(statRuntimePatch.includes('statisticalChanceResumeV1'),
    'R145: persistance/reprise absente du runtime patch');
assert(appJs.includes('pons-public-semantic:'),
    'R145: clé sémantique PONS absente de app.js');

// Les deux fallbacks PONS lourds restent explicitement présents : R129 nettoie le
// packaging, pas la résilience du moteur.
assert(fs.statSync(path.join(SITE, 'pons/canonical-rules-v1.js')).size > 1_000_000,
    'R129: fallback règles PONS anormalement absent/réduit');
assert(fs.statSync(path.join(SITE, 'pons/pons-wasm-embedded.js')).size > 1_000_000,
    'R129: fallback WASM PONS anormalement absent/réduit');

console.log('PLAY R129 deploy artifact gate PASS');
