# Profil Creole français — résultats provisoires de force en enchères
Aucun résultat ci-dessous ne justifie à lui seul un déploiement. Le moteur expérimental reste hors interface. On mesure l'effet de modifications partielles et les dangers de la cohabitation avec un historique GIB non traduit.

## Méthode
- Modèle Creole et ORT Web exacts, aucun appel Railway/FFB. Trois parcours d'enchères par donne : Creole GIB contre lui-même (diagnostic), candidat en NS contre GIB, candidat en EW contre GIB. Le score de chaque parcours vient du contrat effectivement atteint (déclarant, contre, vulnérabilité), évalué en double mort. IMP du duel = conversion du score NS table candidat NS moins score NS table candidat EW.
- Donnes à 52 cartes distinctes. L'archive des 96 donnes Top 16 ne contient aucune reconstruction des deux tables humaines manquantes : seules les distributions et DDS préexistants sont utilisés. 450 donnes synthétiques indépendantes du premier Top16 : 150 tirages uniformes, 6×50 strates ciblées par critères de distribution/force **avant** toute enchère. Graine 2026122601, DDS officiel WASM ; concordance sur cinq tables Top16 connues avant génération. SHA256 corpus 94d5abc886d183bf4264ec75e79d119857f175b796d782895854d64407288119 ; DDS 4cf8bc2de1d1dab32e22fbe40308e2bd51275baf59fefe8160b5db1d2e65fab6.
- Les strates ciblées ne représentent pas la fréquence réelle des conventions. C'est un test de stress. Les intervalles bootstrap par donne (5 000 rééchantillonnages) sont descriptifs, ne démontrent ni supériorité ni non-infériorité.

## Passe 2
Sur Top16 après corrections de l'exploration initiale : +11 IMP (1 gain, 0 perte, 95 égalités ; 5 donnes avec modification, 5 suites non couvertes). Top16 est devenu un corpus de diagnostic, pas un holdout.

Sur le corpus indépendant 450 (6 176 inférences distinctes) : +40 IMP, 30 gains, 27 pertes, 393 égalités ; 192 donnes avec au moins une annonce modifiée, 142 avec au moins une suite non couverte, 12 avec appel natif réservé à un autre sens. Moyenne +0,089 IMP/donne, intervalle bootstrap 95 % [−0,180 ; +0,358]. On ne peut pas exclure une régression.

| Strate | Donnes | IMP | Modifiées | Suites non couvertes |
|---|---:|---:|---:|---:|
| Aléatoires | 150 | -5 | 8 | 6 |
| Invitation SA | 50 | -10 | 11 | 29 |
| Texas mineurs | 50 | -18 | 41 | 15 |
| Double Stayman | 50 | +15 | 48 | 2 |
| Soutien majeur limite/FM | 50 | +42 | 33 | 26 |
| Multi-Landy | 50 | +18 | 18 | 22 |
| Fit et perspectives chelem | 50 | -2 | 33 | 42 |
| Total | 450 | +40 | 192 | 142 |

### Enseignements causaux
- Texas mineurs : des 3NT chutants apparaissent lorsque la rectification faible finale est interprétée comme une enchère naturelle par GIB. Le profil cible doit explicitement faire passer l'ouvreur. Exemples 218, 234, 239.
- Appels réservés incompatibles : un 2S natif signifiant Stayman mineur, ou un 2NT natif Jacoby, est parfois émis car la main n'est pas couverte par la nouvelle règle. Le réinterpréter ensuite comme Texas ou 2NT limité fausse toute la séquence (157, 432).
- Fits et chelems : la différence de signification du 2NT peut provoquer une redemande native de 5NT et un mauvais grand chelem (409). Les tours de Blackwood après le fit naturel ou une nouvelle couleur doivent être analysés dans le contexte du fit agréé, non par simple dernier appel. Les mains fortes sans autre couleur quatrième et le fit différé après 18–19 régulier requièrent un arbitrage.
- Ces erreurs sont précisément la raison de ne pas remplacer le moteur public malgré le résultat agrégé positif.

