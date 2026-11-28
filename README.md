# Hackathon Alan : AI Health Hack #2

**Alan x Qovery x AWS**, samedi 28 novembre 2026, au 117 quai de Valmy, Paris (bureaux d'Alan).

- 70 participants, équipes de 4 au plus ou en solo, démo devant un jury.
- Une piste principale santé, plus des défis annexes (pas encore publiés).
- 6 000 € de prix pour les meilleures équipes.
- Thème annoncé : « ship AI products that help people stay healthy » (la prévention, pas le diagnostic).

Pages : [Qovery](https://www.qovery.com/events/ai-health-hack-2-paris) · [Luma](https://luma.com/o1eopuwy) · [espace d'équipe](https://hackathon2026.qovery.com) · [Discord](https://discord.gg/Nn5YsPJSw)

Source des infos ci-dessous : le mail « AI Health Hack 2: everything you need » de Louis Marie (Luma), reçu le 27 novembre.

## Run locally

Lucide needs Node 24 and npm.

```bash
npm install
npm run dev      # the app on http://localhost:5173, the API server on :8080 behind Vite's proxy
npm test         # unit tests (Vitest)
npm run build    # type-check, then build the app into dist/
npm start        # the server alone: serves dist/, /api/* and /healthz on $PORT (default 8080)
```

With Docker:

```bash
docker build -t lucide .
docker run --rm -p 8080:8080 lucide
```

Hidden debug menu (jump to any section, reset the check-up): add `?debug` to the URL, tap the "Lucide" wordmark 5 times, or press Shift+D.

## Horaires

| Heure | Étape |
|---|---|
| 9h00 | ouverture, petit-déjeuner, formation des équipes |
| 9h30 | lancement (Thryve présente son jeu de données) |
| 10h00 | début du développement |
| 12h30 | déjeuner |
| **18h00** | **fin des soumissions** |
| 18h15 | premier tour de pitchs |
| 19h30 | pitchs finaux, 5 meilleures équipes |
| 20h15 | annonce des gagnants |

Il y a donc **8 heures de développement**, pas 12.

## Ce qui est fourni

- **Claude sur Amazon Bedrock** : Claude Sonnet et Claude Haiku (les deux lisent les images), embeddings Amazon Titan. Budget de 150 $ par équipe, payé par Qovery (en demander plus à Romaric ou Morgan sur place). La clé de l'équipe marche aussi dans Claude Code.
- **Déploiement sur Qovery** : un cluster Amazon EKS partagé, un projet par équipe. Qovery déploie depuis un dépôt GitHub, GitLab ou Bitbucket.
- **Données Thryve** : un an de données synthétiques de montres connectées pour 1 000 utilisateurs (pas, sommeil, fréquence cardiaque, VO2max), avec un README. Le lien et le mot de passe sont dans le mail. Le zip complet (274 Mo, trop gros pour le dépôt lui-même) est attaché à la release privée [`thryve-data`](https://github.com/nassim-arifette/alan-hackathon/releases/tag/thryve-data) : voir « Récupérer les données Thryve » plus bas. Usage limité au hackathon : garder le dépôt privé, ne pas copier les données ailleurs, les supprimer après l'événement. Essai gratuit de l'API Thryve : https://www.thryve.health/free-trial
- **Wi-Fi** : `alan-guest`, mot de passe affiché dans la salle.
- **Aide sur place** : Romaric et Morgan (Qovery), Daniel et John (Thryve), les organisateurs d'Alan. Questions de setup avant : Discord ou rphilogene@qovery.com.

## À faire ce soir

- [ ] Se connecter sur https://hackathon2026.qovery.com avec l'e-mail donné à Luma (ou GitHub), puis créer ou rejoindre l'équipe.
- [ ] Lancer les commandes de setup de l'espace d'équipe (agent de code, CLI Qovery, skill Qovery).
- [x] Créer un dépôt GitHub pour ce dossier : Qovery déploie depuis là ([nassim-arifette/alan-hackathon](https://github.com/nassim-arifette/alan-hackathon), privé).

## À faire samedi matin

- [ ] 9h00 : récupérer l'invitation Qovery par e-mail et la clé IA dans l'espace d'équipe.
- [ ] Demander le règlement sur le code préparé à l'avance.
- [ ] Relever les défis annexes annoncés au lancement, surtout ceux de Qovery, AWS et Thryve.
- [ ] Faire valider le récit et les garde-fous par les médecins d'Alan.

## Critères de l'édition précédente (avril 2026)

Quatre critères notés sur 10 : potentiel business, impact santé, innovation, pitch.
Il y avait aussi deux prix spéciaux, « Best Play » et « Best Precision ». Thryve était déjà dans le jury. Les gagnants et leurs points communs sont dans [IDEES.md](IDEES.md).

## Dans ce dossier

- [IDEES.md](IDEES.md) : toutes les idées étudiées, avec leur verdict.
- [PLAN.md](PLAN.md) : le projet retenu, les modules, le planning et le pitch.
- [docs/FAITS.md](docs/FAITS.md) : les chiffres médicaux vérifiés, avec leurs sources.
- [docs/THRYVE.md](docs/THRYVE.md) : ce que contient le jeu de données Thryve.
- [docs/PAPIERS.md](docs/PAPIERS.md) : les méthodes et API pour le pouls et le regard (idée précédente).

## Récupérer les données Thryve

```
gh release download thryve-data --repo nassim-arifette/alan-hackathon --dir data
```

Puis décompresser le zip dans `data/` et renommer le dossier `hackathon_thryve_wearable_data_1k` en `thryve`. Le dossier `data/` est ignoré par git.
