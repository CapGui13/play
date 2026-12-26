# PLAY — matrice de compatibilité des enchères Creole / profil français GC

État arrêté à V14, 26 décembre. **Inventaire de contrôle étendu, pas certificat exhaustif.** Les accords personnels GC priment le SEF générique. La documentation du robot BBO décrit GIB historique ; Creole est un réseau entraîné à reproduire son système, pas le moteur GIB ni une convention card garantie. Un accord écrit ne prouve donc pas le comportement du modèle. Chaque entrée doit recevoir des positions légales variées, des continuations et une recette en enchères complètes avant d'être dite validée.

## Légende
- **OK ciblé** : comportement précis testé, pas validation de la famille entière.
- **P** : correction expérimentale ou équivalence seulement partielle.
- **D** : différence documentée et/ou constatée entre le système natif et la cible, à corriger ou accepter explicitement.
- **À** : domaine non testé, traitement incertain ou arbitrage requis ; aucune convention inventée.
- **Natif à conserver** : choix explicite GC, mais sous réserve des limites observées du modèle.

Références : **GC** = dossier d'arbitrage annoté et précisions des 25–26/12 ; **G** = [BBO, GIB System Notes](https://www.bridgebase.com/doc/gib_system_notes.php) ; **S24** = [modifications SEF 2024](https://gradignanbordeaux.club.ffbridge.fr/document-download/65ef0cdd4f7bb_SEF2024modifications.pdf) / [présentation des changements](https://as-de-luz.club.ffbridge.fr/document-download/66ebf17511bd8_SEF2024Changements.pdf) ; **S** = [FFB, cours et séquences](https://cdn.ffbridge.fr/cms/default/0001/08/e59ea4330e7ca327d0a950ee3adaa3528f173607.pdf) ; **F** = [fiche club FFB, fit majeur](https://bridgeclubnarbonne.club.ffbridge.fr/en-savoir-plus/le-fit-majeur-du-repondant-108555) ; **Dru** = [fiche club FFB, Drury](https://alenconbridge.club.ffbridge.fr/en-savoir-plus/2-trefle-drury-112004) ; **Rub** = [fiche club FFB, Rubensohl](https://alenconbridge.club.ffbridge.fr/en-savoir-plus/roudi-rubenshol-112038). Ces ressources secondaires de club servent de repères, pas d'arbitrage automatique.

## 1. Ouvertures et réponses de base

| ID | Situation | Cible / hypothèse à vérifier | Différence ou risque | État, prochaine vérification |
|---|---|---|---|---|
| O01 | 1♣/1♦, choix mineures égales | meilleure mineure (GC, S) | G : préférence ♦ sur 4–4 ; traitement 3–3 et 4–4 à comparer | À : cas 3–3, 4–4, 5–5, 4432, choix 1♣ avec 5♣/4♦ |
| O02 | 1♥/1♠, ouverture naturelle | majeure 5e | G naturel 5 cartes usuel ; 5–5 noir et positions tardives peuvent différer | À : 5–5, 6–5, 3e/4e position, minima |
| O03 | 1SA 15–17 réguliers, M5 | GC : majeure 5e admise | G peut revaloriser 17 H avec M5 | P : cas 16/17, 5422, 6322, points limites ; ne pas assimiler toute M5 à 1SA |
| O04 | 2SA régulier | 20–21 H (GC) | G annoncé compatible ; 20–21 contrôle 50/50 | OK ciblé : 5e majeure/qualité ; suites distinctes SA |
| O05 | 2♣ fort, ouverture | GC : bloc natif retenu | G/Creole 2♣ fort, 22+ H essentiellement | Natif à conserver ; vérifier irréguliers 9/10 levées, exceptions 1M |
| O06 | 2♣ réponses d'attente et positives | bloc natif retenu ; GC préfère redemande 3SA forte | 2♦ d'attente, 2SA positif observé ≥8 H, réponses à couleur variables | P : carte d'accords exacte, suites après positive et intervention |
| O07 | 2♦ d'ouverture | ancien FM abandonné ; naturel faible confirmé GC 01h01 | FM incompatible avec réseau (0/50 ≥24 H ouvrent 2♦ sur les 33 profils) | D corrigé au niveau du choix de bloc ; 2♦ faible confirmé ; détails des réponses et critères à préciser |
| O08 | 2♥/2♠ faibles | faibles naturels, seuils et discipline GC | G faibles naturels, sens général proche | À : vulnérabilité, positions, longueur, qualité, 2SA interrogatif |
| O09 | 3X et reprises | barrages naturels disciplinés | G peut utiliser évaluation/vulnérabilité différente | À : règle de 2/3/4, 6–7 cartes, réponses à barrage, contrôle adverse |
| O10 | 3SA direct | 3SA forte native redirigée via 2♣ ; Gambling confirmé GC 01h01 | G ne joue pas Gambling ; Creole 25–26 réguliers observés | OK ciblé pour routage (150 fortes +198 IMP, 50 contrôle 0) ; Gambling : V16 expérimental, entrée et réponses simples ; concurrence/chelem non couverts |
| O11 | 4X, 4SA et Namyats | ouverture naturelle/barrage ? | G non Namyats ; cible pas confirmée | À : ne rien introduire sans choix GC |
| O12 | réponses 1♣/1♦ à 1SA / 2SA / 3SA | zones naturelles SEF, Walsh éventuel | G a ranges spécifiques ; données insuffisantes | À : exactes plages sans M4, priorité ♦/M, forcing |
| O13 | soutiens mineurs | simples et à saut, préférence SEF | G mineures inversées, divergence importante possible | D à arbitrer : 1m–2m, 1m–3m, fit 4/5 cartes, compétitives |
| O14 | réponses à saut nouvelles couleurs | zones fortes/faibles/intermédiaires SEF exactes | G jump shift Soloway (fort) ou invitation selon palier ; main passée fit-jump | D/À : signification exacte pour chaque palier et main passée |