## Passe 3 (en cours)
Rectification faible terminale complète ; garde contre une réinterprétation d'un appel réservé brut, en conservant la suite native dans le test seulement ; exploration naturelle de l'ouvreur très fort sur 2NT limite dans les cas clairs ; RKCB sur fit réaffirmé et arrêt mathématique possible si deux clés manquent dans toutes les interprétations. Ces changements agrandissent la couverture mais **le retour au GIB brut reste un marqueur d'incomplétude, jamais une solution de production au milieu d'une séquence française**.
Nouvelle mesure sur corpus de travail 2026122601 puis corpus indépendant 2026122602. À terme une non-infériorité doit être préspécifiée sur un échantillon beaucoup plus grand, avec couverture suffisante et borne inférieure acceptable ; ne pas choisir la marge après avoir vu les scores.

### Résultat de la passe 3, même corpus (diagnostic réutilisé)
+108 IMP (27 gains, 14 pertes, 409 égalités), 6 142 inférences distinctes. 192 donnes avec modification, 140 avec suites non couvertes, 12 avec appels réservés non couverts. Par strate : aléatoires −5, invitations +3, Texas mineurs +9, Double Stayman +2, soutiens +42, Multi-Landy +24, chelems +33. Intervalle bootstrap descriptif [+0,011 ; +0,469] IMP/donne, **non interprétable comme test indépendant** après les corrections guidées par ce corpus. Les 12 chemins à appel natif réservé sont laissés en GIB pour le diagnostic, sans réinterprétation. Les autres suites non couvertes restent à résoudre. Attendre la seconde graine indépendante avant de juger.

## Passe 4 — deux clarifications avant lecture du holdout
Avec fit FM et aucune autre couleur naturelle valable, 2♣ d'attente est possible même avec un doubleton. Après le saut de l'ouvreur à 2SA (18–19 H), la recherche de chelem peut justifier le fit à 3M même sous 16 HLD : règle prudente 14+ HLD, seuil 13 HLD au jugement du modèle. La règle ne suppose pas que 1M-2X-2SA montre nécessairement 18–19 H. Tests ciblés mis à jour. Ces changements sont arrêtés avant consultation des résultats de la deuxième graine ; les passes 3 et 4 seront comparées sur ce holdout.

