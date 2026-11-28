> **Remplacé le 28 novembre** : la référence est maintenant la spec en anglais, [.scratch/lucide/spec.md](.scratch/lucide/spec.md). Le produit s'appelle Lucide. Ce plan reste comme historique.

# Le projet : les sens contre la démence

> « 45 % des démences pourraient être évitées ou retardées. Les deux leviers les plus simples, l'audition et la vue, aucune montre ne les mesure. »

Décidé le 28 novembre, à la place du contrôle technique du corps. Pourquoi ce choix : voir les gagnants d'avril et la série 7 dans [IDEES.md](IDEES.md). Le nom du produit reste à trouver.

## Le problème

- La *Lancet Commission* de 2024 compte 14 facteurs de risque modifiables, qui pèsent ensemble environ 45 % des démences.
- La perte d'audition est, avec le LDL-cholestérol, le plus gros de ces facteurs (7 % chacun). La perte de vision non traitée pèse 2 %, l'inactivité physique 2 %.
- Aucune montre ne mesure l'audition ni la vue. Un test au casque et un test à l'écran, si.
- En France, les appareils auditifs et les lunettes du panier 100 % Santé sont pris en charge sans reste à charge avec une complémentaire responsable : l'action est concrète, et remboursée par Alan.

Ces chiffres sont en cours de vérification dans [docs/FACTS.md](docs/FACTS.md). On n'affiche aucun chiffre qui n'y soit pas confirmé.

## Le produit en une phrase

Un check-up de 5 minutes dans l'application Alan : ton audition au casque, ta vue à l'écran, ton activité vue par ta montre, puis les soins à faire et ce qu'Alan rembourse.

## Les 14 leviers, et comment on les renseigne

| Levier (Lancet 2024) | Part | Comment on le renseigne |
|---|---|---|
| Perte d'audition | 7 % | test de chiffres dans le bruit au casque (Smits 2004, version française de Jansen 2010) |
| Perte de vision non traitée | 2 % | acuité avec des E, écran calibré avec une carte bancaire |
| Inactivité physique | 2 % | pas par jour sur un an (Thryve), comparés aux seuils de del Pozo Cruz (JAMA Neurology 2022) |
| Les 11 autres | 34 % | questionnaire d'une minute : études, LDL, dépression, traumatisme crânien, diabète, tabac, tension, obésité, alcool, isolement, pollution |

Le sommeil ne fait pas partie des 14 leviers : on peut l'afficher à part, comme signal complémentaire.

## Parcours de démo (3 minutes, avec un juge)

1. **Accueil** : un cercle dont 45 % sont les 14 leviers, chacun à la taille de sa part. « Ces 45 % sont entre tes mains. »
2. **Ta montre** (Thryve) : tes pas sur un an, avec les deux seuils de l'étude sur la démence. Le levier « inactivité » se colore.
3. **Ton audition** : 2 minutes de chiffres dans le bruit au casque. Le levier « audition » se colore.
4. **Le moment wow** : le juge entend la salle comme il l'entendrait dans 15 ans sans appareil (presbyacousie simulée d'après la norme ISO 7029), puis « avec appareil ».
5. **Ta vue** : acuité à l'écran, puis la salle vue à travers une cataracte.
6. **Ton parcours** : les leviers colorés, et le parcours rédigé par Claude : bilan chez l'ORL, appareils 100 % Santé, objectif de pas, ce qu'Alan rembourse.

## Ce qu'on utilise de ce qui est fourni

- **Claude sur Bedrock** rédige le parcours. Les seuils et les règles de remboursement sont dans le code : Claude ne décide rien, il raconte (la recette de Coach Spark, 3e en avril).
- **Thryve** : l'historique de montre du membre de démo (pas, sommeil). On garde les identifiants de types de l'API Thryve (1000 Steps, 2000 SleepDuration…) pour pouvoir brancher l'API réelle ensuite. Les données sont dans la release `thryve-data` (voir [README.md](README.md)).
- **Qovery** : déploiement depuis ce dépôt GitHub, avec une URL publique pour la démo.
- Les embeddings Titan ne servent pas.

## Les limites de l'idée

- Pas de pourcentage de risque individuel : les parts du Lancet sont des parts de population.
- Le test d'audition n'est pas calibré (casque inconnu, chiffres en synthèse vocale) : le résultat est indicatif et oriente vers un ORL.
- Le test de vue dépend de la distance à l'écran.
- Le jeu de données Thryve est synthétique.

## Questions à trancher (au gril)

- Le nom du produit.
- L'équipe, et qui fait quoi.
- Audition : chiffres dans le bruit ou sons purs, et d'où viennent les enregistrements des chiffres.
- Simulateur : micro en direct ou extrait enregistré, et le bruit de la salle pendant la démo.
- Vue : quelle distance, quel écran, et la garde-t-on si on manque de temps.
- Le membre de démo dans les données Thryve.
- La pile technique : frontend, serveur, Bedrock, Docker pour Qovery.
- Qui fait valider le récit par un médecin d'Alan.

## Ordre de construction

1. Le squelette déployé sur Qovery, avec les données Thryve chargées.
2. Le test d'audition et le simulateur : le cœur de la démo.
3. L'écran de la montre (Thryve).
4. Le résultat : les 14 leviers et le parcours rédigé par Claude.
5. Le test de vue et le simulateur.
6. Le contenu médical sourcé, validé par un médecin d'Alan.
7. La vidéo de secours, le pitch, la soumission.

## Garde-fous à dire dans le pitch

- Un dépistage qui oriente vers un professionnel, jamais un diagnostic.
- Le micro et la webcam restent dans le navigateur : seuls les scores partent vers Claude.
- Les données de montre sont synthétiques (Thryve) : le dire.
