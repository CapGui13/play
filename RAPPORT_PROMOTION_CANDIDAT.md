# PLAY normal — candidat de convergence V28 (29/12/2026, 21h)

**Candidat uniquement, pas de fusion ni publication.** Base normal
`129d7c82af59edfedff0b0a49965a4df96cc8b6b` ; source stable PLAY2 V28
`b01a1f6d367c5beb61dfb95aa2a042d19c7d8d19`. Le wrapper PLAY2 public reste inchangé
(`6000a33b`). Prérequis : test physique du secours direct, puis autorisation
explicite pour le normal, laquelle n'est pas couverte par l'autorisation PLAY2.

## Port réalisé

- Moteur nouveau par défaut à chaque ouverture et création : **BRL-SL (WBridge5)**.
  Pons disponible et choix du salon transmissible. Aucun Creole/RL sélectionnable,
  aucun modèle RL/Creole ni recherche Blackwood dans l'artefact normal. Les
  moteurs expérimentaux restent archivés sur leurs branches et dans PLAY2.
- Préparation transparente du poids SL 14,7 Mo même origine, SHA-256 exacte,
  IDB normal distinct de PLAY2, requêtes optionnelles évitées sur invité, Pons,
  réseau contraint et onglet masqué ; cache vérifié, corruption/refus/retry.
- Alertes publiques empiriques SL, deux camps, bouton A, fermeture/undo, pas
  de prétention à un accord garanti. Le Blackwood actuel reste aux As, le pilote
  RKCB n'est pas publié. Creole/RL déclarations non exposées sur le normal.
- 4 robots locaux : préparation immédiate de la première donne et des suivantes,
  moteur réellement sélectionné, aucun appel serveur spéculatif. En mode mixte,
  cadence visible et pré-calcul historique conservés. Reprise d'erreur V27 : aucune
  enchère de substitution, délai, jeton, retry explicite, anciennes décisions jetées.
- Mobile : ligne suivante du relevé, écran allumé par défaut (désactivation
  manuelle préservée), invisible sur desktop, cadrage au changement de donne,
  bordures et animations, interface classique. 1SA faible masqué, code conservé.
- Conservation du SW normal, scope et préfixe, aucune navigation forcée,
  version de page/code cohérente, anciennes caches d'autres apps intactes.
  Nouveau modèle absent du pré-cache obligatoire. Le diagnostic direct-test
  V28 reste exclusivement PLAY2 même si le menu stable est activé en normal.
- Stockage normal conservé, aucun préfixe bêta importé. Épinglage Pons/SL dans
  nouveaux snapshots, capture de préférence historique pour anciens non tagués
  (ancien comportement), différé historique Pons, solo normal même clé de save,
  ancien moteur restauré et nouveau défaut seulement pour nouvelle partie.
- Workflow normal d'origine préservé, ajout des gates stables et vérification
  SHA du poids local. Aucun nouveau workflow ni déclencheur, aucune donnée
  de donne/archives supprimée. Le gate robot normal est conservé comme entrée
  et appelle la recette V27 enrichie des tests d'arrière-plan/ancienne room et
  PBN borné ; ses anciens tests exigeant l'abandon de toute passe à la première
  erreur sont remplacés par des assertions plus fortes de continuation des
  autres donnes et de reprise explicite de la donne échouée.

## Recette locale effectuée sur artefact normal simulé

- **30 commandes de gates** du workflow normal (incluant nouvelles) : 30/30,
  plus gates artefact, solo, convergence normal. Cache-isolation 57 assertions ;
  3 888 assertions alertes SL, 192 rangée d'enchères, 24 écran allumé, 4 robots
  Pons/SL 1/8/20/100 et chemins mixte/ancien/défaut/échec. Aucune GitHub Action
  exécutée sur la branche candidate.
- Chromium 158, 18 contrôles de préparation du vrai poids SL (hash exact),
  et 8 vrais dialogues d'alerte (4 types × 2 camps) avec undo, zéro requête
  externe. Le package normal ne contient ni poids RL, ni ONNX Creole, ni
  module expérimental RKCB ; CSP sans Railway.
- Deux contextes Chromium indépendants, transport simulé, hôte et invité mobile,
  deux vrais robots SL : enchère malformée injectée, pas de diffusion, pas de
  retry automatique, bouton Réessayer, même historique sur hôte/invité, recharge
  hôte. Paramètre de diagnostic opt-in ignoré en normal, secours automatique
  conserve la réservation 503 simulée (2 requêtes, aucune autre API).
- Deuxième parcours à 375×627 avec écran allumé, changement de donne : liseré des
  mains à 4,20 px, options au-dessus (-1,80 px), indicateur de tour fini à
  580,20 px, pas de déplacement desktop. 2 contextes, vrais robots SL.
- **Migration réelle de l'ancien normal** : deux salles historiques non
  étiquetées créées avec le code exact 129d7c82, préférence Pons et SL, enchères
  et sauvegardes. Remplacement du paquet sur la même origine, recharge hôte,
  ancien invité en parallèle, moteur historique identique, tag de moteur
  restauré, mêmes donnes/historiques, même code. Transport simulé : ne pas
  confondre avec la validation physique en attente.
- **Solo historique Pons et SL** : ancien normal sur la même origine, partie
  en mode Passe, remplacement du paquet, conservation de la sauvegarde, du jeu
  et du moteur, nouveau défaut BRL-SL avant reprise, sentinel bêta intact ;
  pagehide peut actualiser uniquement savedAt/rév., contenu identique. Aucune
  requête externe ni cloud.

Encore à vérifier avant promotion : retour du test physique direct de GC PC/iPhone
(lien V28 déjà donné) ; paire de tests normaux cloud validée précédemment dans
PLAY2, non provoquée à nouveau pour épargner Redis. L'artefact local est stampé
avec marqueur de test ; une fois code sauvegardé, construire la révision Git exacte
et rejouer les contrôles d'identité puis conserver la branche non fusionnée.
