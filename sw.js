// sw.js — Service worker de Table d'enchères.
//
// VERSIONING : ce fichier remplace le paramètre `?v=NN` qui existait auparavant sur
// chaque <script>/<link> de index.html (pratique manuelle de cache-busting, redondante
// une fois qu'un service worker gère lui-même l'invalidation). C'est CACHE_NAME qui fait
// foi (voir l'événement 'activate', qui purge automatiquement les anciens caches) — et sa
// valeur ci-dessous est volontairement versionnée à chaque paquet de release. Le dépôt
// distribué ici n'embarque pas de workflow GitHub Actions qui la réécrive : elle doit donc
// changer à chaque nouvelle release pour forcer l'installation du nouveau cache chez les
// utilisateurs déjà passés par le Service Worker.
const BRL_RL_BETA_SW = false;
const CACHE_NAME = 'bridge-encheres-brl-r145-20260921-statpar-resilience-20261023-seat-palette-turn-clock-20261214-incidents-20261223-statpar-stock-overlap-creole-beta-v2-boot';

// Ressources de la même origine : mises en cache de façon fiable via cache.addAll (un seul
// échec fait échouer toute l'installation, ce qui est le comportement voulu ici — ce sont
// les fichiers strictement nécessaires au fonctionnement de l'appli).
const CORE_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './creole/v1/server-adapter.mjs',
    './creole/v1/play-rules.mjs',
    './statistical-par-runtime-patch.js',
    './ui-events.js',
    './bidding-rules.js',
    './brl/brl-engine.js',
    './brl/brl-public-alerts.js',
    './dealer-par.js',
    './statistical-par.js',
    // PONS (~15,2 Mo brut) est volontairement absent du pré-cache d'installation.
    // Il est chargé/caché à la demande après l'entrée dans un salon ; sinon chaque
    // déploiement saturait inutilement le réseau dès l'accueil et ralentissait même
    // la réservation du code de salle.
    './deal-parser.js',
    './peer-connection.js',
    './network-guard.js',
    './session-storage.js',
    './realtime-updates.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/apple-icon-180.png'
];

// Les dépendances CDN ne sont plus pré-cachées pendant l'installation. PeerJS/Pusher
// sont chargés à la demande et les polices suivent leur cache HTTP/runtime normal. Cela
// évite qu'une nouvelle version du service worker concurrence le clic « Créer » avec des
// téléchargements réseau sans rapport avec l'écran en cours.

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            // { cache: 'reload' } plutôt que cache.addAll(CORE_ASSETS) tel quel : ce
            // dernier fait un fetch() par défaut, qui peut très bien être satisfait par le
            // cache HTTP du navigateur (pas celui, distinct, de la Cache Storage API ici)
            // si GitHub Pages sert ces fichiers avec des en-têtes de cache — auquel cas ce
            // nouveau service worker se met bien à jour lui-même (CACHE_NAME différent),
            // mais y recopie des fichiers encore périmés, sans jamais vraiment retourner
            // sur le réseau. C'est très exactement ce qui obligeait à un Ctrl+Maj+R (qui,
            // lui, ignore le cache HTTP) pour voir une mise à jour appliquée (voir échange
            // avec Guillaume) : 'reload' force ici la même chose systématiquement, sans
            // rien à faire côté utilisateur.
            await Promise.all(
                CORE_ASSETS.map(async (url) => {
                    const resp = await fetch(url, { cache: 'reload' });
                    // Un déploiement partiellement propagé ne doit jamais figer un 404/5xx
                    // dans le nouveau cache. En cas d'erreur, on fait échouer l'installation
                    // entière : l'ancien service worker fonctionnel reste alors actif.
                    if (!resp || !resp.ok) {
                        throw new Error(`Pré-cache impossible pour ${url} (HTTP ${resp ? resp.status : 'sans réponse'})`);
                    }
                    await cache.put(url, resp.clone());
                })
            );
            // IMPORTANT : une politique "waiting" passive a laissé, en pratique, des
            // navigateurs exécuter plusieurs releases de retard (symptômes visibles : ancien
            // toggle de sièges et anciens liens différés à capacités longues). Le nouveau
            // cache est déjà entièrement construit ici ; on active donc ce worker aussitôt.
            // Cela ne recharge pas la page courante : le JS déjà en mémoire continue jusqu'à
            // la prochaine navigation, mais celle-ci sera garantie sur la nouvelle release.
            await self.skipWaiting();
        })()
    );
});

