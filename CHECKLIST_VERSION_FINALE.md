# PLAY — registre de convergence avant remplacement du normal

État 29/12/2026, distinction des deux produits : PLAY normal `129d7c82` ; PLAY2 V25 public `2a41635a` (source `151940d2`), alertes SL candidates. Le normal reste intact jusqu'à une validation explicite de la version finale. Aucun effacement de modèles, de données, de salles ni de sauvegardes. Une fonction conservée doit avoir un témoin de non-régression final, même si elle est déjà dans PLAY2. Ne pas fusionner aveuglément une branche divergente. Ne pas prétendre avoir testé les deux flux physiques si seuls les tests simulés ont été exécutés.

## Fonctions et correctifs à conserver

| Lot | Référence | État dans PLAY2 / preuve minimale de recette finale |
|---|---|---|
| Interface classique choisie par GC | V12 classique, V24 | Conservée ; vérifier PC/mobile, pas de réactivation involontaire du nouveau graphisme. |
| Moteurs proposés | V24, choix du 29/12 | Pons + BRL-SL (WBridge5), SL par défaut à chaque ouverture et création ; préserver les choix du salon. Masquer Creole/RL, conserver moteurs, poids, alertes et salles historiques épinglées. |
| Rapidité 4 robots/kibitz | `7eb51ee`, V18 | Déjà intégré ; tester enchères immédiates avant ouverture et changement de donne, avec BRL-SL et Pons. |
| Enchères et historique synchronisés | V23/V24 | Conserver légalité, propriétaire hôte, undo/reset, rotation, absence de double avance, sauvegarde exacte. |
| Alertes | V14/V23 | Modules Creole et RL conservés / non proposés. BRL-SL : étude indépendante et alertes candidates, voir AUDIT_BRL_SL_ALERTS.md. Les deux camps voient les alertes ; aucun accès privé. |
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
| Cadrage au changement de donne | V25 publique | Viser le liseré des mains, options accessibles en remontant, attendre texte visible sur petit iPhone, pas de scroll desktop. |
| Réservoir, Redis, Neon, Railway | API-gen correctifs sessions/réservoir, 27/12 | Contrôler budget, pas de nouvelle consommation payante, conservation des garde-fous et de la capacité ; ne pas déplacer la base sans preuve. |
| DDS, PAR et stock | normal `ea39da4`, socle commun | Vérifier éventuelles divergences restantes (scores/temps/PBN et par à la volée). Aucune migration du modèle sans preuve. |
| Différé | normal et bêta | PONS seulement avec robots côté serveur ; ne pas activer BRL en différé tant que non supporté. Conserver accès et historique. |

## Relecture exhaustive de l'historique PLAY (25–29 décembre, 18 h 29)

Relecture des 2 041 messages archivés 25–29 décembre, séquences PLAY et décisions prises ensuite, puis diff du code V25 exact contre normal 129d7c82. Écarts et garde-fous supplémentaires :

