# Hackathon Alan : les sens contre la démence

Projet pour l'AI Health Hack #2 (Alan x Qovery x AWS, 28 novembre 2026). Le contexte est dans
`README.md`, les idées étudiées dans `IDEES.md`, le projet retenu dans `PLAN.md`.

## Règles du projet

- On repart de zéro : ce dépôt n'est pas une copie de Pulsar
  (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`). On y reprend seulement certains
  modules et certaines idées, au cas par cas.
- Pour chaque mesure, on implémente la méthode d'un papier publié, citée dans le code et dans la
  doc. Les versions de Pulsar du pouls par caméra et du suivi du regard manquaient de fiabilité :
  ne pas les reprendre telles quelles.
- Ce n'est pas un dispositif médical : chaque résultat oriente vers un professionnel, jamais vers
  un diagnostic.
- Chaque chiffre médical affiché ou dit au pitch doit être confirmé dans `docs/FAITS.md`.
- Les données Thryve sont réservées au hackathon : le zip est dans la release privée `thryve-data`,
  la copie locale `data/thryve/` est ignorée par git. Ne les copier nulle part ailleurs, et les
  supprimer après l'événement.

## Agent skills

### Issue tracker

Les tickets sont des fichiers markdown dans `.scratch/<feature>/` de ce dépôt. See `docs/agents/issue-tracker.md`.

### Triage labels

Les cinq labels par défaut : `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context : un `GLOSSARY.md` et `docs/adr/` à la racine. See `docs/agents/domain.md`.