// Compatibilité avec les anciennes pages PLAY qui demandaient explicitement l'activation.
self.addEventListener('message', (event) => {
    if (event && (event.data === 'skipWaiting' || (event.data && event.data.type === 'skipWaiting'))) {
        self.skipWaiting();
    }
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
            await self.clients.claim();

            // Rattrapage d'une page qui aurait été servie par l'ANCIEN worker juste avant
            // cette activation : son JavaScript est déjà en mémoire et ne change pas quand
            // le contrôleur SW bascule. Les releases récentes retardaient justement
            // l'enregistrement du worker tant qu'une salle/connexion était active ; on peut
            // donc, après un délai de sécurité, recharger uniquement les fenêtres encore
            // sur l'accueil (aucun ?room=...). Une salle, un lien d'invitation ou une partie
            // en cours n'est jamais navigué automatiquement.
            await new Promise(resolve => setTimeout(resolve, 15000));
            const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            await Promise.all(windows.map(async (client) => {
                try {
                    const url = new URL(client.url);
                    if (!url.searchParams.has('room') && /\/play\/(?:index\.html)?$/.test(url.pathname)) await client.navigate(client.url);
                } catch (e) { /* client disparu entre-temps */ }
            }));
        })()
    );
});

// Stratégie "cache d'abord, réseau en secours" : sert instantanément depuis le cache si
// disponible (y compris hors-ligne), sinon va chercher sur le réseau et met en cache le
// résultat pour la prochaine fois. Ne s'applique qu'aux requêtes GET http(s) — les autres
// méthodes (POST...) ne sont jamais interceptées, et ni le canal de données WebRTC ni la
// connexion WebSocket de signalisation elle-même ne passent par l'événement 'fetch' (ce
// sont des canaux navigateur entièrement séparés).
//
// EXCEPTION IMPORTANTE : la poignée de main HTTP initiale avec le serveur cloud PeerJS
// (avant même l'ouverture du WebSocket, pour obtenir un identifiant de connexion unique)
// PASSE, elle, par une requête GET classique — donc par ce gestionnaire. La mettre en
// cache serait un vrai bug : au prochain chargement, le navigateur resservirait le MÊME
// identifiant déjà utilisé (et donc déjà pris côté serveur) au lieu d'en demander un
// nouveau, provoquant une erreur "ID is taken" empêchant toute connexion. On laisse donc
// ce domaine passer sans jamais l'intercepter ni le mettre en cache.
//
// Voir échange avec Guillaume (session asynchrone à deux — "l'enchère du partenaire
// n'apparaît pas", des heures à chercher) : la VRAIE cause de fond, ici. `vercel.app`
// (l'API de session cloud, voir session-storage.js) est ajouté pour la même raison que
// peerjs.com, mais un cran plus grave — voir le commentaire sur `ignoreSearch` un peu
// plus bas, qui explique le mécanisme exact.
const NEVER_CACHE_HOSTS = ['peerjs.com', 'vercel.app', 'pusher.com'];

function shouldNeverCache(url) {
    try {
        const hostname = new URL(url).hostname;
        return NEVER_CACHE_HOSTS.some((h) => hostname === h || hostname.endsWith('.' + h));
    } catch (e) {
        return false;
    }
}

