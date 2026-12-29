# PLAY — registre de convergence avant remplacement du normal

État 29/12/2026, distinction des deux produits : PLAY normal `129d7c82` ; PLAY2 V24 public `ae856e5f` (source `a67fa477`), candidat V25 cadrage mobile. Le normal reste intact jusqu'à une validation explicite de la version finale. Aucun effacement de modèles, de données, de salles ni de sauvegardes. Une fonction conservée doit avoir un témoin de non-régression final, même si elle est déjà dans PLAY2. Ne pas fusionner aveuglément une branche divergente. Ne pas prétendre avoir testé les deux flux physiques si seuls les tests simulés ont été exécutés.

## Fonctions et correctifs à conserver

| Lot | Référence | État dans PLAY2 / preuve minimale de recette finale |
|---|---|---|
| Interface classique choisie par GC | V12 classique, V24 | Conservée ; vérifier PC/mobile, pas de réactivation involontaire du nouveau graphisme. |
| Moteurs proposés | V24, choix du 29/12 | Pons + BRL-SL (WBridge5), SL par défaut à chaque ouverture et création ; préserver les choix du salon. Masquer Creole/RL, conserver moteurs, poids, alertes et salles historiques épinglées. |
| Rapidité 4 robots/kibitz | `7eb51ee`, V18 | Déjà intégré ; tester enchères immédiates avant ouverture et changement de donne, avec BRL-SL et Pons. |
| Enchères et historique synchronisés | V23/V24 | Conserver légalité, propriétaire hôte, undo/reset, rotation, absence de double avance, sauvegarde exacte. |
| Alertes | V14/V23 | Modules Creole et RL conservés / non proposés. Ne pas annoncer d'accord BRL-SL non attesté ; si alertes SL, dériver et tester séparément chaque convention. |
| Réservation idempotente et démarrage | normal `e0330c1`, `151c979` ; V23 | Intégré : même jeton sur retry, pas de double allocation, TURN/signalisation parallèles. |
| Reprise invité et délai de connexion | `1d0e30b`, `767daab` ; V23 | Intégré : 45/61 assertions et test utilisateur PC/iPhone le 29/12 ; tester inverse, iPhone hôte. |
| Évitement boucle de sauvegarde | normal `f696973`, beta `45b9b4e` ; V19+ | Intégré ; 32 assertions, vérifier que les sauvegardes identiques ne consomment pas le quota. |
| Secours direct P2P | normal `21f0044`, beta `1477f12` | V22/V23/V24 : 2 contextes navigateur et vrai SL avec transport simulé, deux réservations V2 503 puis zéro appel API ; vraie connexion physique hors serveur encore à confirmer. Respecter quota et refus d'accès. |
| PBN, réservations, délais | normal `8046d2d` ; V23 | Import borné déjà intégré ; **reste** reprise explicite d'erreur robot/garde des résultats périmés et absence de Passe fictif. |
| Cache et identité | normal `40e7e1f`, `7b30a87`; V23/V24 | Cache distinct beta, migration adresse /PLAY-beta/ vers /play2/ et anciens liens vérifiés. **Avant promotion** : version/diagnostic normal, namespaces, reprise anciennes URLs et sauvegardes, règles de rafraîchissement. |
| Mode secours Solo | normal `f305306`, `36780e2` ; bêta `b522305`, `ca3862d` | Préserver comme dernier recours, pas de confusion avec multijoueur ni migration destructive ; test création, export PBN, reprise. |
| Ergonomie mobile et clignotement | normal `068cb73`, beta `7bb100c` ; V24 | Mobile pavé, étiquette et colonne du joueur, bordures saccadées corrigées ; tester sur appareils physiques. |
| Rangée d'enchères | V24 | 192 assertions : prochain tour affiché avant l'enchère, aucune ligne inutile après fin. |
| Écran allumé | V24 | Mobile/tablette activé par défaut, désactivation manuelle conservée, aucun verrou sur PC, reprise au retour si autorisée. |
| Cadrage au changement de donne | candidat V25 | Viser le liseré des mains, options accessibles en remontant, attendre texte visible sur petit iPhone, pas de scroll desktop. |
| Réservoir, Redis, Neon, Railway | API-gen correctifs sessions/réservoir, 27/12 | Contrôler budget, pas de nouvelle consommation payante, conservation des garde-fous et de la capacité ; ne pas déplacer la base sans preuve. |
| DDS, PAR et stock | normal `ea39da4`, socle commun | Vérifier éventuelles divergences restantes (scores/temps/PBN et par à la volée). Aucune migration du modèle sans preuve. |
| Différé | normal et bêta | PONS seulement avec robots côté serveur ; ne pas activer BRL en différé tant que non supporté. Conserver accès et historique. |

## Publication finale

1. Vérifier les commits publics les plus récents et refaire un diff des chemins réellement exécutés (normal / beta / API), inventaire de tous les correctifs, résorption des écarts conservés, puis tests ciblés et une recette intégrale.
2. Matrice réelle PC/iPhone et PC/PC : création, invité, enchères, robots, changement de donne, interruption, reprise, PBN et sauvegardes. Le 29/12 GC confirme le test PC hôte / iPhone invité, coupure 15 s et reprise/recharge hôte « tout a l'air fonctionnel ». Ne pas confondre avec secours sans réservation serveur. Inverse iPhone hôte demandé.
3. Vérifier aucune régression d'interface ni données historiques, pas de coût supplémentaire ; choisir un paquet de promotion du normal qui conserve son namespace ; ancien PLAY accessible en repli.
4. Approbation explicite de GC pour fusion et publication. Vérifier CI et fichiers publics, puis observation après publication ; arrêter ou proposer rollback si problème.
