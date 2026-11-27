# Papiers de référence : pouls par caméra et suivi du regard

Recherche du 27 novembre 2026. Les chiffres viennent des papiers eux-mêmes, sauf mention contraire. Rien n'a été testé chez nous.

## Pourquoi Pulsar n'était pas fiable

- **Pouls.** Pulsar est passé de VitalLens 0.5.1 (méthodes POS et CHROM en local) à EfficientPhys entraîné sur UBFC-rPPG, par fenêtres de 31 images. Son rapport de test (`docs/RPPG_TEST_REPORT.md` dans Pulsar) note des harmoniques fausses vers 211–215 bpm, une « confiance » de 1 même sur du bruit, un échec complet à cadence variable (18–25 images par seconde), et aucune validation sur une vraie personne.
- **Regard.** Pulsar utilise WebGazer (Papoutsaki, 2016) : une régression ridge sur les images des yeux, précise à quelques centimètres, qui dérive avec le temps.

## Pouls par caméra

### Choix principal : ME-rPPG

- Papier : Wang et al., « Memory-efficient Low-latency Remote Photoplethysmography through Temporal-Spatial State Space Duality », [arXiv 2504.01774](https://arxiv.org/abs/2504.01774) (2025).
- Code : [KegangWangCCNU/ME-rPPG](https://github.com/KegangWangCCNU/ME-rPPG), licence MIT. Le dépôt fournit `model.onnx` et `state.json`.
- Démo dans le navigateur, sans GPU : [rppgdemo.kegang.wang](https://rppgdemo.kegang.wang/), source dans [Health-HCI-Group/ME-rPPG-demo](https://github.com/Health-HCI-Group/ME-rPPG-demo).
- Fonctionnement : inférence image par image avec un état, sur un visage recadré en 36×36. Pas de fenêtre fixe, donc pas de saut aux bords de fenêtre.
- Chiffres du papier : 3,6 Mo de mémoire, 9,46 ms de latence, 50,2 % d'erreur en moins sur MMPD (le jeu de données difficile : mouvements, peaux variées, éclairages).
- Entraîné sur RLAP.

### À garder à côté

- **POS** (Wang et al., IEEE TBME 2017, [doi](https://doi.org/10.1109/TBME.2016.2609282)) : méthode classique sans apprentissage. Utile comme deuxième avis : on n'affiche un pouls que si ME-rPPG et POS sont d'accord à quelques battements près.
- **Seuil de qualité** : rapport signal sur bruit spectral, et refus d'afficher sous le seuil. Une « confiance » de 1 par défaut est interdite.
- **RhythmFormer** : le plus régulier dans les comparaisons entre jeux de données qu'on a vues (8,98 de MAE sur MMPD entraîné sur PURE, contre 10,31 pour PhysMamba, selon le papier [BeatFormer](https://arxiv.org/pdf/2507.14885)). Plus lourd : à garder pour un serveur, pas pour le navigateur.
- **VitalLens 2.0** ([arXiv 2510.27028](https://arxiv.org/pdf/2510.27028)) : meilleurs chiffres publiés, mais c'est une API payante et les images partent sur un serveur.

### Pour le test de Ruffier : le doigt, pas le visage

Juste après 30 flexions, le visage bouge et la personne respire fort : c'est le pire cas pour le pouls par caméra. Le doigt posé sur la caméra arrière du téléphone avec le flash (mesure par contact) est plus robuste : dans le jeu de données [M³PD](https://arxiv.org/html/2511.02349v1), la vue du doigt donne le meilleur résultat (8,6 bpm de MAE) et le visage tenu à la main est nettement moins bon. Une ceinture Bluetooth reste la référence.

### Conditions de mesure

L'étude « rPPG in the wild » ([PMC11362249](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11362249/), 2024) montre que de mauvaises conditions d'enregistrement dégradent fortement la précision. Il faut guider l'utilisateur : lumière de face, pas de fenêtre derrière, immobile, 30 images par seconde stables.

### Validation à faire

Comparer avec un oxymètre de doigt sur au moins 5 personnes, au repos et après effort, avant la démo.

## Suivi du regard

### Deux besoins différents

1. **Où la personne regarde à l'écran** (point de regard).
2. **Quand et dans quel sens l'œil bouge** (saccades). C'est ce qui sert au dépistage neurologique, et ça ne demande pas le point de regard.

### Point de regard : WebEyeTrack

- Papier : Davalos et al., « WebEyeTrack: Scalable Eye-Tracking for the Browser via On-Device Few-Shot Personalization », [arXiv 2508.19544](https://arxiv.org/abs/2508.19544), ECCV 2026.
- Code : [RedForestAI/WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack), licence MIT, paquet npm `webeyetrack` (TensorFlow.js). Modèle BlazeGaze de 670 Ko, calibré sur l'appareil avec quelques points.
- Face à WebGazer sur 20 minutes : l'erreur de WebEyeTrack passe de 7,24 à 8,72 cm, celle de WebGazer de 7,79 à 11,62 cm. Le gain porte sur la dérive, pas sur la précision de départ.
- 2,32 cm d'erreur sur GazeCapture selon un résumé tiers.

**Limite à assumer** : une mesure indépendante de 2026 (« Measuring Browser Webcam Gaze Honestly », [arXiv 2608.11566](https://arxiv.org/html/2608.11566)) trouve environ 11° d'erreur pour WebGazer et 8° pour une chaîne FaceMesh + régression à noyau. Le regard par webcam reste précis à quelques centimètres. On ne peut pas en faire un outil de mesure fine.

### Saccades : la méthode du MIT

- Lai et al., « Measuring Saccade Latency Using Smartphone Cameras », [IEEE JBHI 2020](https://ieeexplore.ieee.org/document/8703178/).
- Même équipe, « App-Based Saccade Latency and Directional Error Determination Across the Adult Age Spectrum », [IEEE TBME 2022](https://incci.mit.edu/wp-content/uploads/2024/07/App-Based_Saccade_Latency_and_Directional_Error_Determination_Across_the_Adult_Age_Spectrum.pdf) : pro-saccades et anti-saccades, latence et taux d'erreur de direction.
- Leur exigence : **240 images par seconde** (mode ralenti du téléphone, soit environ 4 ms de résolution) et moins de 5 ms d'écart entre l'affichage de la cible et la vidéo. Leur poster de 2018 dit qu'il faut 240 images par seconde pour dater le début d'une saccade.
- Résultat : des distributions de latence quasi identiques à celles d'une caméra rapide.

**Conséquence pour nous** (notre déduction, pas un résultat publié) : une webcam à 30 images par seconde donne une image toutes les 33 ms, pour une latence de saccade d'environ 200 ms. C'est trop grossier pour mesurer une latence de façon fiable. Deux options :
- **Taux d'erreur de direction en anti-saccade** : la personne doit regarder à l'opposé de la cible, et on compte les fois où l'œil part du mauvais côté. Il suffit de connaître le sens du mouvement, ce qui tient à 30 images par seconde avec la position de l'iris (MediaPipe Iris).
- **Latence** : seulement avec un téléphone en mode ralenti à 240 images par seconde, analysé après coup, ou affichée comme indicative.

L'étude webcam de Carleton sur la commotion ([Zenodo](https://zenodo.org/records/17517309)) ne porte que sur 9 témoins et 9 patients : trop petite pour s'appuyer dessus.

## API et SDK prêts à l'emploi (ajout du 27 novembre)

Chiffres annoncés par les éditeurs, non vérifiés par nous.

### Pouls

| Produit | Ce que c'est | Précision annoncée | Accès |
|---|---|---|---|
| [Shen AI](https://shen.ai/sdk) | SDK web (navigateur), pouls, variabilité cardiaque, respiration, tension. Marqué CE classe IIa (dispositif médical) | 0,14 bpm d'erreur moyenne face à un ECG, mesure de 60 s, 132 personnes ([leur étude](https://shen.ai/blog/how-accurate-is-shen-ai)) | sur licence, [bac à sable](https://playground.shen.ai/) public ; aucun essai gratuit trouvé |
| [VitalLens API](https://www.rouast.com/api/) | API REST + paquet npm `vitallens` (MIT). Les images partent sur leur serveur | 1,57 bpm sur leur jeu de 422 personnes | gratuit : 20 000 images par mois, environ 40 mesures, modèle 1.1 sans variabilité cardiaque ; 19 $ par mois pour le modèle 2.0 |
| [Circadify](https://circadify.com/api) | SDK web avec composants React | non trouvée | prix non trouvés |
| [Binah.ai](https://www.binah.ai/sdk/) | SDK, web sur Chrome mobile et Safari | non trouvée | sur contrat |

Deux études indépendantes de 2026 confirment que le pouls par webcam est fiable (78,7 bpm contre 80,2 à l'ECG, [PMC13407969](https://pmc.ncbi.nlm.nih.gov/articles/PMC13407969/)), mais que la variabilité cardiaque individuelle reste indicative ([Springer](https://link.springer.com/article/10.3758/s13428-026-02953-x)).

### Regard

Aucune API commerciale clairement meilleure n'est ressortie. La meilleure piste est une bibliothèque ouverte :

- **[SaccadeJS](https://github.com/jspsych/saccadejs)** (de Leeuw et al., 2026, équipe jsPsych) : suivi du regard par webcam conçu pour les expériences chronométrées. Repères MediaPipe, modèle ONNX sur les yeux, calibration par personne. Elle **mesure le retard entre l'écran et la caméra**, ce qui aligne les échantillons de regard sur l'horloge de l'expérience : c'est le point faible de toutes les autres pour un test de saccades. Comparée à WebGazer sur les mêmes images dans leurs données. Demande WebGPU et environ 30 Mo au premier chargement.
- [GazeFollower2](https://github.com/GanchengZhu/GazeFollower2) : SDK web ouvert, API compatible WebGazer, précision non trouvée.
- Eyedid (ex-SeeSo), GazeCloudAPI, RealEye : non vérifiés.

## Décisions proposées

| Mesure | Méthode | Source |
|---|---|---|
| Pouls au repos | Shen AI si on obtient une licence à temps, sinon VitalLens API (gratuit), avec ME-rPPG en local comme secours hors ligne | éditeurs, arXiv 2504.01774 |
| Pouls du Ruffier | doigt sur la caméra du téléphone avec le flash | M³PD |
| Point de regard et test des yeux | SaccadeJS (à défaut WebEyeTrack) | de Leeuw et al. 2026 |
| Test des yeux | anti-saccades, taux d'erreur de direction | TBME 2022 |
