# Le projet : le contrôle technique du corps

> « Les astronautes passent un contrôle technique de leur corps tous les 30 jours. Toi, jamais. »

**On repart de zéro** (décision du 27 novembre). **Pulsar** (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`), notre application NASA Space Apps 2026, sert de source d'idées et de modules à reprendre au cas par cas, pas de base de code. Pour chaque mesure, on réimplémente la méthode du papier d'origine : dans Pulsar, le pouls par caméra et le suivi du regard n'étaient pas assez fiables. Le principe : **on te teste → on te montre ton futur → on te dit quoi faire, et ce qui est remboursé.**

La nouveauté face aux applications existantes, c'est la chaîne complète : les simulateurs existants montrent une maladie générique, nous on montre *ta* vue dans 20 ans, à partir de *ton* test, et ça débouche sur un rendez-vous.

## Modules de Pulsar dont on peut s'inspirer

Voir `src/selftests/catalog.ts` dans Pulsar. À refaire avec la méthode d'un papier : le pouls par caméra (`restingPulse`, `pulseRecovery`) et le suivi du regard (WebGazer).

| Module | Identifiant |
|---|---|
| Pouls au repos par caméra (rPPG) | `restingPulse` |
| Test de Ruffier (flexions + pouls) | `pulseRecovery` |
| Fréquence respiratoire par caméra | `breathingRate` |
| Netteté + grille d'Amsler | `vision` |
| Chiffres dans le bruit | `hearing` |
| Équilibre (caméra ou téléphone) | `balance` |
| Se lever 5 fois de la chaise | `sitToStand` |
| Dextérité | `dexterity` |
| Réaction, cognition | `reaction`, `cognition` |
| Suivi du regard | WebGazer (`src/app/webgazer.ts`) |
| Corps 3D, organes, visage | `src/body/` |
| Coach vocal et démonstrations 3D | `src/selftests/coach/` |

## Contraintes connues depuis le mail du 27 novembre

- **8 heures de développement** : de 10h à 18h, fin des soumissions à 18h.
- **Claude sur Bedrock** (Sonnet et Haiku, lecture d'images) avec 150 $ de budget, embeddings Titan.
- **Déploiement sur Qovery**, cluster EKS partagé. Aucun GPU n'est annoncé : on abandonne SAM 3, SAM 3D Body et HeAR.
- **Données Thryve** : un an de données de montres pour 1 000 utilisateurs (pas, sommeil, fréquence cardiaque, VO2max). Thryve est sur place et était dans le jury en avril.

## Comment on utilise ce qui est fourni

- **Claude (vision)** remplace SAM 3 pour l'audit anti-chute : il lit les photos d'un logement et liste les dangers. Il rédige aussi le bilan final et le parcours de soins à partir des scores.
- **Thryve** fournit l'historique de montre du membre. Dans la démo, on choisit un des 1 000 utilisateurs synthétiques comme « le membre connecté » : son pouls au repos sur un an (presque tous), son sommeil, ses pas, et son VO2max (309 utilisateurs seulement). Le contrôle technique croise la mesure du jour par caméra avec cette tendance : « ton pouls au repos est monté de 6 bpm en trois mois, et le test d'aujourd'hui le confirme ».
  - **Pas de percentiles sur la population** : le README du jeu de données dit que sa composition est fixée par construction et que les parts entre utilisateurs n'ont aucun sens.
  - On ne refait pas un coach sur données de montre : c'était le thème saturé d'avril.
  - Extrait dans `data/thryve/` (ignoré par git), sans le dossier `epoch/` (2,5 Go décompressé, le disque C: n'a que 2 Go libres).
- **Qovery** : l'application déployée dès la première heure, avec une URL publique pour la démo.

## À construire (8 heures)

Par ordre de priorité. Les quatre premiers font la démo, le reste est du bonus.

1. **Squelette + déploiement Qovery** : le parcours des stations, en ligne à 11h.
2. **Station cœur** : pouls au repos (VitalLens ou Shen AI, voir `docs/PAPIERS.md`), croisé avec la tendance sur un an du membre Thryve.
3. **Station vue + simulateur personnalisé** : grille d'Amsler et netteté, puis la webcam filtrée selon les résultats (shaders WebGL).
4. **Bilan final** : âge santé, radar, et parcours de soins rédigé par Claude (quel spécialiste, ce qui est remboursé).
5. **Station équilibre** : tenir sur une jambe et se lever de la chaise (MediaPipe).
6. **Bougie / souffle** par le micro.
7. **Audit anti-chute du logement** avec Claude vision.
8. **Station audition** : chiffres dans le bruit, puis conversation rejouée selon le score.
9. **Test des yeux** : anti-saccades avec SaccadeJS.
10. **Ruffier** avec le doigt sur la caméra du téléphone, **tremblement** par l'accéléromètre.

## Parcours de démo (3 minutes, avec un juge)

| Station | Test | Moment « wow » |
|---|---|---|
| 1. Cœur | pouls par la webcam | la courbe en direct, puis la tendance de ta montre sur un an |
| 2. Vue | Amsler + netteté | la salle filtrée comme avec un glaucome |
| 3. Équilibre | sur une jambe | le squelette en direct |
| Résultat | âge santé | le radar, les actions, ce qui est remboursé |

## Planning (équipe de 4)

| Créneau | Toi | Personne 2 | Personne 3 | Personne 4 |
|---|---|---|---|---|
| 9h–10h | former l'équipe, récupérer la clé IA et l'invitation Qovery | relever les défis annexes | faire valider le récit par les médecins d'Alan | parler à Thryve du jeu de données |
| 10h–11h | squelette de l'application | déploiement Qovery | maquette des écrans | chargement des données Thryve |
| 11h–14h30 | station vue + simulateur | station cœur | bilan final + radar | tendances Thryve, parcours de soins avec Claude |
| 14h30–16h30 | station équilibre | bougie ou audit du logement | intégration dans le bilan | contenu médical + sources |
| 16h30–17h30 | **gel du code**, tout brancher, vidéo de secours | | | pitch |
| 17h30–18h | soumission | | | répétition |
| 18h15 | premier tour de pitchs | | | |

## Garde-fous à dire dans le pitch

- Présenter chaque résultat comme « voici pourquoi aller voir un spécialiste », jamais comme un diagnostic.
- Pouls par caméra : la mesure la plus solide. Ne pas parler de tension ni d'hémoglobine.
- Dire ce qui sort du navigateur : les images envoyées à l'API de pouls et à Claude.
- Les données Thryve sont synthétiques : le dire, et ne jamais les publier ni les commiter.
- Préparer une vidéo de secours pour chaque station : lumière de la salle, bruit, micro.
