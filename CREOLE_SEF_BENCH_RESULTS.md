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
