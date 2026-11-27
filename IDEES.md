# Les idées étudiées

Légende : ✅ libre · 🟡 ça existe ailleurs, mais c'est encore jouable · ❌ déjà fait, à éviter

On a comparé avec deux hackathons récents :
- **Alan x Mistral : AI Health Hack**, 11 avril 2026, 24 projets ([galerie](https://alan-x-mistral-health-hack.devpost.com/project-gallery)).
- **Adopt AI for Health**, 13 au 15 novembre 2026, 13 défis, organisé par Artefact, Hacking Health Camp et Unaite (sans Alan) ([défis](https://hackathons-artefactadoptai.agorize.com/fr/challenges/hackathon-adopt-ai-for-health/pages/defis?lang=fr)). Prix principal : défi ANDAR (jungle administrative). Liste officielle des lauréats le 4 décembre.

## Thèmes saturés en avril (à éviter)

Wearables avec un coach IA (Nutrimo, CST, Ailan, Vital ×2, Signa), agents vocaux qui appellent les membres (HeyMo, Alan context), lecture de PDF médicaux (Mia, Signa), nutrition, sommeil, santé mentale (innervoice, Aura), médicaments (Alan Med, Mora), enfants (Babycare, HealthDecoded), suivi après une consultation (Hippo, Arwen).

## Série 1 : premières idées

| Idée | Verdict | Pourquoi |
|---|---|---|
| Compte-rendu de consultation → plan de prévention (AutoDoc) | ❌ | Hippo, Arwen, HeyMo |
| Lettre de prévention personnalisée | ❌ | Ailan, Vital |
| Bilan de santé vocal hebdomadaire | ❌ | HeyMo, Alan context, Coach Spark |
| Santé au travail sur ordinateur | ❌ | Alan context |
| Médicaments, interactions | ❌ | Alan Med, Mora |
| Traducteur d'analyses de sang | ❌ | Signa, Mia |
| Santé mentale avec orientation vers un psy | ❌ | innervoice, Aura |

## Série 2

| Idée | Verdict | Pourquoi |
|---|---|---|
| Reste à charge avant les soins (photo de devis) | ✅ | cœur du métier d'Alan, mais pas visuel |
| Arbre de santé familial → dépistage | ✅ | pas visuel |
| Aidants d'un parent âgé | ✅ | libre |
| Ménopause et endométriose | 🟡 | Mia ne couvrait que la fertilité |
| Santé en voyage | ✅ | impact plus faible |

## Série 3 : idées visuelles

| Idée | Verdict | Pourquoi |
|---|---|---|
| Âge physique mesuré par caméra (MediaPipe) | ✅ | de la recherche existe (vidéos sit-to-stand, Stanford 2023), aucun produit grand public trouvé |
| Jumeau 3D avec curseurs d'habitudes | ✅ | libre |
| Pouls lu sur le visage (rPPG) | 🟡 | Lifelight (dans l'application de l'assureur DKV), Circadify |
| Carte de l'accès aux soins | ❌ | défis 8 et 10 d'Adopt AI |
| Miroir du futur (vieillissement du visage) | 🟡 | nombreuses applications, délicat éthiquement |

## Série 4 : technologies

| Idée | Verdict | Pourquoi |
|---|---|---|
| Contrôle technique en 4 tests | ✅ | aucune combinaison de ce type trouvée |
| Scoliose par photo du dos | 🟡 | grand prix de Cornell 2026 |
| Marche d'un parent filmée → risque de chute | 🟡 | une application allemande existe |
| Saccades par webcam | ✅ | seulement de la recherche |
| Toux avec Google HeAR | 🟡 | Swaasa (tuberculose) |
| Grains de beauté avec MedGemma | 🟡 | idée très courante |
| Voix → humeur (Kintsugi) | ❌ | trop proche d'innervoice et Aura |

## Série 5 : idées originales

| Idée | Verdict | Pourquoi |
|---|---|---|
| Simulateur de vue (glaucome, DMLA) | 🟡 | iSee, Eye Disease Simulator, NEI, See Now. Original seulement s'il est personnalisé par un test |
| Téléphone stéthoscope | 🟡 | Stethophone |
| Wi-Fi qui voit respirer | 🟡 | encore de la recherche, risqué (ESP32) |
| Clavier qui repère Parkinson | 🟡 | nQ Medical (MIT) |
| Livre d'histoires médical pour enfants | 🟡 | Dream Kid AI, Cartoon Care, PreOpApp Kids |
| Débitmètre urinaire par le son | 🟡 | proudP |
| Glycémie par la voix | ❌ | preuves trop faibles |

## Série 6 : avec SAM (Meta)

| Idée | Verdict | Pourquoi |
|---|---|---|
| Audit anti-chute du logement en vidéo (SAM 3) | ✅ | rien trouvé |
| Avatar 3D de son corps à partir d'une photo (SAM 3D Body) | ✅ | précision limitée selon Meta |
| Suivi d'une cicatrice ou d'une plaie par photo (SAM 3) | ✅ | libre |
| Plaque dentaire par selfie (SAM 3) | 🟡 | une équipe « DentR » était à Adopt AI |

SAM 3 est faible sur l'imagerie médicale sans entraînement : à utiliser sur des images du quotidien.

## Combinaisons

| Combinaison | Verdict |
|---|---|
| **Contrôle technique du corps et des sens** (retenue, voir [PLAN.md](PLAN.md)) | ✅ Health Checks et SuperSenses testent les sens, mais aucune ne combine test, simulation du futur personnalisée, âge santé et parcours de soins |
| Ton téléphone est un labo (stéthoscope, selfie, toux) | 🟡 chaque module existe déjà comme produit |
| Veiller sur un parent (Wi-Fi, marche, clavier) ou bilan anti-chute (SAM 3 + MediaPipe) | ✅ libre, mais le Wi-Fi est risqué |