// The two immutable large Creole assets share one in-flight network/cache operation
// per URL, even if a worker is cancelled and retried. Never cache partial responses.
// Optional loads are not part of install. A definitive fresh retry overwrites the
// canonical cache entry rather than accumulating query variants.
const creoleHeavyLoads = new Map();
const CREOLE_HEAVY_TIMEOUT_MS = 125000;
async function respondCreoleHeavy(request, requestUrl, setCacheWrite) {
    const fresh = requestUrl.searchParams.has('__creole_fresh');
    const keyUrl = new URL(requestUrl.href);
    keyUrl.searchParams.delete('__creole_fresh');
    const key = keyUrl.href;
    const cache = await caches.open(CACHE_NAME);
    if (!fresh) {
        const cached = await cache.match(key);
        if (cached) return cached;
    }
    // A prior worker may have disappeared while its cache write is active.
    // Wait for that one download to finish, never start a second in parallel.
    while (creoleHeavyLoads.has(key)) {
        await creoleHeavyLoads.get(key).done;
        if (request.signal?.aborted) throw new DOMException('Creole request cancelled', 'AbortError');
        if (!fresh) {
            const cached = await cache.match(key);
            if (cached) return cached;
        }
    }
    if (request.signal?.aborted) throw new DOMException('Creole request cancelled', 'AbortError');
    const controller = new AbortController();
    const entry = {};
    let release, timeoutResolve, timer, finished = false;
    entry.done = new Promise(resolve => { release = resolve; });
    const deadline = new Promise(resolve => { timeoutResolve = resolve; });
    creoleHeavyLoads.set(key, entry);
    const abort = () => { controller.abort(); timeoutResolve(); };
    const finish = () => {
        if (finished) return;
        finished = true; clearTimeout(timer);
        request.signal?.removeEventListener('abort', abort);
        if (creoleHeavyLoads.get(key) === entry) creoleHeavyLoads.delete(key);
        release();
    };
    request.signal?.addEventListener('abort', abort, { once: true });
    timer = setTimeout(abort, CREOLE_HEAVY_TIMEOUT_MS);
    try {
        const network = fetch(request, { signal: controller.signal, ...(fresh ? {cache:'reload'} : {}) });
        const response = await Promise.race([network, deadline.then(() => { throw new DOMException('Creole asset timeout','AbortError'); })]);
        if (response.status !== 200 || !response.ok) { finish(); return response; }
        // Cache storage consumes the cloned stream. A failed quota/write leaves
        // the foreground download usable and the next attempt free to retry.
        const write = cache.put(key, response.clone()).catch(() => {});
        const completion = Promise.race([write, deadline]).then(finish, finish);
        setCacheWrite(completion);
        return response;
    } catch (error) {
        controller.abort();
        finish();
        throw error;
    }
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    if (!request.url.startsWith('http')) return;
    if (shouldNeverCache(request.url)) return; // laisse passer sans intercepter (voir ci-dessus)
    // La page d'administration et ses scripts ne doivent jamais être servis depuis le cache PWA.
    const requestUrl = new URL(request.url);
    if (requestUrl.origin === self.location.origin && /\/play\/admin(?:\/|$)/.test(requestUrl.pathname)) {
        event.respondWith(fetch(request, { cache: 'no-store' }));
        return;
    }

    // Voir échange avec Guillaume : `ignoreSearch: true` ci-dessous ignore délibérément
    // tout ce qui suit le "?" dans l'URL pour retrouver une entrée en cache — pratique
    // pour les fichiers de l'appli elle-même (un éventuel "?v=..." de cache-busting
    // manuel ne doit pas créer une seconde entrée), mais catastrophique appliqué à un
    // appel d'API : `/api/session?code=1234` et `/api/session?code=5678` partagent alors
    // la MÊME entrée de cache, ignorant totalement le code de salle demandé — première
    // requête mise en cache, TOUTES les suivantes (n'importe quel code, n'importe quel
    // paramètre anti-cache ajouté côté client) reçoivent cette même vieille réponse.
    // NEVER_CACHE_HOSTS protège déjà l'hôte de l'API en le laissant filer sans jamais
    // l'intercepter — mais on se protège ICI AUSSI d'un même mécanisme sur un futur appel
    // externe qu'on aurait oublié d'y ajouter : ignoreSearch ne s'applique plus qu'aux
    // requêtes de MÊME ORIGINE que le site (nos propres fichiers), jamais à un appel vers
    // un autre domaine.
    const isSameOrigin = (() => {
        try { return new URL(request.url).origin === self.location.origin; }
        catch (e) { return false; }
    })();
    // IndexedDB owns this optional immutable download; avoid a second copy in CacheStorage.
    // BRL-RL is verified and persisted in its own IDB; no duplicate SW entry.
    if(BRL_RL_BETA_SW && isSameOrigin && /\/brl\/(?:rl-2c470d9332c0a3949ff3dab5f5c658abc2caf3458e8a25129a124fbabfc55451|sl-96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f)\.bin$/.test(requestUrl.pathname)) {
        event.respondWith(fetch(request,{cache:'no-store'}));return;
    }
    if (isSameOrigin && requestUrl.pathname.includes('/creole/v1/') && requestUrl.searchParams.has('__creole_idb')) {
        event.respondWith(fetch(request, {cache:'no-store'}));return;
    }
    // Creole is optional: cache only when requested, not during install.
    // Extend the event lifetime to finish writing versioned JS/WASM/model assets.
    if (isSameOrigin && requestUrl.pathname.includes('/creole/v1/') &&
            (requestUrl.pathname.endsWith('/creole-bids-half-storage.onnx') ||
             requestUrl.pathname.endsWith('/ort-wasm-simd-threaded.wasm'))) {
        let cacheWrite = Promise.resolve();
        const responsePromise = respondCreoleHeavy(request, requestUrl, completion => { cacheWrite = completion; });
        event.respondWith(responsePromise);
        event.waitUntil(responsePromise.then(() => cacheWrite).catch(() => {}));
        return;
    }
    if (isSameOrigin && requestUrl.pathname.includes('/creole/v1/')) {
        let cacheWrite = Promise.resolve();
        const responsePromise = (async () => {
            const cached = await caches.match(request);
            if (cached) return cached;
            const response = await fetch(request);
            if (response.ok) {
                const copy = response.clone();
                cacheWrite = caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
            }
            return response;
        })();
        event.respondWith(responsePromise);
        event.waitUntil(responsePromise.then(() => cacheWrite).catch(() => {}));
        return;
    }
    const forceFreshPons = (() => {
        try {
            const u = new URL(request.url);
            return isSameOrigin && u.searchParams.has('__pons_fresh') && u.pathname.includes('/pons/');
        } catch (e) { return false; }
    })();

    // Une retentative explicite du loader PONS doit pouvoir contourner une entrée cache
    // douteuse. Sans ce chemin, ignoreSearch:true pourrait resservir exactement le même
    // fichier au retry malgré son paramètre anti-cache.
    if (forceFreshPons) {
        event.respondWith((async () => {
            const response = await fetch(request, { cache: 'reload' });
            if (response && response.ok) {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(request, response.clone());
            }
            return response;
        })());
        return;
    }

    event.respondWith(
        (async () => {
            const cached = await caches.match(request, { ignoreSearch: isSameOrigin });
            if (cached) return cached;

            try {
                const response = await fetch(request);
                // Ne met en cache que les réponses exploitables : une réponse "opaque"
                // (requête cross-origin sans CORS, ex. Google Fonts) a status 0 mais reste
                // valide à mettre en cache ; une vraie erreur réseau lève une exception,
                // capturée plus bas.
                if (response && (response.ok || response.type === 'opaque')) {
                    const cache = await caches.open(CACHE_NAME);
                    cache.put(request, response.clone());
                }
                return response;
            } catch (err) {
                // Ni cache ni réseau : sans réponse de secours à proposer (pas de page
                // "hors-ligne" dédiée pour ce projet), on laisse simplement échouer —
                // c'est à app.js de détecter navigator.onLine et d'adapter l'interface en
                // amont plutôt que de compter sur le service worker pour ça.
                throw err;
            }
        })()
    );
});

// R144 — le worker accepte explicitement le message `skipWaiting` (voir plus haut)
// et appelle aussi skipWaiting() après un pré-cache réussi. Ce commentaire reflète donc
// désormais le comportement réel : activation rapide, mais uniquement après installation
// complète du nouveau cache versionné.
