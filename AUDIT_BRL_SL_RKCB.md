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