## 2. Fits majeurs et développements naturels

| ID | Situation | Cible GC / repère | Risque | État |
|---|---|---|---|---|
| M01 | 1M–1SA | non forcing (GC) | G forcing ; modèle peut inventer une mineure | P : pass minimum régulier testé ; 14 H et qualité latérale sous jugement, redemandes restantes |
| M02 | 1M–2M | soutien simple | G range voisin mais échelle de points différente | À : seuil 6–10, 3/4/5 atouts, vulnérabilité |
| M03 | 1M–2SA | précisément 11–12 HLD, 3 atouts (GC) | Jacoby forcing de manche natif | P : déclenchement et stop/acceptation dans plages claires ; 15 HLD et mains fortes sans 4e couleur |
| M04 | 1M–3M direct | exactement 4 atouts, 11–12 HLD (GC) | plafond/longueur G à confirmer | P : déclenchement et bornes simples ; plus de 4 atouts non couvert |
| M05 | 1M–3SA fitté | dans certains cours SEF 4 atouts, main 13–15 HLD sans courte (**pas un accord GC adopté**) | ambiguïté 3SA naturel / fit ; GC préfère changement de couleur FM sauf splinter | À : ne jamais introduire 3SA fitté sans validation |
| M06 | fit FM différé | changement couleur puis 4M 13–15 HLD ou 3M 16+, ajuster si ouvreur fort (GC) | G 2/1 GF souvent différent, soutiens et niveaux forts | P : premier cycle non contesté ; redemande de l'ouvreur et contrôles doivent être cohérents |
| M07 | 2♣ poubelle | GF sans couleur naturelle valable ; possible doubleton (GC) | G naturel et représentation du fit latent | P : initiation/quelques suites ; après bicolore et répétition, ambiguïtés |
| M08 | splinter direct | conserver splinter natif s'il satisfait fit et courte/zone GC | shortness et HLD : différences de seuil | OK ciblé pour cas natif validé ; ne force pas tous les splinters possibles |
| M09 | 1M–2M–2SA | essai général selon repère de cours GC, à confirmer pour PLAY | G deux types d'essais, 2SA peut être courtier/longueur | D/À : demander accord après vérification ; ne pas interpréter séquence brute |
| M10 | 1M–2M–3M | barrage dans repère GC | G peut traiter comme essai force générale | D/À : séquence sentinelle importante (fit déjà trouvé) |
| M11 | 1M–2M–3X | essais à la couleur selon repère GC | G essais courts et longs, relais spécifiques | D/À : seuil, couleur nommée, réponses maxi/min |
| M12 | Drury après passe | fit majeur, 3e/4e position, env. zone limite (Dru) | G reverse Drury 2♦ plein, 2M faible | P : garde contre réécriture après passe ; réponse native, développements exacts non validés |
| M13 | Drury après intervention/contre | modalités GC non détaillées | G désactive le relais en compétition | À : cas contrés, passe initiale, saut fitté |
| M14 | 1M–2X, forcing 1 tour vs FM | distinguer naturel, points, 2/1 et 2♣ d'attente | G 2/1 forcing manche | D : importance élevée ; ne pas coder toute réponse au palier 2 comme GF française |
| M15 | bicolore économique / cher / répétition à saut | zone française HL et longueur promises | G seuil en HCP/total, peut rebid M sans 6 cartes en 2/1 | À : 1m–1M–2X, 1M–2m–2M, reverses |
| M16 | troisième / quatrième couleur | forcing selon séquence française | G quatrième couleur forcing manche, exception au palier 1 documentée | D/À : 1♣–1♦–1♥–1♠, 1M–2m–2X–3e/4e couleur, arrêts |
| M17 | redemandes 1SA / 2SA / 3SA sur 1/1 | 12–14 / 18–19 régulier selon cas (GC) | G convention de force/développements à tester | P uniquement pour déclenchement Roudi et ajustement fit différé |
| M18 | Roudi 2♣ | constant après 1m–1M–1SA, 3 réponses confirmées | G new minor forcing, interprétation différente | P : 2♦/2♥/2♠, branches simples ; 13 H jugement, mineure de secours, compétitives |
| M19 | annonces forcing par 1♣/1♦–1M et Walsh | préférence GC club, non confirmée pour profil PLAY exact | G conventions de priorité non détaillées | À : cas avec 4♦/4M, faibles/FMs, rebids |
| M20 | doubles fits, fit majeur et choix 3SA | GC permet 3SA malgré fit si jugement favorable | natif peut exploiter ou ignorer le fit selon séquence | P : Double Stayman ; autres contextes naturels non prouvés |

