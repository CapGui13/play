# PAR statistique — cache des inférences publiques identiques (2026-12-30)

Base : main 0ec7d0e, après accélération DDS exacte et diagnostic compact.

## Modification
Pendant le PAR statistique, les fonctions de rendu et de planification demandaient plusieurs centaines de fois les mêmes contraintes publiques à PONS. Ce changement mémorise le dernier jeu de contraintes réussi par objet donne (WeakMap), en comparant exactement donneur, vulnérabilité, historique public brut et identité des fonctions du moteur/convertisseur. L'informativité reste évaluée séparément pour NS/EO. Aucune main n'est lue ou ajoutée à cette clé. Une inférence indisponible, nulle ou en erreur n'est pas mémorisée ; le cache est effacé au renouvellement du pipeline. Aucune modification du moteur d'enchères, du solveur DDS, du sampler, des règles, de l'API, des seuils ni du rendu.

## A/B avec la vraie interface
Deux onglets de PLAY (hôte bureau, invité viewport mobile), transport direct fixture local (PeerJS simulé, pas de serveur ni de Redis). Donne et auction stabilisées, sans substituer les résultats. Même machine, passages séquentiels, temps entre dernier Passe et toutes les valeurs finales visibles ; valeurs exactes de comparaison : snapshot, DD table, PAR et texte du résultat côté hôte, snapshot et DD/PAR identiques côté invité.

| Donne / enchère | Avant | Après | Inférences PONS avant → après | Résultats |
|---|---:|---:|---:|---|
| 20261231, 1SA P P P | 5,469 s | 2,857 s (-47,8 %) | 1051 → 4 | identiques |
| 20261230, 1T P P P | 1,381 s | 1,258 s (-8,9 %) | 117 → 3 | identiques |

Temps CPU cumulatif instrumenté du conditionnement : 1099,1 → 360,9 ms et 643,6 → 422,1 ms. Ces mesures locales portent seulement sur deux recettes ; pas une promesse de vitesse universelle. Le coût d'une nouvelle séquence d'enchères légitime demeure.

Repli forcé par 404 de la nouvelle WASM, première donne : 5,315 s, anciennes JS/WASM effectivement chargées, mêmes DD/PAR/snapshot/texte, 0 erreur JS. Hôte iPhone émulé (Chromium, 390×844, UA iPhone, un Worker DDS) et invité desktop, première donne : 12,235 s, 313 tâches DDS terminées, aucune en échec, mêmes résultats. Ni Safari véritable ni iPhone physique testés. Transport PeerJS réel et cloud réel non sollicités.

## Tests locaux
- tests/stat-par-public-hull-cache.cjs : 1200 comparaisons exactes vs fonction de référence non cachée (deux camps), invalidation par changements de séquence/retour, donneur, vulnérabilité, fonctions, moteur, absence de main cachée, erreurs/null et chargement.
- regression-gate.js, deal-pool-gate.js, pons-public-forcing.cjs, direct-fallback-gate.cjs, audit-lot3-gate.js : PASS.
- A/B et repli via tests/direct-fallback-browser.cjs (l'instrumentation est volontairement optionnelle).

Exemple de commande : `PLAY_TEST_DDS_PROOF=1 PLAY_TEST_DDS_PROFILE=1 PLAY_TEST_DDS_PONS=1 PLAY_TEST_DDS_SEED=20261231 PLAY_TEST_DDS_CONTRACT=1NT PLAY_TEST_MOBILE=1 PW_EXECUTABLE=/path/chromium node tests/direct-fallback-browser.cjs`. Ajouter `PLAY_TEST_DDS_FALLBACK=1` pour le repli, ou remplacer MOBILE par `PLAY_TEST_MOBILE_HOST=1 PLAY_TEST_IPHONE_UA=1` pour hôte mobile.

## Test iPhone réel (à faire après publication approuvée)
1. Safari sur iPhone, ouvrir/recharger PLAY ; créer une salle sur l'iPhone et rejoindre depuis le PC.
2. Générer une donne dans la salle test. Faire 1SA–Passe–Passe–Passe, relever le temps du dernier Passe jusqu'aux pourcentages complets. Les mêmes valeurs doivent apparaître sur PC et iPhone, sans erreur ni chargement infini.
3. Passer brièvement en arrière-plan sur l'iPhone, revenir dans PLAY. La salle et les valeurs doivent être restaurées ; passer à la donne suivante et refaire un test. Tester l'iPhone en invité dans une salle hôte PC si possible.
