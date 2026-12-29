# BRL-SL — étude Blackwood 5 clés 30–41 (29/12)
Statut : recherche isolée, **non chargée par le site**, pas de demande de publication.
Le modèle BRL-SL original reste intact. Il compte les quatre As ; la couche 30–41
compte les As + R d'atout, code 5C 0/3, 5D 1/4, 5H 2/5 sans D, 5S 2/5 avec D.
Les conventions sont déterminées exclusivement par les enchères publiques et la
main du joueur qui décide. Les données des mains adverses ne servent qu'à l'audit
et au DDS, jamais à prendre la décision.

## Campagne réelle (poids SL immuables)
Rejouer les trois lots avec `node tests/probe-brl-sl-keycard-natural.cjs SL.bin SEED N`
(181225/1000, 41523/1000, 290628/1500). 3 500 enchères autonomes complètes, dont
la moitié sur échantillons conditionnés à un camp ≥29H ; 682 ont un 4SA
(189, 193, 300). Ce corpus biaisé étudie les chelems, pas leur fréquence générale.
`tests/compare-brl-keycard-experiment.cjs SL.bin natural.jsonl strict,public-neural-plus`
rejoue chaque enchère à partir de la demande réelle, compare les résultats DDS
WASM, sans émettre d'appel réseau. Les variantes sont testées hors interface.

- Variante étroite élargie, 44 demandes sur premier lot, 0 fit <8 :
  garde adaptée à la couleur et à la D d'atout, 33 petits/grands chelems
  dont 27 gagnants vs 39 dont 28 gagnants du réseau ; +10 IMP.
- Variante strictement prudente sur 72 séquences de deux lots : −65 IMP.
  Variante interprétation réseau sur réponse 30–41, autorisant l'interprétation
  haute lorsqu'elle est soutenue par la décision réseau : +14 IMP, 63 chelems
  dont 53 gagnants vs 63 dont 50 gagnants. Les tests de découverte ont donc
  motivé un contrôle indépendant, pas une publication.
- Contrôle indépendant (3e lot, 59 séquences avant dernière correction du
  classificateur) : −159 IMP prudent, −67 IMP interprétation réseau ; 51 chelems
  natifs dont 42 gagnants, 52 dont 43 gagnants avec la seconde variante.
  0 chelem avec deux clés manquantes pour les deux variantes sur les séquences
  évaluées. Plusieurs grands chelems manqués car 5SA n'est pas encore implémenté.
  Deux accords douteux ont révélé un double fit/cue-bid et un fit 7 cartes.
  Le nouveau classificateur refuse deux fits plausibles ; il ne prétend pas
  déterminer tous les 4SA (31/189, 36/193, 50/300 après cette correction,
  un fit 7 cartes résiduel issu de 1C–2S–4S).
- Test unitaire 47 415 assertions, 6 400 positions directes, 4 918 demandes
  admissibles, 330 décisions de petit chelem dont 0 avec deux clés manquantes.
  Les gardes tiennent compte de la possibilité de s'arrêter à 5 de l'atout :
  à Pique la réponse 5S ne dépasse jamais la manche ; à Cœur si la D est
  détenue par le demandeur, 5S n'est pas une réponse possible. Ne pas supprimer
  une demande de Blackwood simplement sur la base de moins de 2 clés.

## Suite nécessaire
Le pilote n'est pas supérieur de façon robuste. Éviter un simple remplacement
de la réponse : 0/3 et 1/4 exigent un raisonnement différent à cause du R
d'atout. Construire la suite 5SA/rois hors atout et question à la D si pertinente,
clarifier les doubles fits et les appels quantitatifs, améliorer le jugement
sur le grand chelem et les chicanes ; comparer sur échantillon neuf. Aucun
accès aux cartes cachées ; ne modifier que les enchères empiriquement certifiées.
Épingler une version du système dans la salle (y compris reprise et Solo), et
ne déclarer la convention qu'en fonction de la version et du contexte exact.
Le paquet d'alertes V26 peut être livré séparément sans ce changement de moteur.

## Deuxième passe — suites à la Dame et aux Rois (29/12, 20h)

Toujours hors runtime. Nouveau classificateur refuse les ouvertures fortes 2♣
et les réponses à saut dans une nouvelle majeure ; trois faux fits à sept cartes
ont été trouvés sur le premier contrôle neuf (1♥–2♠–3♠ et suites 2♣ fort).
La règle ne change jamais les séquences rejetées. Elle réduit le domaine ;
aucune garantie universelle de fit n'est déduite des seules enchères du réseau.