## 3. Sans-atout

| ID | Situation | Cible GC / repère | Risque | État |
|---|---|---|---|---|
| N01 | Stayman 1SA–2♣ avec invitation sans M4 | admis | G admis aussi, mais réponses deux majeures différentes | P : 8/9 H, min/max, suites au-delà |
| N02 | Stayman sans majeure / une seule | 2♦, 2♥ ou 2♠ | G 2♥ peut avoir 4♠ aussi | P : distinction de deux majeures ; différences dans autres continuations |
| N03 | Stayman 2SA/3♣ | deux majeures 15–16 /17 | G 2♥ peut inclure les deux | P : invitations et fits clairs ; 9H non systématique, chelem |
| N04 | chassé-croisé | 3♥ = 5♠4♥ et inverse après 2♦ | G Smolen équivalent sur ce parcours | OK ciblé : deux sens ; autres zones, interférence non prouvées |
| N05 | misère dorée / Stayman faible 5M4M | cible exacte à confirmer | G 2M après 2♦ invitation 5–4 | D potentiel : risque confusion sign-off/invitation |
| N06 | 1SA Texas majeurs 2♦/2♥ | transferts usuels | G équivalence de base, superacceptation différente | P/À : même choix sur 5/6 cartes, 17H et 4 atouts |
| N07 | Texas majeur suite 2SA, 3M, nouveau mineur, contrôle | plages et forcing SEF | G invitation/force et 4M léger chelem | À : le sens de 4M, Texas direct et quantitative à confirmer |
| N08 | Texas mineurs 2♠/2SA | GC ♣/♦, modulation honneur 3e+ | G 2♠ Stayman mineur, 2SA Texas ♣, 3♣ Texas ♦ | D/P : branches faibles seules suffisamment délimitées |
| N09 | Texas mineur positif / négatif | intermédiaire positif, rectification neutre | G rectification imposée | P : stop faibles, suites fortes / courtes SEF 2024 |
| N10 | 1SA–3♣ Double Stayman | demande M5 | G 3♣ Texas ♦ | D/P : réponse, négation, réponse croisée, sélection manche/3SA ; chelem/compétition |
| N11 | 1SA–3♦ bicolore mineur | 5–5 FM | G courte ♦ dans tricolore | D/P : déclenchement mais pas continuations complètes |
| N12 | 1SA–3♥/3♠ direct | à préciser | G courte annoncée en tricolore | À : cases non retenues explicitement ; éviter de deviner |
| N13 | 1SA–4♣ / 4♦ / 4♥ | Gerber / Texas majeurs directs ? | G Gerber + Texas majeurs | À : 4♣ potentiellement convention cible différente |
| N14 | 1SA–4SA/5SA | quantitatif / grand chelem | G quantitatif | P : tests de contrôle, pas tous les cas |
| N15 | 2SA Stayman et deux majeures | réponses SEF exactes à confirmer | G 3♥ peut avoir ♠ également | D/À : ne pas extrapoler les réponses 1SA sans convention |
| N16 | 2SA Texas et 3♠ | suites majeures, Texas mineurs ou bicolore selon cible | G 3♠ Stayman mineur, 4♣ Gerber | D/À : préciser avant réécriture |
| N17 | 2♣–2♦–2SA / 3SA et réponses | bloc natif, redemande 3SA 25+ | 2SA nonforcing, 3SA fort confirmé en test | OK ciblé pour routage, suites à documenter (surtout 4♣/4♦) |
| N18 | intervention sur 1SA | Rubensohl (repère GC), branche après contre | G Lebensohl, autre mécanisme sur 2♣ | D critique ; tester 2♦/♥/♠ naturel/artificiel, contre et surcontre |

