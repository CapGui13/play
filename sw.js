// sw.js — Service worker de Table d'enchères.
//
// VERSIONING : le workflow Pages remplace CACHE_NAME par le SHA du commit validé.
// Préfixe propre à PLAY normal : les caches du même domaine sont partagés entre
// les Service Workers de PLAY, PLAY-beta, KOTP, QPJB, etc.
const CACHE_NAME = 'play-normal-shell-source';
const CACHE_PREFIX = 'play-normal-shell-';
const OWN_SCOPE = new URL(self.registration.scope);

function isOwnScopeUrl(value) {
    try {
        const u = new URL(value, OWN_SCOPE.href);
        return u.origin === OWN_SCOPE.origin && u.pathname.startsWith(OWN_SCOPE.pathname);
    } catch (_) { return false; }
}

// Les anciens noms `bridge-encheres-*` ne prouvent pas à eux seuls leur propriétaire.
// Ne supprimer un cache historique que si ses clés prouvent qu'il ne contient QUE
// des ressources du shell /play/. Toute ambiguïté (vide, CDN seul, autre projet,
// ressources mixtes, erreur de lecture) implique de laisser ce cache intact.
async function isProvenNormalLegacyCache(name) {
    if (!name.startsWith('bridge-encheres-') || OWN_SCOPE.pathname.toLowerCase() !== '/play/') return false;
    try {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        if (!keys.length || !keys.every(key => isOwnScopeUrl(key.url))) return false;
        return keys.some(key => {
            const path = new URL(key.url, OWN_SCOPE.href).pathname;
            return path === OWN_SCOPE.pathname || path === OWN_SCOPE.pathname + 'index.html' || path === OWN_SCOPE.pathname + 'app.js';
        });
    } catch (_) { return false; }
}

// Ressources de la même origine : mises en cache de façon fiable via cache.addAll (un seul
// échec fait échouer toute l'installation, ce qui est le comportement voulu ici — ce sont
// les fichiers strictement nécessaires au fonctionnement de l'appli).
const CORE_ASSETS = [
    './',
    './index.html',
    './solo.html',
    './solo-guard.js',
    './solo-mode.js',
    './styles.css',
    './app.js',
    './statistical-par-runtime-patch.js',
    './ui-events.js',
    './bidding-rules.js',
    './brl/brl-keycard.js',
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
            let cacheNames = [];
            try { cacheNames = await caches.keys(); } catch (_) { /* nettoyage facultatif */ }
            await Promise.all(cacheNames.map(async name => {
                if (name === CACHE_NAME) return;
                // Un futur wrapper bêta peut réutiliser ce fichier avec un autre nom
                // de cache : il ne doit jamais purger le namespace de PLAY normal.
                const ownsNormalNamespace = OWN_SCOPE.pathname.toLowerCase() === '/play/' && CACHE_NAME.startsWith(CACHE_PREFIX);
                if (ownsNormalNamespace && (name.startsWith(CACHE_PREFIX) || await isProvenNormalLegacyCache(name))) {
                    try { await caches.delete(name); } catch (_) { /* activation non bloquée */ }
                }
            }));
            await self.clients.claim();
            // NE PAS naviguer automatiquement un client : son URL peut encore être
            // /play/ sans ?room= pendant la réservation ou la saisie du pseudo. Le
            // worker ne sait pas si cette fenêtre est réellement inactive. L'application
            // déjà chargée reste en mémoire ; la prochaine navigation utilisateur reçoit
            // le nouveau shell, conformément à la politique côté app.js.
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

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    if (!request.url.startsWith('http')) return;
    if (shouldNeverCache(request.url)) return; // laisse passer sans intercepter (voir ci-dessus)
    // La page d'administration et ses scripts ne doivent jamais être servis depuis le cache PWA.
    const requestUrl = new URL(request.url);
    // Une page PLAY contrôlée peut également demander un fichier d'un autre projet
    // du même domaine. Ne jamais le lire ni l'écrire dans notre cache.
    if (requestUrl.origin === OWN_SCOPE.origin && !isOwnScopeUrl(requestUrl.href)) return;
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
            const cache = await caches.open(CACHE_NAME);
            const cached = await cache.match(request, { ignoreSearch: isSameOrigin });
            if (cached) return cached;

            try {
                const response = await fetch(request);
                // Ne met en cache que les réponses exploitables : une réponse "opaque"
                // (requête cross-origin sans CORS, ex. Google Fonts) a status 0 mais reste
                // valide à mettre en cache ; une vraie erreur réseau lève une exception,
                // capturée plus bas.
                if (response && (response.ok || response.type === 'opaque')) {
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
