# Creole français : contrat technique candidat (non activé)

Le profil expérimental n'est importé ni par PLAY, ni par son worker, ni par Railway. La branche native publiée ne change pas. Le banc V37 démontre une seule requête logique au modèle par tour, y compris les projections sémantiques. Le nouveau module `creole/v1/sef-single-call-adapter.mjs` rend cette règle testable avec un transport injecté; il n'appelle aucune URL. Il reçoit uniquement les 13 cartes du robot, les enchères publiques, le donneur et la vulnérabilité. Il prépare éventuellement une enchère publique équivalente et une liste de réponses légales.

## Transport à mettre en recette plus tard

- Worker et serveur utilisent chacun le même sélecteur pur `sef-masked-bid.mjs` : une seule évaluation ONNX ; les logits finites sont filtrées par la légalité et, si fourni, `allowedCalls`. Même ordre de départage que le moteur natif. Aucun appel de secours pour corriger une sortie.
- Contrat JSON candidat : `{position:{hand,dealer,vul,history,system,theirSystem},allowedCalls:[...]}` ; `allowedCalls` est absent en mode natif. Liste bornée, sans doublons, entièrement légale dans l'enchère virtuelle.
- Le worker natif étudié aujourd'hui ne connaît que `legalCalls` et renvoie le meilleur appel. L'adaptateur serveur actuel renvoie un appel sans masque ni négociation de capacité. **Il faut donc faire évoluer les deux côtés du contrat**, en isolant une version expérimentale et sans demander une seconde requête. Pas de modification ou déploiement Railway pendant la recherche.
- N'activer le profil que si le transport annonce explicitement la capacité masquée. Si elle est absente, pas de tentative de calcul masqué : erreur claire et pas de fallback silencieux. Le mode strict signale également conflit de convention / suite non couverte, sans proposer une fausse annonce à PLAY. En mode diagnostic uniquement, le banc continue pour mesurer les erreurs potentielles; ce n'est pas le comportement d'un produit prêt à publier.
- Même logique et masque en serveur et local. La bascule automatique entre eux devra intervenir entre deux annonces avec modèle et version du profil identiques, jamais au milieu d'une requête. Les versions expérimentales n'ajoutent pas de trafic Railway actuellement.

## Vérification

108 assertions (rotations, masque, une requête, impossibilité d'en envoyer deux, absence de mains cachées, erreurs explicites), 10 assertions du sélecteur pur. Le replay d'enchères réelles du banc vérifie que l'adaptateur reproduit le résultat avec la même sortie modèle, sans nouvelle inférence. Contrôle Top16 96 donnes/953 positions exact, checkpoint initial 684 donnes/7338 positions exact. Recette intégrale à exécuter sur le résultat V37 complet. Cela ne remplace pas une recette réseau réelle, une validation des accords de GC ni un verdict de niveau.