## 4. Compétition

| ID | Situation | Cible / repère | Risque | État |
|---|---|---|---|---|
| C01 | défense vs 1SA fort | Multi-Landy confirmé par GC | G Cappelletti, appels mêmes noms/sens inversés | P : formes, 2♣, 2♦, 2M ; X artificiel pas activé |
| C02 | défense vs 1SA faible / réveil | Multi-Landy identique GC | G vulnérabilité/réveil et seuils variables | P : classification directe/réveil ; force et risque selon position |
| C03 | continuation Multi-Landy 2♣ deux majeures | préférence, relais égalité, suites fortes | G 2♦ les deux majeures ; projection possible seulement transfert sémantique exact | P : chemins simples ; relais/fort/compétition incomplets |
| C04 | après Multi-Landy 2♦ majeure unicolore | passe/corrige vers majeure | G 2♣ unicolore ; modèle brut dangereux | P : chemins faibles ; 2SA fort et développement après intervention à traiter |
| C05 | après Multi-Landy 2M majeure + mineure | préférence, relais mineure, invitation | G peut comprendre différemment longueur/force | P : entrée partielle, continuations insuffisantes |
| C06 | X sur 1SA | mineure 5+ et majeure quatrième (GC) | G double peut être punitif ; sens non équivalent | D : classifié mais désactivé ; arbre entier à construire avant activation |
| C07 | 1SA adverse : unicolore mineure | ne pas intervenir au palier 2 (GC) | G Cappelletti 2♣ peut l'inclure | D/À : choix pass/barrage 3m, vulnérabilité |
| C08 | intervention naturelle 1X au palier 1 | 5 cartes, seuils HL SEF à vérifier | G 8–17 H, parfois 4 belles cartes | À : direct, réveil, vulnérable, qualité 4e |
| C09 | intervention 1SA direct / réveil | plage GC à préciser, systèmes on | G 1SA sandwich par main passée | À : force, arrêt, 4e siège, réponse |
| C10 | contre d'appel / réveil, réponses | seuil/paliers et Spoutnik selon repère GC | G takeout/negative/responsive/support X avec paliers spécifiques | D/À : distinguer support X, contre informatif et punitif |
| C11 | 1X–(X), surcontre et 2SA Truscott | Truscott confirmé pour système de club, test PLAY | G Jordan compatible de principe ; zones et sauts à vérifier | À : 1m vs 1M, 2SA avec exactement 4 atouts, Truscott fort |
| C12 | intervention à 1X après ouverture adverse, réponse du partenaire | cue-bid fitté / nouveau SEF 2024 | G ranges parfois différents | D/À : 2SA fitté après intervention (S24), changements |
| C13 | Michaels sur ouverture mineure | exact m convention précisée GC ? | G Michaels major/minor peut différer des bicolores français précisés | D/À : 1♣–2♣ et 1♦–2♦, 5–5 et force |
| C14 | Michaels sur majeure / 2SA inusuel | bicolores précis GC | G cue-bid majeure+mineure, 2SA les deux plus basses | D/À : « extrêmes » 2SA et saut à 3♣/4♣, direct/réveil |
| C15 | défense sur faible 2M / 2♦ faible | X d'appel, 2SA et bicolores | G Lebensohl après X, cue-bid fort/4SA faibles mineures | D/À : partenaire, vulnérabilité, Rubensohl si pertinent |
| C16 | barrages et réveil adverses, 3X/4X | réponses/contres/4SA bicolore | G seuils spécifiques | À : cas rares, concurrence |
| C17 | fits compétitifs : 2SA et cue-bid | règles SEF2024 / GC à confirmer | G Jordan/cue-bid limit+, variations de shortness | D/À : ne pas recycler le 2SA fitté sans intervention |
| C18 | soutien à 3 ou 4 en compétition, enchères de rencontre | loi totale, forcing selon accord | G law of total tricks et fit-jumps | À : matchpoint/IMP, main passée, vulnérabilité |
| C19 | cue-bid après bicolore adverse | distinguer couleurs connues, forcing et arrêts | G Unusual vs Unusual, deux cue-bids | D/À : S24 et accords GC, urgence élevée |
| C20 | enchères de sacrifice, doubles punitifs, passes forcing | dépend contexte et score | G coefficients spécifiques ; séquences modifiées non comprises | À : évaluer en enchères intégrales, ne pas imposer des doubles artificiels |