- Préchargement automatique dès l'accueil et pendant le salon demandé initialement pour Creole (#442–448, #536, #555–566). Vérifié : scheduleAutoLandingPreload appelle prepareAutoCache qui ne fait rien pour BRL-SL ; BRL-SL télécharge actuellement à la demande depuis raw GitHub, avec cache HTTP/SW et empreinte Git vérifiée. **Manque identifié** pour le nouveau défaut : chargement local automatique non bloquant sur accueil/salon, pas de téléchargement pour invité, garde réseau contraint, cache vérifié et stratégie de retry. Étudier un asset local immuable et cache durable, sans appel de calcul serveur ni surcoût. Ne pas réintroduire Creole serveur.
- Diagnostic (croix et Échap, #562, #572) et absence d'options techniques envahissantes : présents ; normal a toutefois PLAY_APP_BUILD, meta play-shell-build, marqueur de trace et gate cache-isolation absents de la source V25. **Reporter** ces marqueurs au paquet beta/final, sans forcer une navigation qui interromprait les enchères. Le cache V25 lui-même est unique et isolé.
- 1SA faible masqué mais conservé (#590), ancienne refonte refusée (#1136–1146), FSP invisible (#576) : exact dans code (flags false et menu Pons+SL), pas de réactivation.
- 4 robots immédiats (#1222–1252) : V18 intégré, test local kibbitz à refaire sur le moteur désormais par défaut, pas déduire d'un test BRL-RL seul.
- Alertes des deux camps (#1210) : l'implémentation actuelle Creole/RL reste disponible pour anciennes parties ; nouveau SL séparé et test rotations NS/EO. Blackwood aux clés demandé explicitement à 18h29 : chantier indépendant, jamais supposer que le réseau sait interpréter une réponse inédite. Les accords SEF spécifiques validés sur Creole restent archivés, ne pas les imposer arbitrairement à SL. Les gardes forcing RL jamais publiées ne sont pas des corrections à recopier.
- Correction réseau normal 8046d2d : diff confirme que la source V25 utilise encore Set/longueur du préfixe et peut substituer Passe en cas d'enchère illégale locale. **Priorité technique** : verrou par identité et signature d'historique, refus de réponse périmée, reprise d'erreur explicite et délai borné. Préserver le journal des anciens moteurs, pré-calcul et P2P.
- P2P secours physique : historique #1684 rapporte déjà création code à huit chiffres sur un iPhone ; cela ne prouve pas une partie complète à deux appareils en absence de stockage. Ne pas répéter les tests de reconnexion normale qui sont réussis. Vérifier en conditions directes, sans provoquer une panne ni dépasser quotas.
- Réservoir/disponibilité et usage sans surcoût (#156, #163, #170, #360, #1307–1308) : les correctifs Redis sont publiés. Garder les quotas/diagnostics et ne pas déplacer les bases par réflexe ; actions ponctuelles prévues et suivi Railway/Neon/Redis existant.
- Le passage final ne sera pas un remplacement de dossiers sans migration : conserver le namespace du normal, reprendre les protections du normal et les correctifs V24/V25. Tester les fonctions historiques (mains, avatars, chat, undo, rotations, export/import, indices, PAR/DD, mode différé Pons), que le diff montre largement communes. Ne jamais importer par glissement le code de test ou les flags Creole/RL.
 
## Publication finale

1. Vérifier les commits publics les plus récents et refaire un diff des chemins réellement exécutés (normal / beta / API), inventaire de tous les correctifs, résorption des écarts conservés, puis tests ciblés et une recette intégrale.
2. Matrice réelle PC/iPhone et PC/PC : création, invité, enchères, robots, changement de donne, interruption, reprise, PBN et sauvegardes. Le 29/12 GC confirme le test PC hôte / iPhone invité, coupure 15 s et reprise/recharge hôte « tout a l'air fonctionnel ». Ne pas confondre avec secours sans réservation serveur. GC confirme également le test inverse iPhone hôte / PC invité et reprise après arrière-plan le 29/12 18h19 ; pas de retest demandé pour cette couverture.
3. Vérifier aucune régression d'interface ni données historiques, pas de coût supplémentaire ; choisir un paquet de promotion du normal qui conserve son namespace ; ancien PLAY accessible en repli.
4. Approbation explicite de GC pour fusion et publication. Vérifier CI et fichiers publics, puis observation après publication ; arrêter ou proposer rollback si problème.

## Candidat V26 : alertes SL, préparation et diagnostic de version (29/12)
- Préchargement local BRL-SL automatique dès l'accueil et pendant le salon pour l'hôte potentiel, pas pour l'invité, Pons, robots Passe seuls, écran masqué ni réseau contraint. 14,7 Mo immuables sous l'origine PLAY2, SHA-256 exacte, cache IndexedDB dédié (indépendant du RL et du cache SW). Prêt au rechargement sans redemander les poids. Le téléchargement explicitement demandé reste possible en réseau contraint. Erreur optionnelle relançable, retry automatique temporisé, aucun appel serveur de calcul.
- Diagnostic version de page/code dans les deux rapports locaux, marqueur trace, cache distinct V26. Affiche un désaccord au lieu de recharger brutalement une partie.
- Recette Chromium : 18 contrôles réels du chargement, relecture IDB, corruption des données/rejet/retentative, garde invité/Pons/réseau et diagnostic ; huit alertes réelles avec poids SL, deux camps, undo. Autres gates historiques, cache, menus, mobile, Creole/RL et Solo réussis ; 3 888 assertions SL.
- Blackwood aux clés **non livré** : le prototype reste à part sur la branche research/brl-sl-rkcb-natural-audit, les alertes décrivent le comportement actuel aux As sur la séquence mesurée. Ne pas importer le pilote dans la distribution.
- Reste convergence reprise d'erreur robot 8046d2d, secours direct physique sans serveur, recette et promotion finale.

## Candidat V27 : reprise explicite après erreur robot
Port du correctif normal 8046d2d pour PLAY2 sans écraser Creole/SEF ni le précalcul.
- Verrou unique par donne et jeton, contexte public exact de l'historique, identité
  de la partie, rôle, configuration, identité de la donne et signature locale.
  Même longueur après undo ou remplacement de donne ne suffit plus.
- Décision bornée à 60 s ; une réponse tardive est jetée. Le coordinateur SEF reçoit
  également une fonction de validité pendant son travail. Aucun appel fantôme en
  arrière-plan, aucun Passe substitué après erreur/malformed, seul le mode explicite
  « passe en boucle » peut générer un Passe de ce type.
- Bouton Réessayer visible, uniquement pour une erreur du contexte courant.
  La préparation 4 robots continue les autres donnes même si une donne échoue ;
  celle-ci reste incomplète jusqu'au nouvel essai. Remote CREOLE et son retry
  existant conservés, journal et cadence locale/distance testés.
- Gate nouveau : doublons, malformed/illégal, réponse tardive, timeout avec retry,
  undo même longueur, changement rôle/moteur/donne, échec arrière-plan, invité.
  Recette Chromium réelle : simulation d'une annonce invalide BRL-SL, aucune
  annonce diffusée (2 clients), aucun retry automatique, bouton réessayer visible
  et reprise du vrai modèle, partie terminée et reprise du host ; transport P2P
  simulé, aucun appel cloud hors deux réservations 503 simulées.
- 4 robots : Pons, SL et RL, 1/8/20/100 donnes, ancien comportement immédiat préservé ;
  4 robots Creole cadence et pré-calcul historique conservés.
- Reste : Blackwood aux clés séparé, test secours physique sans serveur et recette
  de promotion sur PLAY normal. Aucune publication automatique.

### V28 — Recette physique du secours direct, sans provoquer de panne

- Lien de test opt-in PLAY2 : `?direct-test=1`, hors tout lien de salle.
  Le bouton indique explicitement « Créer une partie directe (test) » et la
  sauvegarde locale sans cloud. Le même chemin à huit chiffres, le même namespace
  et la même configuration ICE que le secours automatique sont utilisés, sans
  appeler la réservation ni le stockage. Le paramètre est retiré du lien invité
  et de l'adresse après création. Une URL normale ne change rien au comportement.
- Aucun contournement d'un refus cloud : le chemin automatique continue de refuser
  403, 429 et saturation de capacité ; le diagnostic choisit dès le départ une
  salle locale sans ressources cloud. Connexion Internet et signalisation requises.
- Trois parcours Chromium 2 contextes vérifiés : test explicitement demandé en
  bêta (0 appels API), secours automatique en bêta (deux 503 simulés, aucun autre
  appel API), et paramètre ignoré en version normale (deux 503 simulés, interface
  normale). Enchères avec deux vrais robots SL dans les deux parcours bêta,
  synchronisation, génération et relecture/reprise hôte. Zéro erreur JS.
- Deux échanges SDP offer/answer avec PeerJS 1.5.4 et RTC natif sur signalisation
  locale ; réserve 0 en test, 1 en fallback simulé. La livraison sur DataChannel
  n'est pas prouvée dans le conteneur. Tests historiques, alertes SL/RL, garde
  robot et régression passés. La validation finale PC/iPhone sur réseau réel
  demeure à faire ; aucune panne réelle/ressource Redis déclenchée.
- L'autorisation publiée par GC le 29/12 à 19h32 couvre PLAY2 vérifiée uniquement ;
  le normal et les services restent soumis à sa validation. Aucun changement de
  moteur ni de règles de jeu, aucune publication normal.
- La première CI V28 a correctement bloqué la publication : le test unitaire
  Short NT extrait seulement le préambule de uiCreateRoom, il faut lui fournir
  le nouveau helper de diagnostic ; deux autres gates vérifiaient l'ancien nom
  de cache en dur. Mise à jour des trois fixtures, avec contrôle du paramètre
  normal/β/room/0. Toute la suite de vérification du workflow a été rejouée
  localement, jusqu'au contrôle de l'artefact packagé, et passe. Aucun runtime
  n'a été changé pour corriger cette CI.
