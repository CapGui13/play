# Correspondance des profils natifs aux conventions françaises

Recette ciblée : 45 positions tirées des mains du dossier d’arbitrage, reposées donneur Nord, non vulnérables et historique public. Les profils partenaire et adversaires sont identiques dans cette sonde. 33 profils × 45 positions = 1 485 inférences sur le modèle ONNX/WASM précisément épinglé, sans Railway ni jeu en ligne. Une correspondance sur une annonce n’établit ni la signification de toute la séquence, ni la performance IMP ; cet échantillon ne mesure pas la force de jeu.

|Profil|Concordances / 45|Blackwood /12|Stayman /10|Mineurs /5|1SA NF /3|Roudi /2|Multi-Landy /6|
|---|---:|---:|---:|---:|---:|---:|---:|
|ep_sayc|28|6|4|1|3|2|6|
|ep_ben|28|6|4|1|3|2|6|
|ep_robo-sayc|28|6|4|1|3|2|6|
|SAYC|27|4|5|1|3|2|6|
|brl_sl|27|8|8|1|1|1|2|
|ep_shark-sayc|27|6|4|1|3|2|5|
|ep_bluechip-sayc|27|5|4|1|3|2|6|
|ep_wj|26|7|3|1|3|2|6|
|wb5|25|8|5|1|2|2|3|
|ep_prec|25|6|4|1|3|2|6|
|ep_wb5|25|5|3|1|3|2|5|
|ep_qplus-21gf|25|5|4|1|3|1|5|
|ep_brill|25|8|5|1|2|2|3|
|ep_lia-21gf|24|6|4|1|1|2|4|
|ep_ben-21gf|23|6|4|1|0|2|4|
|ep_meadowlark|23|6|4|1|0|2|4|
|ep_ben-ucbc|23|6|4|1|0|2|4|
|ep_wbridge5-21gf|23|6|4|1|0|2|4|
|gib_bbo|22|5|7|1|0|1|2|
|ep_acol|22|6|4|0|3|1|4|
|2/1|21|4|4|1|0|2|3|
|ep_gib|21|5|4|1|0|2|3|
|ep_gib-21gf|21|5|4|1|0|2|3|
|ep_21gf|20|4|4|1|0|2|3|
|brl_fsp|15|5|5|1|0|0|2|
|hi52k|8|1|3|0|0|0|2|
|VieNNa|7|1|3|0|0|0|2|
|D75|7|1|2|0|0|0|2|
|e2b|7|1|2|0|0|0|2|
|E49B|7|1|3|0|0|0|2|
|hi3_lo|7|1|3|0|0|0|2|
|E46|6|1|2|0|0|0|2|
|E28|4|1|2|0|0|0|0|

Aucun profil natif ne respecte tous les accords (max 28/45). GIB-BBO 22/45, WBridge5 (wb5) 25/45. BRL-SL atteint 8/12 en Blackwood et 8/10 en Stayman, mais seulement 2/6 en défense sur 1SA. Plusieurs profils SAYC atteignent 6/6 sur les six premières interventions demandées ; leurs suites ne sont pas prouvées. Le meilleur score d’accord n’est pas un argument suffisant pour remplacer le profil GIB-BBO dont le classement de performance a été établi sur d’autres donnes. Développer un profil cohérent et le valider sur enchères complètes, puis comparer les résultats.

Reproduction : `node tests/sef-native-profile-bench.mjs resultat.json` (assets exacts du dépôt ; éventuellement CREOLE_ORT_DIR et CREOLE_MODEL). Résultat généré : chaque profil, les réponses individuelles et les concordances par famille.