## 5. Chelems et fin de séquence

| ID | Situation | Cible GC / repère | Risque | État |
|---|---|---|---|---|
| S01 | 4SA sur fit agréé | RKCB 30/41 confirmé | G 0/3 et 1/4 compatible ; contexte d'atout pas universel | OK ciblé pour exemples et 40k comptages, pas toutes les séquences |
| S02 | 5♥/5♠ après 4SA | 2 sans/avec dame, 5 clés cas à définir | G inclut 5 clés dans ces réponses | P : 2 clés, 5 non couverts, ne pas convertir au hasard |
| S03 | demande de dame après 5♣/5♦ | collante non atout, retour atout ? | G nouveau palier + roi nommé, 5SA si aucun roi montrable | À : convention française exacte GC à fixer |
| S04 | 5SA demande de rois / grand chelem | nombre ou roi spécifique ? | G rois spécifiques, suppose 5 clés et dame | D potentiel/À : devis exact nécessaire avant substitution |
| S05 | chicane, réponses spéciales à 4SA | accord non fourni | G 5SA pair/chicane, 6x impair/chicane | À : éviter tout faux équivalent |
| S06 | intervention sur Blackwood | DOPI/DEPO/ROPI selon accord | G DOPI documenté | À : X, Passe, Surcontre, niveaux au-delà |
| S07 | 4SA quantitatif | naturel sans fit ; ne pas confondre RKCB | G infère atout du dernier suit bid parfois | P : situations ciblées, fit ambigu, 4SA après intervention |
| S08 | contrôles après fit 3M différé | contrôles et retour atout, 3SA décourageant éventuel | G séquences de chelem propres, risque de décaler contrôles | P : surtout non couvert après 3M FM |
| S09 | 5 d'une majeure, demande qualité/contrôle ? | signification contextuelle | G choix de contrats et contrôle | À : 5M libre, après contrôle adverse, réponse |
| S10 | chelem à SA malgré fit | jugement GC admis | modèle doit conserver possibilité réelle | P : Double Stayman ; autres contextes, quantitatifs |
| S11 | 4NT bicolore / appel en compétition | ne pas lire comme Blackwood | G 4NT parfois mineurs | À : vérifier contre confusions, prioritaire après intervention |

## 6. Plan de fermeture de la couverture

