# PLAY — accélération exacte des pourcentages de fin de donne

Candidat isolé du main `28bab268ab3b2f7e9a5bc384dee47673495e3522`. Aucune publication ou modification des règles d'enchères, de PONS, BRL-SL, de l'échantillonnage, du PAR, du scoring, du stockage ou du scheduler.

## Changement

Le Worker de PLAY faisait calculer au DDS toutes les entames possibles (SolveBoard, `target=-1, solutions=3`) puis leur maximum du côté défense. Pour une cellule (% du contrat), une seule entame optimale et son score suffisent : la même API DDS documente `target=-1, solutions=1` comme le maximum exact. Le mode 1 impose un score effectif même lorsqu'une seule classe de cartes est possible. Le nouveau point C++ renvoie ce maximum, et le JS conserve `13 - score`. Le moteur amont est inchangé ; les tables complètes et l'ancienne API d'analyse des entames restent disponibles.

- Source amont : https://github.com/dds-bridge/dds/tree/70e33a4bb63214cda40b7471a214c5ea07b47662
- Emscripten 5.0.7 (263db4cffa6f9fc2ec514a70abac81362ea41849), mono-thread, 64 Mio initiaux, mémoire dynamique, pile 8 Mio comme dans le build historique PONS-DDS-BUILD.
- Reproduction : `bash tests/dds-build/build-contract-fast.sh /path/to/clean/upstream` avec l'emsdk actif. Aucun téléchargement ni facturation dans le script ; installer l'emsdk et récupérer le checkout avant.
- Ancienne paire JS/WASM conservée byte pour byte pour les anciens clients et le repli si un fichier nouveau est indisponible. Nouvelle paire versionnée `dds_web_contract_v1.*` chargée seule à la demande ; un cache HTTP ancien ne peut pas mélanger les deux générations. Gate d'artefact : les deux fichiers doivent porter exactement leurs empreintes prévues. En régime normal, la paire chargée passe de 627 008 à environ 398 000 octets, sans préchargement supplémentaire.

## Mesures

Banc Node/WASM intercalé A/B : 8 donnes du catalogue RDM100 + 22 donnes générées déterministement, 5 dénominations × 4 déclarants pour chaque donne.

| Mesure (cumul local) | Ancien DDS | Candidat |
|---|---:|---:|
| 600 cellules contrat | 53,23 s | 21,79 s |
| 30 tables DD complètes | 11,22 s | 10,99 s |

**−59,1 % de temps de calcul des cellules (2,44×), 600/600 valeurs identiques** entre ancien SolveBoard, nouvelle API et ancienne table DD ; 30/30 tables DD identiques. Les valeurs 0/13, la chicane et les erreurs d'arguments font aussi l'objet d'un contrôle. Les 600 cellules ne reproduisent pas littéralement le corpus du prototype du 23 décembre, non retrouvé dans ce checkout.

Vrai PLAY normal, deux contextes Chromium indépendants, UI génération/création/jeu de l'enchère, secours direct via bus PeerJS **simulé localement**, candidat WASM **réel**, mêmes graines et enchères publiques dans les deux versions. Comparaison exacte jusqu'aux pourcentages affichés, au nombre d'échantillons, au PAR et au snapshot transmis aux invités.

| Donne / enchère | Ancien après dernier Passe | Candidat | Résultat |
|---|---:|---:|---|
| 20261230 / 1♣ suivi de 3 Passe | 2,28 s | 1,23 s | 2 objectifs à 24/72 tirages, identiques |
| 20261231 / 1SA suivi de 3 Passe | 6,67 s | 2,26 s | 5 objectifs à 24/72 tirages, identiques |
| 20261231 / 1SA, PONS chargé (identité du plan sémantique préservée; ce test ne distingue pas un éventuel fallback RAW) | 6,23 s | 3,72 s | 5 objectifs et tables/PAR identiques |
| 20261230 / simulation WASM nouveau en HTTP 404 | 2,28 s | 2,46 s | ancien module chargé et résultats parfaitement identiques |

Il ne s'agit pas d'une promesse de gain sur chaque machine ; le débit, la préchauffe, le nombre de contrats à calculer, les échantillons adaptatifs, le navigateur, le nombre de cœurs et le stock serveur conditionnent ce délai. Pas de test iPhone physique, Safari, réseau réel ou Pages en production avant validation. Pas d'appel au moteur DDS distant ni de service payant.

## Tests

- `node tests/dds-contract-fast.cjs` : corpus C++/WASM réel, sans mock.
- `PW_EXECUTABLE=/path/chromium PLAY_TEST_DDS_PROOF=1 node tests/direct-fallback-browser.cjs` : vraie application avec mode de preuve déterministe ; `PLAY_TEST_DDS_LEGACY_WORKER` reçoit le Worker ancien extrait de la base exacte via `git show 28bab268:dds/local-dds-worker.js`, `PLAY_TEST_DDS_SEED=20261231 PLAY_TEST_DDS_CONTRACT=1NT` seconde donne ; `PLAY_TEST_DDS_PONS=1` charge PONS ; `PLAY_TEST_DDS_FALLBACK=1` simule le 404.
- Test navigateur direct habituel PASS sans le mode de preuve (reconnexion et reprise incluses).
- Gates R133 et courante, cache isolation 57 assertions, deal-pool/overlap/scheduler, PAR manuel, stress R145 50 000 cas, artefact Pages local : PASS.
- Trois anciennes gates R143.4/R144/R145 hors workflow actif échouent déjà sur la base historique inchangée (garde PONS statique, nom du cache, hash d'index). Elles ne sont pas modifiées pour maquiller ce fait.
- Smoke DDS web amont, syntaxe JS, scripts, empreintes et absence de modification moteur d'enchères.

**En attente de validation pour fusion/publication.**
