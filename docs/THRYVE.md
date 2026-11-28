# Analyse du jeu de données Thryve

Analyse du 28 novembre 2026 sur `users.csv` et `daily/` (copie locale dans `data/thryve/`, voir le README) (1 000 utilisateurs, année 2025, 1,3 million de lignes). Le dossier `epoch/` (données par quart d'heure et phases de sommeil) n'a pas été analysé : il fait 2,5 Go décompressé, et il est dans le zip de la release `thryve-data`.

Rappel : les données sont synthétiques, sans aucun score ni diagnostic. La composition de la population est fixée par construction, donc les parts entre utilisateurs n'ont pas de sens. Ce qui a du sens, c'est l'évolution d'un utilisateur dans le temps.

## Ce qu'il y a dedans

| Mesure | Couverture | Médiane | Remarque |
|---|---|---|---|
| Pas par jour | tous | 7 442 | |
| Durée de sommeil | tous | 6 h 49 | heures de coucher et de lever aussi |
| Pouls au repos | 998 sur 1 000 | 60 bpm | |
| VO2max | 309 sur 1 000 | 40 | surtout Garmin et Fitbit |

Un utilisateur a en moyenne 284 jours de données. Un sur dix a un trou de 10 jours ou plus, le plus long fait 116 jours.

## Les signaux qu'on y trouve

1. **Des épisodes de pouls au repos élevé.** 759 épisodes d'au moins 3 jours au-dessus de la normale de la personne (plus de 2 écarts-types sur 28 jours glissants), chez 391 utilisateurs. Le pouls y est en moyenne 6 bpm au-dessus, et le sommeil 21 minutes plus court. Les jours à plus de 3 écarts-types sont 4 fois plus fréquents que dans du bruit pur : ces épisodes ont été mis là exprès.
2. **Ils s'annoncent.** Le pouls commence à monter 3 à 5 jours avant de franchir le seuil (+1 bpm à J-5, +2 à J-1). On peut donc alerter tôt.
3. **Les pas ne chutent pas pendant ces épisodes.** Ce n'est pas la signature classique d'une maladie : on ne peut pas dire « tu es malade ».
4. **Des dérives lentes.** Entre le début et la fin de l'année, 2 % des utilisateurs gagnent 6 bpm de pouls au repos, et 2 % perdent 3 700 pas par jour. 17 utilisateurs cumulent +4 bpm et −1 500 pas (par exemple U0239, U0303, U0340).
5. **Un pouls qui dépend de la veille.** La corrélation d'un jour au suivant est de 0,47 : une tendance se lit vraiment.
6. **Une saison.** Le pouls au repos est plus haut en décembre et plus bas en juillet, le sommeil plus court en juin.
7. **Un rythme de semaine.** On dort plus le week-end (surtout le dimanche) et on marche plus le samedi.
8. **Des couche-tard irréguliers.** 200 utilisateurs ont une heure de coucher qui varie de 2,6 h d'écart-type (contre 1,5 h pour les autres) et dorment 40 minutes de moins.
9. **Le lien sommeil → pouls est faible** (−0,09) : ne pas bâtir une idée dessus.
10. **VO2max et pouls au repos sont liés** entre utilisateurs (−0,49), comme attendu.

## Ce que ça permet

- Détecter un épisode de pouls élevé quelques jours avant son pic, par personne.
- Repérer un déconditionnement lent (pouls qui monte, pas qui baissent).
- Mesurer l'irrégularité du sommeil et le décalage du week-end.
- Traiter un trou de données comme un signal (la personne a arrêté de porter sa montre).

## Ce que ça ne permet pas

- Aucun diagnostic ni validation : il n'y a pas d'étiquette.
- Aucune comparaison à une population réelle.