1. **Soutiens** : M03–M07, M09–M11, S08. Mesurer séparément la décision de manche après 2SA/3M limite (15 HLD), sans faire lire un 2SA Jacoby au modèle. Calibration double mort sur donnes structurées puis validation indépendante, pas d'usage runtime de cartes cachées.
2. **Compétition** : C01–C07, N18, C10–C17. Ne pas activer un X Multi-Landy tant que réponses/suites ne sont pas couvertes. Clarifier plutôt une famille complète que modifier un appel isolé.
3. **Restants** : M12–M19, O12–O14, N15–N17, S02–S09. Règle de fermeture : ensemble de positions spécifiées + exclusions exactes + continuations + score apparié sur nouvelles donnes ; diagnostic de conflits réservés.
4. Mettre un nombre et un statut par famille ; tenir séparément divergences documentaires G/SEF et sorties réellement observées de Creole. Les 18 conflits réservés de V14, et les 64 donnes où une suite n'est pas couverte, ne constituent pas une liste des conventions manquantes ni une preuve de compatibilité des autres.
5. Les accords non arbitrés ne deviennent pas des règles par défaut. Les deux questions du 26/12 00h47 ont reçu une réponse à 01h01 : 2♦ faible naturel et 3SA Gambling. Les autres questions ne doivent être envoyées qu'avec des séquences précises, une divergence mesurée, et un choix ayant des conséquences concrètes.

### Accord complémentaire GC 01h08–01h10
M03 : après 1♠–2SA, 3♥ naturel 4 cartes (forcing de manche), recherche de double-fit et meilleure manche ; après 1M–2SA, 3SA 5332 souvent 18–19 H, proposition naturelle malgré fit. Ne pas traiter 3♥ comme une courte Jacoby ni 3SA comme une obligation de passer. Tester ces branches en V17.

Contre-épreuve V18 : −37 IMP appariés sur nouvelle strate 350 (dont −42 double fit), égalité exacte sur 1000 uniformes (+14 contre GIB chacun) ; coverage 108→50 sur ciblées. Les M03/M07 restent partiels. V16 conservée comme référence de contrôle, pas de publication.