- Pour les fits majeurs admissibles, question à la Dame par le premier échelon
  libre **seulement** si la réponse négative permet de s'arrêter à cinq atouts.
  5M = pas de D, 6M = D. Pas de question ambiguë ou de dépassement forcé de palier.
- 5SA uniquement si les cinq clés et la D d'atout sont établies, et si le réseau
  transposé sur la réponse classique soutient un essai de grand chelem. Décompte
  expérimental 6♣/6♦/6♥/6♠ = 0/1/2/3 Rois hors atout ; en fit ♥, le demandeur
  doit détenir au moins un Roi latéral pour garantir un arrêt légal à 6♥.
  Le demandeur peut choisir le grand chelem uniquement après projection des
  réponses classiques déduites de ses propres cartes et des réponses publiques.
  Cette convention 5SA reste une proposition expérimentale à valider.
- Tests : 47 415 assertions existantes, 22 322 nouvelles assertions (285
  questions D, 43 questions Rois, 43 décisions de grand chelem dans le test
  synthétique où le jugement réseau est forcé à 7, 21 gardes à Cœur).
  Ni le candidat, ni les projections n'observent la main effectivement cachée.

Même protocole réel et DDS :

| Lot | Donnes | 4SA | Admissibles | Strict | Public-neural-plus | Extended-strict | Extended-plus |
|---|---:|---:|---:|---:|---:|---:|---:|
| Découverte, 181225 | 1000 | 189 | 25 | −1 | +23 | +7 | +31 |
| Premier contrôle, 281229 (utilisé aussi pour corriger le filtre) | 1200 | 220 | 24 | −86 | −36 | −73 | −36 |
| Contrôle indépendant après gel du filtre, 291231 | 1500 | 320 | 32 | −31 | −18 | −5 | +6 |
| Total descriptif | 3700 | 729 | 81 | −118 | −31 | −71 | +1 |

Chiffres en IMP par différence au BRL-SL réel d'origine **sur les séquences
admissibles seulement**, pas une évaluation de la fréquence des chelems en jeu
standard. Aucun fit <8 ni chelem avec deux clés manquantes ni blocage dans ces
81 séquences. Extended-plus reprend 2 des 5 grands chelems natifs et les deux
réussissent. Dans le contrôle indépendant : 30 chelems dont 26 réussis contre
31 dont 25 réussis au natif ; +6 IMP, échantillon trop petit pour conclure.
Sur 81 cas, IC bootstrap descriptif (10 000 réplications) du gain moyen extended-plus
[-1,10 ; +1,09] IMP/cas : aucun avantage robuste. Le premier contrôle reste
négatif malgré les suites. **Ne pas publier**. La suite doit s'attaquer au sens
probable de 0/3 et 1/4 en tenant compte des enchères publiques, aux fits ambigus
et à la conservation des contrats naturels pertinents ; ne pas supposer que la
reconstruction de cinq clés améliore automatiquement les enchères.

Reproduction : même script probe, poids SL immuables, seeds et nombres du tableau ;
comparaison `strict,public-neural-plus,extended-strict,extended-plus`, et
`node tests/test-brl-keycard-continuations.cjs`.

## Troisième passe — ambiguïtés publiques et stress indépendant (29/12, 21h)

Recherche isolée. Calcul combinatoire des possibilités de la main partenaire,
conditionnel à sa réponse 30–41, aux cartes du demandeur et au fit public annoncé.
Échantillonnage stratifié des cartes inconnues (aucune carte réelle de l'autre
main utilisée), pondération par la vraisemblance des enchères **publiques du
partenaire** selon la politique BRL-SL. L'estimation n'est pas une preuve : le
réseau déterministe n'est pas un modèle probabiliste calibré. Les projections
reconstituent toutes les réponses classiques aux As compatibles, sans inventer
une carte cachée. 16 365 assertions de comptage exact/échantillonnage/fit/absence
de carte du demandeur, 416 contrôles de conclusion réellement terminale : un
arrêt à 5/6/7 atouts ne doit pas être interprété comme une invitation par le
réseau natif. 47 415 +22 322 assertions de base encore réussies.

