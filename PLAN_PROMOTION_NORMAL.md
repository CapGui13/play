# PLAY — audit de promotion V28, 29/12/2026

État vérifié : `CapGui13/play` main `129d7c82af59edfedff0b0a49965a4df96cc8b6b` ;
source PLAY2 V28 `b01a1f6d367c5beb61dfb95aa2a042d19c7d8d19`, wrapper play2 main
`6000a33bb1c029592cc98d1bd4756e17baed3307` (CI 52591004494, fichiers publics exacts).
Aucune fusion/promotion du normal autorisée. Seulement préparer une branche candidate.

## Diff réel

129 chemins diffèrent (8192 ajouts, 376 suppressions). Parmi eux la majorité des
nouveaux fichiers/poids sont CREOLE ; ne pas les transformer en chargement
supplémentaire en production. Deux tests uniquement présents sur normal :
`tests/cache-isolation-gate.js` et `tests/robot-resilience-gate.js` ; ne pas
les jeter automatiquement. Le second contrôle le correctif normal 8046d2d,
que V27 porte avec un nouveau gate ; adapter les assertions qui testent les
implémentations à la même garantie métier, garder la couverture originale.
Le premier est essentiel et complémentaire aux protections du wrapper.

### Règles à préserver

| Couverture | Normal | PLAY2 V28 | Promotion |
|---|---|---|---|
| Service worker | préfixe `play-normal-shell-`, nettoyage prouvé de cache historique, aucune navigation forcée, scope check à chaque lecture | wrapper bêta isole caches et JS ; source SW brut n'est pas le paquet normal | partir du SW normal, ajouter seulement ressources nécessaires ; conserver gate normal et stamping CI |
| Anciennes salles | `localStorage` sans préfixe ; snapshot historique SANS champ moteur : préférence précédente faisait foi | espace `PLAY-beta:v1:` isolé, moteur par salle épinglé, ancien fallback capturé | ne jamais copier l'espace bêta ; sauvegarder préférence normale antérieure avant nouveau défaut, pin Pons/SL à la création et au démarrage/reprise ; garder anciennes clés, rôles, historiques |
| BRL | SL non préchargé, chargement distant ; Pons par défaut | SL même origine + SHA vérifiée, IDB, préparation transparente, défaut SL | poids SL immuable, téléchargement ciblé ; Pons disponible et ancien choix préservé sur une reprise, pas de RL/Creole actif |
| UI | ancien libellé et 1SA faible visible ; écran allumé desktop et rangée enchères | libellé exact, menus 2 choix, 1SA faible masqué, écran/mobile, rangée, cadrage | conserver libellé, comportement interface et tests V24/25 ; aucun diagnostic de test direct sur normal |
| Alertes | absentes SL | alertes publiques exactes SL, 3888 assertions | rendre SL actif indépendamment du flag RL ; épingler moteur pour hôte/invité, préserver clic et undo |
| Robots | 8046d2d reprise explicite et délai | V27 généralise jeton, exact historique/précalcul | conserver garde normal ET tous les gates V27, 4 robots immédiats |
| Solo | `bridgeBidSoloV1:normal` | `bridgeBidSoloV1:beta`, mode local sans cloud | garder variante normal, aucune migration destructrice ; nouveau défaut SL seulement si aucun ancien jeu repris |
| P2P | secours automatique à 8 chiffres | V28 diagnostic opt-in sans réserver + secours auto | pas de paramètre diagnostic normal ; test physique de GC encore attendu ; ne pas simuler panne réelle |
| RKCB | quatre As | quatre As, recherche hors site | aucun pilote RKCB dans le paquet ; ne pas changer les accords sans preuve |

## Écarts critiques à éviter

- La fonction `stableBetaEnginesOnly()` réutilise le flag bêta à la fois pour le
  menu SL et pour le libellé de version / lien direct-test. Découpler menu stable
  de l'identité de version ; l'activation du menu sur normal ne doit **pas** activer
  le diagnostic direct-test ni écrire « Version PLAY 2 ».
- `localRoomEngineMetadata/restoreLocalRoomEngine` dépendent actuellement de
  `BRL_RL_BETA_BUILD`. Découpler l'épinglage local du droit d'activer RL.
  Le snapshot normal historique n'a pas d'engine ; ne pas inventer le moteur,
  utiliser la préférence historique capturée une seule fois (ancien comportement).
- `publicRobotAlert` et le dialogue utilisent également le flag RL pour activer
  les alertes SL ; il faut activer celles-ci de façon indépendante sans exposer
  RL/Creole. Ne pas importer aveuglément le libellé de convention Creole.
- `solo.html` de la source V28 est variante beta, et inclut `beta-storage.js`.
  Ne jamais le copier tel quel : conserver le namespace du solo normal et les
  sauvegardes. Pas de nouvel appel cloud ni de transfert de stockage.
- `.github/workflows/deploy.yml` normal est plus complet que celui de la source
  bêta ; garder ses gates (cache, réseau, stockage, statut, exports, etc.) et
  compléter seulement les tests/manifeste de poids SL vérifié. Aucun workflow net nouveau.
- Les moteurs archivés restent dans les branches/PLAY2, sans téléchargement ni
  module expérimental chargé pour une nouvelle salle normale. Pas de suppression
  destructrice de données. Le code `brl-keycard-experiment.js` est exclu du paquet.

## Recette requise avant demande de publication du normal

1. Construire depuis normal exact et delta V28, synthétiser les garde-fous
   ci-dessus ; garder URL, catalogue, normal historique, cache normal, backend et quotas.
2. Rejouer l'intégralité des gates du normal **et** V28 pertinents sur paquet exact
   (poids hashé). Deux navigateurs avec Pons/SL, mobiles/PC, invitation, changement de
   donne, undo/reprise, sauvegardes et récupération erreurs, quatre robots, alertes,
   différé Pons, PBN et deconnexion, mode solo, zéro appel de serveur inutile.
3. Recette de migration depuis les vrais snapshots précédents sur même origine
   (ancienne préférence Pons et SL, vieilles salles directes 8 chiffres, solo,
   sauvegarde et chat), et garde de non-interférence avec caches/stockage PLAY2.
4. Test physique P2P de GC encore demandé une fois via V28 ; pas de répétition
   des deux tests normaux déjà confirmés. Après résultat + code candidat validé,
   demander explicitement l'accord de GC pour NORMAL, puis vérifier déploiement.