### Holdout indépendant 2026122602 — résultats confirmés
450 nouvelles donnes, même protocole ; génération fixée et exécutée avant lecture des résultats, sans filtrer les IMP. SHA256 corpus a69565ce7f101cf9e390c65d2d229f3e7423a2697e3ff54aa0ca56c79d16f81a, tables DDS a98909b020890adde1b8b259256a67572619d2708d0763eaef449d41878b6fc9. Passe 3 figée au commit f197aad428a74c6369e0cef62325bfd3513bc5f9 ; passe 4 (accords 2♣ d'attente et fit différé ajusté) figée au commit a12d5b02ac16c8213f46fa08cd5fe319e8b9e109 avant inspection des résultats.

| Strate | Donnes | IMP passe 3 | IMP passe 4 |
|---|---:|---:|---:|
| Aléatoires | 150 | +1 | +1 |
| Invitation SA | 50 | -28 | -28 |
| Texas mineurs | 50 | -4 | -4 |
| Double Stayman | 50 | -11 | -21 |
| Soutien majeur limite/FM | 50 | +10 | +10 |
| Multi-Landy | 50 | -11 | -11 |
| Fit et perspectives chelem | 50 | +10 | +24 |
| Total | 450 | -33 | -29 |

Passe 3 : 5 973 inférences, 15 gains, 24 pertes, 411 égalités, 174 donnes modifiées, 135 avec suites non couvertes et 18 avec appels réservés. Moyenne −0,073 IMP/donne, IC bootstrap descriptif [−0,309 ; +0,156].
Passe 4 : 6 050 inférences, 16 gains, 25 pertes, 409 égalités, 179 donnes modifiées, 140 avec suites non couvertes et 13 appels réservés. Moyenne −0,064 IMP/donne, IC bootstrap descriptif [−0,313 ; +0,176]. Différence appariée passe 4 moins passe 3 : +4 IMP (deux résultats de donne changent : -10, +14). Aucune garantie de non-régression. Le profil cible est proche sur ce petit échantillon aléatoire, mais les strates ciblées révèlent encore des problèmes.

### Prochaine priorité technique
Éviter le mélange d’histoires conventionnelles : reconnaître les arbres complets, préserver le classement neuronal des enchères autorisées plutôt que forcer un choix lorsqu’il y a plusieurs options compatibles, et n'utiliser une projection vers GIB que quand elle reste légale et sémantiquement cohérente. Les résultats d'un robot qui tombe dans GIB brut au milieu d'un accord français doivent être comptés comme couverture insuffisante. Compléter les suites de Double Stayman, d'invitation et de Multi-Landy en compétition ; traiter les ouvertures fortes et les suites du Blackwood. Après correction, utiliser une nouvelle graine indépendante plus ample ; pour une non-infériorité crédible, préspécifier la marge et ne pas surpondérer les résultats double mort favorables sur une poignée de donnes. Aucun changement de PLAY live.

## Passe 5 — projections limitées avant nouvelle validation
Les résultats du holdout 2026122602 ont servi à sélectionner les priorités (Multi-Landy et Stayman, maintien de 3SA natif avec une main plate, choix naturel FM), ce corpus devient diagnostic. La nouvelle politique est figée avant la lecture de la graine 2026122603. Elle normalise les enchères GIB seulement quand les deux significations sont équivalentes, la séquence virtuelle légale et les réponses possibles explicitement filtrées. En cas de compétition/relais ambigu, la projection s'abstient ; la couverture insuffisante reste comptée. Le moteur expérimental n'est pas activé dans PLAY.

### Passe 5 : diagnostic puis troisième graine indépendante
Sur le corpus 2026122602 réutilisé : −4 IMP (V4 −29), 16 gains/21 pertes/413 égalités, 159 donnes modifiées, 135 avec suites non couvertes, 13 avec appels réservés. Sur la graine indépendante 2026122603 : −72 IMP / 450 (17 gains, 26 pertes, 407 égalités), 5 842 inférences, 170 donnes modifiées, 145 suites non couvertes, 13 appels réservés. Moyenne −0,160, IC bootstrap [−0,442 ; +0,104]. Strates : aléatoires −45, invitations +5, Texas mineurs −43, Double Stayman −20, soutiens +4, Multi-Landy −19, chelems +46. Cette version ne satisfait pas le critère de non-régression. Les gros écarts montrent qu'une convention correcte ne suffit pas : la décision de jouer 3SA sur une longue mineure affranchissable, le choix du fit à SA, et les développements compétitifs doivent préserver le jugement et la signification. Ces donnes sont désormais diagnostiques.

## Passe 6 — Roudi et 2♦ FM CRM
Accord CRM confirmé (deux As : 3♥ même couleur, 3♠ même rang, 3SA mélangés). Les réponses à un As et sans As suivent les références FFB ; cas trois As à 4NT, quatre As non couverts. Les ouvertures fortes certaines, relais 2♣ FI, 22–23 régulier, réponses As et Roudi trois réponses sont codés dans un module séparé activable dans le banc d'essai uniquement (`SEF_EXTENDED=1`). Les mains irrégulières à la frontière restent affaire de jugement. Roudi : 2♣ constant, 2♦ deux cartes, 2♥ trois cartes mini, 2♠ trois cartes maxi ; branches simples, arrêt 3♣, invitations NT et six cartes, conclusions testées. Références [FFB séance 11/14](https://cdn.ffbridge.fr/cms/default/0001/08/e59ea4330e7ca327d0a950ee3adaa3528f173607.pdf#page=85), [As de Trèfle 2017, 2♦](https://cdn.ffbridge.fr/cms/magazine/0001/03/c29e65220b0df9d01939015f72a17c81433fea33.pdf#page=28), [Changements SEF 2024](https://gradignanbordeaux.club.ffbridge.fr/document-download/65ef0cdd4f7bb_SEF2024modifications.pdf#page=5).
Préserver la décision native naturelle de 3SA sur une longue mineure et permettre une invitation motivée par les points L plutôt que forcer un Texas faible. Le X artificiel Multi-Landy ne se substitue pas seul à une enchère native dont la signification est différente ; sa classification existe, mais son arbre complet reste à traiter. Ajout de 15 positions Roudi (60 rotations), 23 tests ouvertures fortes, 16 tests de jugement/continuation et les recettes précédentes. Aucun nouveau résultat indépendant avant la fin des deux corpus en préparation : 1 000 donnes uniformes (graine 2026122604) et 300 ciblées Roudi/ouvertures (2026122605).

### Passe 6 : résultats indépendants
- Graine 2026122603 réutilisée (diagnostic) : −31 IMP/450 contre V5 −72 ; 147 suites non couvertes et 16 appels réservés.
- Graine 2026122604, 1 000 donnes uniformes inédites : V5 −54, V6 −50 IMP (−0,050/donne, IC bootstrap descriptif [−0,123 ; +0,022], 10 gains /18 pertes /972 nulles), 79 donnes changées, 62 avec suite non couverte, 18 avec conflit réservé. **Non-infériorité non établie.**
- Graine 2026122605, 300 donnes ciblées inédites : V6 −216 IMP, dont −164 pour les 50 ouvertures ≥24H ; IC descriptif [−1,273 ; −0,150] IMP/donne pour ce corpus conditionné. La réponse CRM correcte suivie d'un retour brut à un modèle qui croit que 2♦ est faible produit des chelems incohérents. Ce corpus est désormais un diagnostic, pas un nouveau test indépendant après les corrections.

### Passes 7–11 : diagnostic et essais explicitement rejetés
Tous les scores ci-dessous se rapportent aux mêmes 300 donnes ciblées 2026122605. Les options restent hors runtime.
| Variante | Roudi (100) | 22–23 (50) | 24+ (50) | 6♦ faible (50) | 20–21 contrôle (50) | Total |
|---|---:|---:|---:|---:|---:|---:|
| V6 | −22 | +15 | −164 | −45 | 0 | −216 |
| V7 | −22 | +38 | −106 | −45 | 0 | −135 |
| V8 | −22 | +38 | −153 | −45 | 0 | −182 |
| V9 | −22 | +38 | −78 | −70 | 0 | −132 |
| V10 | −22 | +38 | −199 | −70 | 0 | −253 |
| V11 | −22 | +38 | −235 | −45 | 0 | −264 |

V7 prolonge 2♣ FI / 2♦ FM suivis de 2SA avec Stayman, Texas, chassé-croisé et fins de manche (80 rotations). V8 ajoute une redemande naturelle générale : trop restrictive en pratique, écartée. V9 affine les réponses de l'ouvreur à 22–23 et le choix de jeu derrière 2♦ FM ; jugement sur 1SA non forcing (14H maximum et vraie couleur latérale). Sur les 1 000 donnes 2026122604 réutilisées, V9 −17 IMP, 11 gains/15 pertes/974 nulles, 60 avec suite non couverte ; **diagnostic**, pas indépendant. L'ouverture 3♦ sur six beaux carreaux en remplacement de 2♦ faible a montré −70 vs −45 : option rejetée. Elle est désormais séparée du jugement non-forcing et désactivée.
V10 et V11 testent un classement du modèle sur une vue virtuelle 2♣–2♦ et une liste de coups naturels autorisés (pas une équivalence, la précision CRM disparaît). V11 retire aussi les enchères artificielles non couvertes de la liste des choix, retire l'essai 3♦ et obtient moins de suites découvertes mais un score encore inférieur. **Projection forte rejetée en l'état** : réduire mécaniquement les séquences non couvertes ne préserve pas le niveau. Sans accord complet on ne peut pas maquiller la faiblesse du test.

### Recherche d'un profil natif pour les ouvertures fortes
300 positions de la graine ciblée 2026122605 ×33 profils (9 900 inférences), adversaires fixés GIB. Les 50 ouvertures ≥24H donnent **0/50 pour tous** ; au mieux 5/50 pour les réponses CRM (wb5/ep_brill). Même wb5 — 158/300 au total — n'a pas appris ce 2♦ FM dans ce modèle ONNX. GIB natif 148/300, 2/50 CRM. ep_brill 159/300, 5/50 CRM. Il n'existe donc pas de simple sélection d'un profil de la liste qui reproduit ces conventions.
Sources : [FFB, séance 19](https://cdn.ffbridge.fr/cms/default/0001/08/e59ea4330e7ca327d0a950ee3adaa3528f173607.pdf#page=118), [As de Trèfle, 2SA](https://cdn.ffbridge.fr/cms/magazine/0001/01/6b39e4fb2e866fd51e561486d551cac61e47a5cf.pdf#page=32), [GIB System Notes](https://www2.bridgebase.com/doc/gib_system_notes.php). La documentation du logiciel WBridge5 ne constitue pas une preuve du comportement appris ici.

### Passe 12 : test prospectif, aucune publication
Profil sélectionné avant lecture de la nouvelle graine : SEF_EXTENDED=1 SEF_STRONG_NT=1 SEF_OPENING_JUDGMENT=1 SEF_STRONG_SELECTIVE=1. Les options SEF_STRONG_GF, SEF_STRONG_MODEL, SEF_WEAK_PREEMPT restent désactivées. Réparer seulement les redemandes fortes manifestement ambiguës, arrêter à la manche si deux As manquent et aucune chicane, et tester les invitations quantitatives à SA avec min 8H et pas de fit. 36 rotations supplémentaires ; ce n'est pas une couverture complète des chelems / concurrence. Comparer au contrôle sans réparation sélective (V9b, même réglages sans SEF_STRONG_SELECTIVE) sur une nouvelle graine ciblée 2026122606. Une seconde nouvelle graine uniforme 2026122607 (1 200) reste à produire et comparer, sans retoucher les variantes après inspection du résultat.

### Passe 12 : contre-épreuve indépendante 2026122606
Corpus SHA256 45e27cbbcf6506063e9eef43feadd29e2d7b0369afa503d16df03eae47551b4d, DDS c2b3e4019a9f597e68e2780e4aa962df569327def1df3fbc9fae9c31fabd91c7.
V9b (sans le barrage six cartes et sans réparation sélective) −73 IMP/300, V12 −109. Les 50 24+ font −44 et −80 respectivement ; la réparation V12 est donc écartée. 22–23 −32 pour les deux, Roudi (100) +10, 6♦ faible −7 et contrôle 20–21 0. Le corpus réutilisé 2026122605 donne V12 −132 ; cette mesure ne compense pas la perte indépendante. Aucun profil français intégral n'est validé.

### Passe 13 : deux accords GC et deux architectures fortes
GC confirme le maintien du splinter direct standard (4+ atouts, singleton/chicane, 13–15 HLD), et autorise 3SA malgré un fit lorsque le moteur juge cette manche préférable. Dans le test, le splinter natif sémantiquement identique reste intact, et 3SA natif n'est plus écrasé dans les cas de Double Stayman sur distribution régulière. 24 rotations de test. GC envisage de remplacer 2♦ FM si cela préserve mieux le moteur.
Sur 50 mains 22–23 régulières, GIB ouvre 50 fois 2♣. Sur 50 mains ≥24H il ouvre 42 fois 2♣ et huit fois 3SA (25–26H réguliers observés). Les 50 mains de 6♦ faibles : 40 ouvertures 2♦, neuf passes, une 1♦. 36/50 réponses à 2♣ sont 2♦ d'attente et 13/50 2SA positives (8+ H observés), une 2♠. Document officiel GIB : 2♣ fort 22+H et 2♦ faible ; pas de 3SA gambling. La signification exacte des divers développements du modèle reste à documenter, non à inventer.
Deux politiques comparées, **sans validation de changement de système** :
- V13-SEF = SEF_EXTENDED=1 SEF_STRONG_NT=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1.
- V13-native = SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1, bloc fort/faible natif (Roudi conservé indépendamment). Aucune transformation du 2♣/2♦/3SA d'ouverture, et leurs suites natives sont conservées.
Les essais V12 sélectif, projection forte, barrage 6♦ facultatif restent désactivés dans les deux. Diagnostic sur les données antérieures, puis comparaison sur 1 200 nouvelles donnes uniformes (graine 2026122607) générées avant lecture. Remplacement du bloc fort dépend de l'accord GC.

### V13 : diagnostic après les deux accords
Sur les 450 donnes 2026122603 réutilisées, V13-SEF +2 IMP, V13-native −7 (V6 −31, V5 −72). Double Stayman −9 au lieu de −20, soutien/chelem +4/+46. Sur les 300 ciblées 2026122606 réutilisées, V13-native **+10 IMP**, 5 gains/3 pertes/292 nulles, 8 suites non couvertes, zéro conflit réservé. V12 −109 et V9b −73 sur ce même corpus ; l'abandon du 2♦ FM supprime effectivement la dégradation grave des ouvertures fortes. Ces scores sont diagnostics après la décision, pas une mesure indépendante de non-infériorité.

### V14 : accord GC sur 2♣ fort et redemande 3SA
GC préfère faire transiter les mains régulières par 2♣ fort puis redemander 3SA si 2SA est non forcing, plutôt qu'ouvrir directement de 3SA. Sur le corpus natif, 2♣–2♦–2SA a été observé pour les mains régulières 22–24 H, 3SA pour 25 et 28 H ; l'ouverture 3SA directe a été observée à 25–26 H. La variante V14 route uniquement l'ouverture native 3SA des mains régulières 25+ vers 2♣ ; la redemande native après 2♦ d'attente reste entière sauf si le modèle choisit le 2SA inférieur/nonforcing : proposer 3SA. Une réponse positive du répondant ne subit aucun traitement spécial. 28 rotations de test. L'usage gambling de l'ouverture 3SA n'est pas réintroduit sur la seule base de ce choix.
V14 = V13-native + SEF_NATIVE_3NT_ROUTE=1. Les 3 politiques sont figées sur disque avant la lecture des 1 200 nouvelles donnes uniformes, et comparées à GIB natif. Aucun résultat n'autorise une activation en ligne.

### V14 : résultats indépendants 2026122607 et 2026122608
**1 200 donnes uniformes inédites** — corpus 56715dbe9f448de2d3edcadcceb2c10056e4b21ea7d4d354b4a751c61a5ecd2d, DDS c02279ace8aa120d901ff65a0174eb7b8745438f2f0fd659eb59a6b893a2dc31. V13-SEF −11 IMP (23 gains/22 pertes/1155 nulles ; 80 donnes avec suite non couverte, 28 réservées). V13-native et V14 **+25 IMP** chacun, soit +0,02083 IMP/donne, IC bootstrap descriptif [−0,048 ; +0,092], 13 gains/10 pertes/1177 nulles, 69 donnes changées, 64 suites non couvertes, 18 appels réservés. La comparaison appariée vérifie exactement la même enchère native et le même score par donne ; V13-native et V14 ont des résultats identiques sur les 1200 donnes, où le routage fort ne s'est pas déclenché. C'est un résultat positif, **pas une preuve statistique de non-infériorité** ni une couverture suffisamment complète pour publication du profil intégral.

**200 donnes ciblées inédites** — gén. 2026122608, 150 mains régulières ≥25H et 50 contrôles réguliers 22–24H. Corpus 5a7297d01fab9f7dc4234b650e7b48aecaf87e81bd3e95d012bafedf2f1be0e1, DDS f4a38d75a75e47e54e3897f2846b06a9d905a1f197b7d55315892f6702cbc503. V13-native 0, V14 **+198 IMP** (22 gains/7 pertes/171 nulles), tous les gains nets dans la strate 150 (1,32 IMP/donne, IC descriptif [0,54 ; 2,133] sur cette strate). 118 ouvertures natives 3SA redirigées en 2♣, dont 92 séquences effectives 2♣–2♦–3SA, aucune redemande inférieure à corriger sur ces donnes. 18 cas passent d'un contrat niveau 3 à niveau 6, un cas niveau 3 à niveau 7, trois niveau 6 à niveau 7. Les 50 contrôles restent identiques. Zéro suite non couverte ou conflit réservé dans cette recette ciblée. Le gain est conditionnel à cette famille rare ; ne pas annoncer +1,32 IMP/donne pour un tournoi général.

**Préparation d'intégration isolée** : option nativeStrongRoute=false par défaut ajoutée aux adaptateurs navigateur/WASM et serveur. Activée explicitement, elle appelle le même module V14 après l'unique requête native et n'envoie ni autre main, ni option de routage au serveur. Les réponses et le cache serveur distinguent les deux options ; contrôles de légalité avant et après routage. Recette avec worker et fetch simulés : quatre appels de décision chacun pour quatre enchères, défaut strictement inchangé, ni main privée ni option transmise, aucune utilisation Railway réelle. Pas d'activation dans app.js, aucune publication. Le reste du profil français demeure en recherche.

**Chantier suivant** : les suites non couvertes V14 uniformes proviennent surtout du soutien FM différé (33 donnes après changement de couleur, 26 après fit différé, chevauchements), puis Multi-Landy (10 appels réservés, sept donnes après bicolore majeure/mineure), Roudi (quatre relais réservés), Texas mineurs/Stayman et RKCB. Distinguer les fins naturelles réellement équivalentes des ambiguïtés et compléter des arbres, sans choisir le score sur le corpus déjà observé. Requalifier sur une nouvelle graine avant activation.
