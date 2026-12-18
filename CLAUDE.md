# Lootopia, frontend

Prototype de chasse au trésor par étapes pour le client Out of Cache (projet fil rouge M2, équipe de 4). Un Organisateur crée et publie une chasse, un Joueur la rejoint, valide les étapes une à une et gagne un badge. Le site web sert aux deux rôles et doit être responsive (360 px) et accessible.

## Avant toute tâche

Lire la page Confluence « État de l'application » (espace LOOT, page 2359298). Elle décrit ce qui fonctionne réellement sur `develop` dans les deux dépôts (un élément marqué « en revue, PR » attend la fusion de sa pull request ; écrans livrés, routes de l'API disponibles, composants existants), ce qui n'existe pas encore et les pièges connus. Ce fichier ne donne que les repères stables ; l'état du projet vit dans Confluence et le travail en cours dans Jira.

## Dépôts

- lootopia-frontend (ce dépôt) : React + TypeScript (Vite), React Router, TanStack Query. GitHub : RenaissanceLootopia/lootopia-frontend.
- lootopia-backend : Spring Boot 4, Java 21, PostgreSQL. Son CLAUDE.md contient le contexte complet du projet, les epics et l'historique des sprints.
- Une application mobile Expo pour le Joueur viendra plus tard.

## Où trouver quoi

- Cahier des charges : `02-cahier-des-charges.md` dans lootopia-backend, en local seulement (ignoré par git). Source de vérité pour les EF-xxx, RG-xx, ENF-xxx et CR-xx.
- Décisions d'architecture : `docs/adr/` dans lootopia-backend (bientôt dans Confluence). À lire en priorité : ADR-002 (jetons), ADR-003 (format des erreurs), ADR-004 (stack frontend).
- Backlog : Jira, projet LOOT sur jasonngueguim.atlassian.net (tableau 2). Les stories front ont le label `frontend` (et `design` pour le travail de design) et un titre qui commence par [Front]. Sprint en cours : « LOOT Sprint 4 » (18/12/2026 au 15/01/2027, label `sprint-4`, LOOT-388 à LOOT-410). Les tickets au titre `[Décision]` sont des Spikes à trancher en équipe avec leurs questions guidées ; une story front qui en dépend (par exemple l'étape chronométrée) attend la décision. Les tickets LOOT-338 à LOOT-350 ont été supprimés : ne pas les chercher.
- Documentation d'équipe : Confluence, espace LOOT. Pages de référence : « État de l'application » (2359298), « Routes de l'API » (2424834) pour le contrat des routes à appeler, « Modèle de données » (2424853), « Conventions » (589825), et une page par sprint, par exemple « Sprint 4 : parcours Joueur, étape chronométrée et recette » (3473434).
- Maquettes : `docs/maquettes` (README avec la liste des 71 états, les messages et l'inventaire des composants). Charte : `docs/charte-graphique.md` et `brand/`.

## Règles propres au front

- L'URL de l'API vient de `VITE_API_URL`.
- Un seul client HTTP : il ajoute le jeton d'accès et fait un refresh automatique sur un 401 (ADR-002). Jeton d'accès en mémoire, jeton de rafraîchissement dans le localStorage.
- Une seule fonction traduit les erreurs RFC 9457 de l'API en messages pour l'utilisateur (DOC-02 §8, ADR-003). Jamais de détail technique affiché.
- Aucun état de progression gardé côté client : on redemande toujours la participation à l'API (RG-12).
- Tous les textes visibles sont en français. Chaque champ a un libellé, tout se fait au clavier, pas de défilement horizontal à 360 px.
- Pas de `dangerouslySetInnerHTML`.
- Chaque exigence vérifiée par un test y est citée au format exact `EF-001`, `RG-01` ou `ENF-001` (trois chiffres pour EF et ENF, deux pour RG), dans le titre du `it` (ou d'un `describe` si tout le bloc la vérifie), par exemple `it('bloque après 5 échecs (RG-23)', ...)`. Ces citations alimentent la matrice de traçabilité (`npm run tracabilite`, page Confluence « Traçabilité des exigences ») ; détail dans « Conventions ».
- Les types des requêtes et réponses de l'API viennent du contrat : `Schema<'NomDuSchema'>` (`src/api/schema.ts`). Ne jamais écrire à la main un type qui recopie un schéma du contrat, ni modifier `src/api/schema.gen.ts` ou `openapi/openapi.json`. Si un schéma manque ou a changé, lancer `npm run api:sync` (voir le README).

## Conventions

- Les messages de commit et les titres de PR suivent Conventional Commits et se terminent par la clé Jira, par exemple `feat(auth): ajouter la connexion LOOT-352`. Marquer une incompatibilité avec `!` dans le titre ou un pied de page `BREAKING CHANGE:`. Les règles de livraison sont décrites dans [ADR-006](https://github.com/RenaissanceLootopia/lootopia-backend/blob/develop/docs/adr/0006-versionnement-semantique.md).
- Le contrôle de ces titres et la publication des versions vivent dans le dépôt commun RenaissanceLootopia/lootopia-ci (actions `conventions` et `release`, [ADR-012](https://github.com/RenaissanceLootopia/lootopia-backend/blob/develop/docs/adr/0012-ci-commune.md)), appelé par les deux dépôts avec un tag figé. Une correction s'y fait une fois, puis chaque dépôt passe au nouveau tag. Seul `.release/version.mjs` reste ici.

Pour réaliser une story, utiliser le skill `/story LOOT-xxx` (`.claude/skills/story/SKILL.md`).

- Les branches de travail partent de `develop` et suivent le format `feature/LOOT-xxx/description-courte` pour une story ou une tâche, et `fix/LOOT-xxx/description-courte` pour un bug. Les pull requests des tickets visent `develop`. Les livraisons passent par une PR de `develop` vers `main`.
- Les commits et pull requests sont au nom du développeur, sans aucune mention de Claude (réglé dans `.claude/settings.json`).
- Jamais de tiret cadratin ni demi-cadratin dans le code, les commits, les PR, Jira ou Confluence.
- Aucun secret dans le dépôt.
- Pour créer une story, utiliser `/jira-story`. Les sprints se préparent avec le skill `/sprint` du dépôt backend.
- Une story qui ajoute un écran, une route front ou un composant partagé met à jour la page Confluence « État de l'application ». La mise à jour se fait dès l'ouverture de la pull request, avec la mention « en revue, PR frontend #n » ; le skill `/story` retire ces mentions au début de la story suivante, une fois la PR fusionnée. Sans cette mention, un élément décrit dans Confluence est fusionné sur `develop`.
