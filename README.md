# Lootopia, site web

Site React + TypeScript (Vite) de Lootopia, pour les rôles Joueur et Organisateur. Le contexte du projet et les règles de développement sont dans `CLAUDE.md`.

## Prérequis

- Node.js 22.12 ou plus récent
- L'API (dépôt lootopia-backend) qui tourne sur `http://localhost:8080` pour les écrans qui l'appellent

## Installation

```sh
npm install
cp .env.example .env
npm run dev
```

Le site s'ouvre sur `http://localhost:5173`. Il appelle directement l'API sur `http://localhost:8080/api`, qui autorise cette origine par CORS (variable `FRONTEND_URL` du backend). Les pages qui appellent l'API ont besoin du backend lancé.

## Variables d'environnement

| Variable       | Exemple                     | Rôle                                                                                       |
| -------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `VITE_API_URL` | `http://localhost:8080/api` | Adresse de base de l'API, sans barre finale. Valeur par défaut si la variable est absente. |

## Commandes

| Commande                | Effet                                                              |
| ----------------------- | ------------------------------------------------------------------ |
| `npm run dev`           | Serveur de développement                                           |
| `npm run lint`          | Analyse du code (ESLint)                                           |
| `npm run format`        | Met en forme le code (Prettier)                                    |
| `npm run format:check`  | Vérifie la mise en forme sans rien modifier                        |
| `npm run typecheck`     | Vérification des types                                             |
| `npm run test`          | Tests (Vitest et Testing Library)                                  |
| `npm run test:coverage` | Tests avec mesure de la couverture, rapport dans `coverage/`       |
| `npm run build`         | Build de production dans `dist/`                                   |
| `npm run verify:build`  | Vérifie que la page `/demo` est absente de `dist/`                 |
| `npm run tokens`        | Régénère `src/styles/tokens.css` depuis `src/theme/tokens.ts`      |
| `npm run api:sync`      | Met à jour la copie du contrat de l'API et régénère ses types      |
| `npm run api:generate`  | Régénère les types depuis la copie du contrat, sans la télécharger |
| `npm run api:check`     | Vérifie que les types générés correspondent à la copie du contrat  |
| `npm run tracabilite`   | Affiche la matrice des exigences citées dans les tests             |
| `npm run check`         | Toutes les vérifications à la suite, à lancer avant chaque commit  |

## Organisation

```
src/
├── api/          client HTTP unique, session, traduction des erreurs, TanStack Query, types générés du contrat
├── auth/         contexte de session et gardes de route (connecté, rôle)
├── components/   un dossier par composant : Layout/, ErrorMessage/, composants de base (ui/<Nom>/) ; navigation.ts (liens par rôle)
├── pages/        un dossier par écran (`Nom/Nom.tsx`, `.css`, `.test.tsx`) (E-01 à E-12), démonstration (DemoPage/)
├── styles/       styles globaux, polices et variables de design générées
├── theme/        variables de design (TypeScript), choix du thème clair ou sombre
├── test/         configuration et utilitaires de test
└── routes.tsx    déclaration des routes
openapi/          copie du contrat OpenAPI du backend
scripts/          génération des variables CSS, vérification du build, test de synchronisation, mise à jour du contrat, matrice de traçabilité
```

## Session et erreurs

- `src/api/httpClient.ts` est le seul point d'entrée vers l'API. Il ajoute le jeton d'accès, tente un refresh sur un 401 puis rejoue la requête une fois. Si l'API refuse le refresh, la session est vidée et l'utilisateur revient sur `/connexion`. Si elle ne répond pas (réseau, 5xx), la session est gardée.
- Le jeton d'accès reste en mémoire, le jeton de rafraîchissement va dans le localStorage (ADR-002 du backend). Un seul onglet à la fois échange le jeton : l'API coupe toutes les sessions d'un compte quand un jeton déjà utilisé revient.
- `AuthProvider` (`src/auth/`) restaure la session au chargement : refresh, puis `GET /api/me`. `useAuth()` donne l'utilisateur, l'état de la session, `login` et `logout`. La déconnexion vide la session locale sans attendre l'API.
- `getErrorMessage` (`src/api/errors.ts`) traduit les erreurs RFC 9457 en messages en français (DOC-02 §8, ADR-003) ; `ErrorMessage` (`src/components/ErrorMessage/`) les affiche dans un message d'erreur avec un bouton Réessayer facultatif. On n'affiche jamais le détail technique.
- Les gardes `RequireAuth` (connecté), `RequireRole` (rôle) et `GuestOnly` (`/connexion` et `/inscription`, réservés aux visiteurs) ne servent qu'à l'affichage : l'API reste seule juge des droits.
- L'accueil de chaque rôle est dans `HOME_PATHS` (`src/components/navigation.ts`).

