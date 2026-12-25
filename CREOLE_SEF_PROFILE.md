# Creole — profil français expérimental
État : règles isolées et recette de positions ; **pas encore un moteur d'enchères jouable, pas de branchement runtime, pas de publication.** Le profil Creole/GIB public reste intact.

## Accords retenus
- 1SA 15–17 : majeure cinquième régulière admise. Stayman 2♣ également utilisé pour invitation sans majeure quatrième. Avec les deux majeures quatrièmes, 2SA (15–16) ou 3♣ (17). Avec une seule majeure : 2♥/♠ ; sans majeure, 2♦. Après 2SA, une invitation à 8 H peut passer. Développements complets à formaliser, notamment 9 H et intérêt de chelem.
- Texas mineurs : 2♠ pour ♣, 2SA pour ♦ ; la première annonce intermédiaire est modulation positive, la rectification est neutre. Seuil précis de qualité du fit en attente. 3♣ Double Stayman : demande majeure cinquième ; 3♦ si aucune, puis majeure quatrième croisée du répondant. 3♦ bicolore mineur 5–5 forcing de manche. Chassé-croisé sur Stayman à reprendre avec les deux orientations du 5–4 et les fins de séquence à 3SA/4M.
- Défense Multi-Landy : 2♣ deux majeures, 2♦ une majeure avec passe/corrige, 2M cinq cartes et une mineure 4+, contre mineure 5+ et majeure quatrième. Une mineure unicolore ne se montre pas au palier de deux. Les décisions compétitives dépendent du jugement ; seuils, vulnérabilité, SA faible/réveil et réponses à préciser avant implémentation.
- 1M–1SA non forcing. 2SA fitté limite avec 3 ou 4 atouts ; soutien à saut 8–10 H et quatre atouts. Unité de points du 2SA, soutien fort à quatre atouts en attente. Développements SEF.
- Roudi 2♣ quelle que soit la mineure d'ouverture. Échelle des réponses et continuations à valider avec le standard.
- Ouvertures 2♣ fort indéterminé, 2♦ forcing de manche, 2M faible. Conserver jugement d'évaluation et critères de barrage ; ne pas transformer un 2♦ faible en 2♦ fort par simple substitution.
- Blackwood cinq clés 30/41 : 5♣ 0/3, 5♦ 1/4, 5♥ 2 sans D d'atout, 5♠ 2 avec D. La couleur d'atout doit être agréée. Les 4SA quantitatifs ne changent pas. Le cas de cinq clés, compétition et demande de dame/rois restent à préciser.

## Architecture de migration
1. Garder GIB/Creole original, local et serveur, comme référence. Le profil français est une option séparée en recette, même politique côté client avant choix du backend. La fonction de règles ne reçoit que la main du joueur et l'historique public, jamais les 4 mains.
2. Traiter les séquences conventionnelles comme des états complets (déclenchement, réponse, sens, continuations, sortie), pas comme un dictionnaire remplaçant seulement le dernier appel du réseau neuronal. Les significations changées ne doivent pas être envoyées telles quelles au modèle GIB avant de garantir la cohérence de l'historique.
3. En premier : tests déterministes 30/41 sur contextes de fit documentés ; quantitatif/interventions hors de portée. Stayman 4–4 et invitation simple, 1SA NF sur ouverture minimale régulière, Roudi sur positions étroites. Les fonctions retournent une proposition et l'état de continuation requis, ne modifient pas PLAY.
4. Compléter chaque arbre avec les réponses/développements validés ; rejouer les positions historiques, tester par orientation et seuils, puis dérouler des enchères intégrales avec et sans intervention sur un corpus distinct. Évaluer les contrats et scores en double mort en comparaison appariée, ne pas promouvoir le profil sur le seul nombre de règles.
5. Tests hôte live, reprise, local/serveur, et non-régression des autres moteurs ; publier seulement après accord.

## Recette initiale
`node tests/sef-conventions-initial.mjs`: 12 cas RKCB du dossier, 48 rotations, 10 autres positions documentées, 13 exclusions/contrôles et 40 000 couples main-atout aléatoires (comptage/encodage de clés, pas performance du moteur). Les règles n'ont pas encore été utilisées en partie, pas de résultat IMP revendiqué.