C03–C07 : V19 essai X mineur-majeur, 56 rotations ; 82/87 réponses faibles/partielles non contestées terminées, +101 vs laisser jouer 1SA, mais en enchères intégrales −46 IMP appariés et 51 donnes qualité non couvertes. Deux strates contrôle identiques. Ne pas activer le contre tant que surcontre et interventions adverses manquants ; accords à préciser.
V20 contre-épreuve indépendante : +13 appariés dans la strate double fit, −124 pour la proposition 3SA en 18–19 5332 ; conserver l'accord mais éviter le déclenchement systématique. V16 reste référence stable ; pas de déploiement.
V21 : deux politiques de sélection NT distinctes, nouveau corpus avant tout résultat. M18 : V22 Roudi constant, distinction 13H utiles, répétition invitante 6e au palier 2, autres majeures FM/non FM séparées ; contrôle inédit. C03–C07 : V23 suites XX/couleur, uniquement cas faibles précisément définis ; validation GC requise avant activation.
V21n : +35 appariés sur 350 ciblées, dont +37 doubles fits ; contrôle aléatoire en cours. Sélectif 3SA sur 18H dégrade de 13 sur 100 et non retenu. V22 large −8 sur 300, 6→4 non couvertes ; ciblé spécifique en cours. V23 sur 300 nouvelles +21 contre GIB, −7 vs V19, couverture nettement accrue mais garde V23b pour ne pas fermer abusivement les passes libres. Aucun candidat prêt à publier.
V23b contre-épreuve de couverture : 56/100 qualité non couvertes contre 60 V19, non 16 ; retirer toute affirmation de fermeture compétitive massive. V22 ciblé Roudi : −55/300 appariés, 67→13 non couvertes, ne pas adopter les seuils en bloc. V21n demeure le candidat double-fit ; uniformes en cours.
V21n uniformes 1000 (2026122622) : −82 IMP identique V16 sur chacune des donnes, 66 non couvertes/17 réservées. Priorité M05–M07, S08 : pertes dans le fit FM différé et niveaux de chelem ; vérifier jugement lorsque longueur d'atout annoncée augmente et contrôles après fit 3M. Ne pas conclure à une non-infériorité du profil intégral.
V24 : contrôles après 3M différé limité au vrai 2/1, 24 rotations, nouveau corpus 350. Ambiguïté 1♥–1♠–2♥–3♥ invitant vs forcing : demande à GC, non modifiée. Roudi 13H : calibration 300+300 définie avant résultats, score contrat 2M/4M distinct du match intégral.
V24 350 ciblées, −214 IMP vs V16 (fortes −221), rejet des seuils intégrés. V27 inférence probabiliste clés à partir main propre/enchères, essai diagnostic seulement. V26 accord 1♥–1♠–2♥–3♥ deux cœurs limite, pas forcing ; autre fit fort à préciser avec GC. Roudi 13H test contractuel prospectif HLD≥14 : +36 vs refus systématique sur 300 holdout, V28 intégral secondaire en cours.
V28 300 mêmes holdout Roudi en enchères : −46 appariés, rejet de HLD≥14 systématique ; sous-ensemble des séquences atteintes biais différent du choix conditionnel. V27 +91 vs V24 mais −123 vs V16 sur réutilisé. V29 vue canonique sur atout clairement nommé, une seule requête, test diagnostic en cours. V26 deux cœurs limite : 300 inédites en cours, route 3+ forte non arbitrée.
V26 confirmé 300 ciblées : +24 appariés, deux cœurs limite +12 / jeu de manche +12 ; forts et faibles contrôles identiques en score agrégé. 64 suites non couvertes (fortes) inchangées. Prochaine validation uniforme combinée V21n si utile.
V29 diagnostic sur 350 : −8 appariés vs V16 (348 égalités), aucun écart sur les 100 ouvertures fortes, couverture 261 identique. Qualification indépendante en cours ; ne pas activer sans resolver les suites.
V29 contre-épreuve 350 : +2 IMP appariés, 349 identiques, 262 non couvertes ; V30 uniformes 1000 : +45 contre GIB, 1000/1000 identiques à V16, 60 non couvertes, 13 réservés. Étudier l'exception 2♦ faible naturel après 1m–1M–1SA, avec 5+♦, sans compétition ; source FFB du canapé après 1♥–1♠–1SA–2♦ citée au rapport. Pas d'extension aux 2♦ artificiels ni aux séquences compétitives.
V31 retour naturel 2♦ : +50 IMP appariés sur 300 nouvelles; réserve Roudi 12→0 dans la strate 100 retours de mineure, autres strates identiques. 56 tests de sens et rotation validés ; contrôle indépendant en cours, pas d'activation.
V31 contre-épreuve +18 IMP/300, 18→1 conflits réservés dans 100 ciblées ; 200 contrôles exacts. Sur 1000 uniformes déjà vues, résultats identiques et 13→12 réservés. V32 expérimental après 1SA–3♦ 5–5 FM : 3SA naturel si deux majeures arrêtées et fit mineur, contrôle indépendant de 400 donnes prévu ; aucune règle de contrôle non confirmée.
V33 : tester la projection préalable à un unique appel natif (Stayman deux majeures/Landy, conventions déjà établies), préserver règle/masque légal selon état ; 300 nouvelles donnes de contrôle, pas d'activation.
V32 +941/400 vs V31, mais encore −572 vs GIB, 198 donnes non couvertes ; 3♦ 5–5 FM non validé, surtout manque d'arrêt majeur. V33 une requête garantie sur 300 (85 doubles appels éliminés), −13 IMP sur Stayman, Landy/contrôles identiques. V34 inclut le 3SA naturel autorisé par GC dans le masque ; V35 compare 3SA/5m sans inventer des enchères de contrôle inédites. Tous désactivés.
V34 ajoute 3SA au masque autorisé : Stayman exact sur 600, 179 tours doubles éliminés ; une seule perte −4 Landy en validation 300, V36 couverture de 2♦ sans préférence sur majeures courtes égales. V35a 5m direct +476 vs V32 sur réutilisé, encore −96 absolus ; V35b moins bon. Holdout avant arbitrage GC, pas d'activation.
V35a holdout 400 : +1319 appariés, +49 contre GIB, 270→123 non couvertes ; 55 conflits 5–4 restent. V36 +58/300 ciblées, 200 contrôles identiques, une requête garantie, score holdout historique rétabli. V37 combine V31/V34/V36/V35a sous flags uniquement ; nouvelle campagne 2000 uniformes + 96 Top16 diagnostic, pas de publication.
V36 holdout +81 IMP/300 (200 contrôles exacts). V37 Top16 diagnostic +11, identique V31 96/96, max une requête ; uniforme 2000 en calcul DDS parallèle. Liste d'arbitrages GC prête (DOCX éditable); toujours non publié.