## Types de l'API

Les types des requêtes et des réponses viennent du contrat OpenAPI publié par le backend (ADR-010 du backend), pas d'une saisie à la main. Si l'API renomme ou retire un champ, `npm run typecheck` échoue au lieu de l'écran en recette.

- `openapi/openapi.json` est une copie committée du contrat : le build et la CI ne dépendent pas du backend, et le diff de la PR montre ce qui change dans l'API.
- `src/api/schema.gen.ts` est généré depuis cette copie par openapi-typescript. Ne pas le modifier à la main : la CI le régénère et échoue s'il diffère (`npm run api:check`).
- Dans le code, on écrit `Schema<'LoginResponse'>` (`src/api/schema.ts`). Aucun type qui recopie un schéma du contrat.
- springdoc ne marque pas les champs de réponse comme obligatoires alors que l'API les renvoie toujours : la génération les traite comme obligatoires (`--properties-required-by-default`). Les schémas qui ont une liste `required`, comme `ProblemDetail` et les requêtes, la gardent.

### Mettre à jour le contrat

Quand une story utilise une route nouvelle ou modifiée du backend, ou quand la CI « Ruptures de contrat » du backend signale un changement :

```sh
npm run api:sync                          # pendant un sprint : contrat de develop du backend
npm run api:sync -- --release v1.2.0      # à une livraison : contrat joint à la release du backend
npm run api:sync -- --url http://localhost:8080/api/docs/openapi.json   # backend lancé en local
```

Les deux premières formes lisent une release publique du backend, sans compte GitHub ni CLI `gh` (ADR-011 du backend) : la pré-release `contrat-develop`, que la CI du backend remet à jour à chaque push sur `develop`, ou la release de la version donnée. La troisième sert quand la route n'est pas encore fusionnée côté backend ; repasser ensuite par `npm run api:sync` une fois la PR backend fusionnée. Lancer ensuite `npm run typecheck`, corriger ce qui casse, et committer `openapi/openapi.json` et `src/api/schema.gen.ts` avec la story.

## Matrice de traçabilité

Chaque test qui vérifie une exigence du cahier des charges la cite dans le titre de son `it` ou de son `describe`, par exemple `it('bloque après 5 échecs (RG-23)', ...)`. Format attendu : `EF-001`, `RG-01`, `ENF-001` (trois chiffres pour EF et ENF, deux pour RG). Un commentaire placé juste avant un `it` compte aussi pour lui.

`npm run tracabilite` affiche la matrice exigence, fichier, test. En CI, l'étape « Matrice de traçabilité » la met dans le résumé du job et dans l'artefact `tracabilite` (Markdown et JSON), et signale par une annotation chaque identifiant mal formé (`RG5`, `RG-5`, `EF-01`) sans faire échouer la CI. Le script `scripts/traceability.mjs` est le même dans les deux dépôts : une modification se fait dans les deux. La page Confluence « Traçabilité des exigences », qui regroupe les deux dépôts, se régénère depuis le backend (section « Matrice de traçabilité » de son README).

## Couverture des tests

`npm run test:coverage` lance les tests et mesure la couverture avec `@vitest/coverage-v8`. Il affiche un résumé dans le terminal et écrit le rapport dans `coverage/` : `index.html` à ouvrir dans un navigateur, `coverage-summary.json` pour les outils. Tous les fichiers de `src` sont mesurés, même ceux qu'aucun test n'importe, sauf les tests eux-mêmes et `src/test`, les types générés (`src/api/schema.gen.ts`), la page de démonstration, `src/main.tsx` et `src/api/config.ts`. La liste est dans `vite.config.ts`.

