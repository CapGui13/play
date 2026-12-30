# Administration PLAY — 30 décembre 2026

Le 503 "history-unavailable" a été reproduit sur l'URL de production. L'interface précédente faisait en parallèle une lecture et une demande de migration, puis une deuxième lecture une fois la migration terminée, même si celle-ci l'était déjà. La cause précise du 503 de production n'est pas établie : les journaux du projet Vercel d'origine ne sont pas accessibles via le connecteur.

## Correction d'interface

- Lecture paginée séquentielle. Deux réessais temporisés au maximum par page, uniquement pour une erreur réseau ou HTTP transitoire ; aucun réessai sur 429/401/403. Délai borné à 12 s par tentative.
- Pas de demande d'import si `bootstrapDone` est déjà vrai ; import et lecture jamais simultanés. Pas de nouvelle demande en boucle après un échec.
- En cas d'échec d'une actualisation, conserver le dernier historique complet dans l'onglet, avec sa date et un avertissement explicite ; ni données partielles, ni cache persistant des pseudos.
- Les trois pages admin partagent la palette, les typographies de repli, les boutons et les bordures de PLAY. Navigation active uniforme, tableaux défilants dans leur conteneur. Liens et fonctionnalités existants conservés, jeu lui-même inchangé.

## Validation

Chromium réel avec routes API simulées : 503 transitoire/persistant, panne réseau, 429, pagination invalide et partielle, import terminé/inachevé, filtres, export CSV, maintien des données complètes et absence de requêtes simultanées. 12 recettes de mise en page (3 écrans × 1366/768/375/320), sans débordement horizontal du document. Isolation SW : 57 assertions ; network guard : OK. La gate d'artefact complet requiert le packaging et le poids BRL-SL, non inclus dans une recette locale admin. Aucune vraie requête de test sur Redis. La correction serveur est proposée séparément dans API-gen.