La variante conservatrice 24 échantillons par groupe ne réussit pas : 21 cas
ambigus sur quatre lots naturels, tous réellement ≥4 clés (sélection biaisée
par la demande de 4SA du réseau) ; Brier sur ces seuls positifs 0,722 prior
uniforme contre 0,004 vraisemblance des enchères, mais effectifs utiles souvent
très faibles et aucune preuve de gestion des négatifs. Le veto à 64 échantillons
puis l'adaptation à 192 ont été gelés avant seed neuf 410028. Le mot « adaptive »
dans le script correspond à une variante 192 échantillons par strate, pas à une
preuve de sécurité ; elle conserve le jugement réseau hors décision statistique
suffisamment assurée. La version « final » respecte les arrêts à l'atout.

| Lot naturel | Donnes | 4SA | Admissibles | Extended-plus-final | Posterior-veto-final | Posterior-adaptive-final |
|---|---:|---:|---:|---:|---:|---:|
| 181225 | 1000 | 189 | 25 | +18 | +18 | +18 |
| 281229 | 1200 | 220 | 24 | −36 | −36 | −36 |
| 291231 | 1500 | 320 | 32 | +6 | +6 | +6 |
| 310027 | 2000 | 386 | 51 | −55 | −33 | −20 |
| 410028, inédit après gel | 2200 | 435 | 57 | −37 | −15 | +7 |
| Total descriptif | 7900 | 1550 | 189 | −104 | −60 | −25 |

Le candidat 192 réduit nettement la perte par rapport au protocole précédent et
sur le lot inédit +7 IMP avec 47 chelems réussis sur 50, mais l'IC bootstrap du
gain moyen [-1,16 ; +1,39] chevauche zéro. Sur 189 cas : -25 IMP, 152 chelems
réussis sur 169 et IC [-0,83 ; +0,55]. Aucun chelem avec deux clés manquantes
sur les lots naturels ; un fit insuffisant à sept cartes reste identifié sur
le lot inédit (`1♠–2♦ ; 3♣–3♥ ; 4♣–4♠ ; 4SA`), motif de non-validation. Un
retour différé à une couleur ne doit pas être assimilé automatiquement à un fit.

### Stress contradictoire : il ne suffit pas d'imiter les 4SA naturels du réseau

Construction volontaire de 34 donnes 1M–3M–4SA, 17 avec moins de quatre clés et
17 avec au moins quatre, fit ≥9, ouvreur 16–21 H, répondant 8–12 H, camp ≥27 H.
Répartition des clés conditionnée dès le tirage (seed 410030, cible 17 par
cohorte, 2 487 184 tirages). L'ouverture de 4SA est imposée à l'identique au
comparateur dans ces positions synthétiques ; le baseline est la suite native
conditionnelle, **pas** une enchère autonome naturelle. Une première simulation
sans imposer le départ a été écartée, car elle ne comparait pas la même question.
En stress faible : les trois variantes terminales laissent encore 4 chelems avec
2 clés manquantes (les mêmes que le natif, 4 sur 17). Sur l'ensemble du stress :
−44 IMP, 7 chelems dont 2 réussis ; la variante stricte (sans décision ambiguë
optimiste) : 0 chelem deux clés manquantes, mais −49 IMP et seulement 1 chelem
réussi sur 2. Le réseau évalue très différemment la force visible d'une demande
4SA naturelle et d'une demande forcée : ne pas extrapoler ses probabilités à un
humain qui demande 4SA dans une position inhabituelle. **NE PAS PUBLIER**.

Conclusion : l'exactitude du décompte des cinq clés et des réponses est validée,
la qualité du jugement global et des réponses ambiguës ne l'est pas. Le gain
sur les lots indépendants n'établit pas l'absence de régression. Prochaine piste :
restreindre les accords au fit explicitement établi, et développer une stratégie
publique distincte pour l'initiateur humain ou robot, tester les compétitions et
arrêts sans ambiguïté. Ne jamais prétendre qu'un posterior est une garantie.

Rejouer les tests `test-keycard-public-posterior.cjs`, `test-brl-keycard-continuations.cjs` ;
probe naturel avec les cinq seeds, puis `compare-brl-keycard-experiment.cjs SL.bin natural.jsonl extended-plus-final,posterior-veto-final,posterior-adaptive-final`.
Stress : `node tests/probe-brl-sl-keycard-ambiguity.cjs SL.bin 410030 17` puis le
même comparateur, et variantes `extended-strict,posterior-strict,posterior-balanced`.