Dans la CI, le job « verifications » lance cette commande à la place de `npm run test`. Il écrit dans son résumé la couverture du projet (lignes et branches) et, sur une pull request, celle des fichiers modifiés, avec l'action `coverage` de lootopia-ci. Le rapport HTML complet est dans l'artefact `couverture` du workflow. Aucun seuil ne fait échouer la CI pour l'instant (ENF-014).

## Contrôles communs aux deux dépôts

Le contrôle des commits conventionnels (« Validation des commits et du titre »), la publication des versions (« Publier la version ») et le résumé de couverture ne sont pas écrits dans ce dépôt : ce sont les actions `conventions`, `release` et `coverage` du dépôt [lootopia-ci](https://github.com/RenaissanceLootopia/lootopia-ci), appelées depuis `.github/workflows/conventions.yml` et `ci.yml` dans une version figée par tag (ADR-012 du backend). Seul `.release/version.mjs`, qui met à jour le `package.json` et son verrou, est propre au frontend. Pour corriger un de ces contrôles, ouvrir une pull request dans lootopia-ci, puis passer au nouveau tag ici et dans le backend.

## Règles de fusion

Le dépôt est public et ses branches `main` et `develop` sont protégées par des rulesets GitHub (ADR-011 du backend) : fusion uniquement par pull request, contrôles « verifications » et « Validation des commits et du titre » obligatoires et verts, ni force push ni suppression. Sur `main`, seule la clé de déploiement du dépôt peut pousser directement, pour le commit et le tag de version (secret `RELEASE_DEPLOY_KEY`, à utiliser dans le checkout du job de publication). N'ajoutez pas d'autre clé de déploiement. Après une livraison, `main` revient dans `develop` par une pull request, fusionnée par un commit de fusion.

Les rulesets sont décrits dans `.github/rulesets/`. Après une modification (job obligatoire renommé ou ajouté, par exemple), un administrateur de l'organisation les applique avec le script du backend, depuis la racine de ce dépôt :

```sh
bash ../lootopia-backend/scripts/apply-rulesets.sh RenaissanceLootopia/lootopia-frontend .github/rulesets
```

## Thème et composants

La charte graphique (`docs/charte-graphique.md`, document 10) fait foi pour toutes les valeurs. Les maquettes (document 9) décrivent les composants.

### Variables de design

- **Source unique côté code** : `src/theme/tokens.ts`. Couleurs des deux thèmes en hexadécimal, tailles en pixels, durées en millisecondes. Le module n'importe rien et ne dépend ni du DOM ni de React : l'application Expo pourra le reprendre tel quel.
- **Variables CSS** : `src/styles/tokens.css` est généré depuis ce module par `npm run tokens` (ne pas le modifier à la main). Thème clair dans `:root`, thème sombre selon `prefers-color-scheme` ou l'attribut `data-theme`, durées à 0 ms si le mouvement est réduit.
- **Synchronisation** : `scripts/design-tokens.test.ts` échoue si une valeur diffère de `brand/tokens.json` ou de `brand/variables-design.css`, si `tokens.css` n'a pas été régénéré, ou si les `@font-face` ne sont plus ceux de la charte. Seules variables ajoutées : les interlignes de chaque taille de texte (`--leading-sm` à `--leading-4xl`, charte section 5).
- **Polices** : `src/styles/fonts.css` charge Outfit 600 et Public Sans 400 et 600 depuis `public/fonts/` (`font-display: swap`). `index.html` précharge Public Sans 400 et 600, les deux fichiers présents sur tous les écrans (texte courant, libellés, boutons).

### Thème clair et sombre

- Par défaut, le site suit le réglage du système. Un choix manuel (« Clair », « Sombre », « Système ») est mémorisé dans le localStorage sous la clé `lootopia.theme` et posé sur `<html data-theme="light">` ou `data-theme="dark"`.
- **Pas d'éclair au chargement** : `public/theme-init.js`, chargé dans le `<head>` avant tout rendu, pose le thème mémorisé. C'est un fichier séparé et non un script en ligne, pour respecter la politique de sécurité `default-src 'self'`.
- Si le stockage est indisponible (navigation privée stricte), le choix s'applique le temps de la visite sans erreur.
- `useTheme()` (`src/theme/useTheme.ts`) renvoie le choix (`preference`), le thème réellement affiché (`resolvedTheme`, pour choisir une image claire ou sombre) et `setPreference`. Le composant `ThemeSwitcher` est le sélecteur segmenté de l'écran Profil (E-11) : il suffit de le placer.
- La couleur de la barre du navigateur (`theme-color`) suit le thème choisi.

### Composants de base

Un dossier par composant dans `src/components/ui/` : `ui/Button/Button.tsx`, `Button.css` et `Button.test.tsx` s'il existe (`useCountdown.ts` est dans `Countdown/`, `focusFirstInvalid.ts` dans `Field/`). À la racine de `ui/` restent `index.ts`, seul point d'import (`import { Button } from '../components/ui'`), et les utilitaires partagés `cx.ts` et `types.ts`. Composants maison, sans bibliothèque. Icônes : `lucide-react`, importées une par une (`import Check from 'lucide-react/icons/check'`).

| Famille                 | Composants                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Structure et navigation | `SiteHeader`, `TabBar`, `SiteFooter`, `StepHeader`, `BackLink`, `Breadcrumb`, `PageToc`, `AuthLayout`, `Page`, `PageHeader`, `TwoColumns`, `DocLayout`, `Logo`                             |
| Actions                 | `Button` (principal, secondaire, suppression, discret ; compact, pleine largeur, icône, envoi), `ButtonLink`, `IconButton` (contour ou nu), `ButtonGroup`                                  |
| Formulaires             | `TextField`, `PasswordField`, `TextAreaField` (aide, erreur, compteur, lecture seule), `Checkbox`, `ChoiceCards`, `SegmentedControl`, `ThemeSwitcher`, `AnswerTester`, `focusFirstInvalid` |
| Retours et états        | `Message`, `Countdown` et `useCountdown`, `Loading`, `Skeleton`, `SkeletonCard`, `EmptyState`, `StatusPage`, `Modal`                                                                       |
| Contenu du jeu          | `StatusPill`, `Tag`, `StepProgress`, `Card`, `LinkCard`, `Badge`                                                                                                                           |

- **CSS** : un fichier CSS pur par composant, dans le dossier du composant, avec des classes préfixées par le nom du composant (`button`, `button--secondary`, `field__error`). Les classes restent lisibles dans le navigateur et dans les tests, sans configuration de build ; le préfixe évite les collisions. Aucune valeur en dur : tout passe par les variables de design.
- **Erreurs de champ** : le message d'erreur est un simple paragraphe relié au champ par `aria-describedby`, avec `aria-invalid="true"` sur le champ (sur le `fieldset` pour un groupe de choix). Ce n'est pas une alerte : plusieurs erreurs à la fois feraient une rafale d'annonces. À la soumission refusée, l'écran affiche les erreurs puis appelle `focusFirstInvalid(form)`, qui place le focus sur le premier champ invalide ; le lecteur d'écran lit alors son libellé et son erreur. Exemple dans `/demo` (« Validation à la soumission ») :

  ```tsx
  flushSync(() => setErrors(next)) // les erreurs sont rendues avant de chercher le champ
  focusFirstInvalid(formRef.current)
  ```

- **Accessibilité** : chaque champ a son libellé, son aide et son erreur reliés par `aria-describedby`, et `aria-invalid` en erreur. Un bouton en cours d'envoi est désactivé, garde sa taille, affiche « Envoi… » et l'annonce. La fenêtre modale piège le focus, se ferme avec Échap et rend le focus à l'élément qui l'a ouverte. Cibles de 44 px, focus visible, mouvement réduit respecté.
- **Mise en page** : `Layout` (`src/components/Layout/`) affiche l'en-tête (navigation en haut à partir de 48 rem), la barre d'onglets en bas de l'écran sous 48 rem pour un utilisateur connecté, et le pied de page. Points de rupture : 40 rem (taille du titre de niveau 1), 48 rem (navigation), 64 rem (deux colonnes).

### Page de démonstration

En développement, `/demo` montre chaque composant dans ses états, en thème clair et sombre, avec un bouton pour changer de thème (`/demo?theme=dark` l'ouvre directement en sombre). La route n'est déclarée que si `import.meta.env.DEV` est vrai : le build de production ne contient ni la route ni le fichier, ce que vérifie `npm run verify:build` (inclus dans `npm run check`).
