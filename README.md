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

| Commande               | Effet                                                             |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run dev`          | Serveur de développement                                          |
| `npm run lint`         | Analyse du code (ESLint)                                          |
| `npm run format`       | Met en forme le code (Prettier)                                   |
| `npm run format:check` | Vérifie la mise en forme sans rien modifier                       |
| `npm run typecheck`    | Vérification des types                                            |
| `npm run test`         | Tests (Vitest et Testing Library)                                 |
| `npm run build`        | Build de production dans `dist/`                                  |
| `npm run verify:build` | Vérifie que la page `/demo` est absente de `dist/`                |
| `npm run tokens`       | Régénère `src/styles/tokens.css` depuis `src/theme/tokens.ts`     |
| `npm run check`        | Toutes les vérifications à la suite, à lancer avant chaque commit |

## Organisation

```
src/
├── api/          client HTTP unique, session, traduction des erreurs, TanStack Query
├── auth/         contexte de session et gardes de route (connecté, rôle)
├── components/   un dossier par composant : Layout/, ErrorMessage/, composants de base (ui/<Nom>/) ; navigation.ts (liens par rôle)
├── pages/        un fichier ou dossier par écran (E-01 à E-12), démonstration (demo/)
├── styles/       styles globaux, polices et variables de design générées
├── theme/        variables de design (TypeScript), choix du thème clair ou sombre
├── test/         configuration et utilitaires de test
└── routes.tsx    déclaration des routes
scripts/          génération des variables CSS, vérification du build, test de synchronisation
```

## Session et erreurs

- `src/api/httpClient.ts` est le seul point d'entrée vers l'API. Il ajoute le jeton d'accès, tente un refresh sur un 401 puis rejoue la requête une fois. Si l'API refuse le refresh, la session est vidée et l'utilisateur revient sur `/connexion`. Si elle ne répond pas (réseau, 5xx), la session est gardée.
- Le jeton d'accès reste en mémoire, le jeton de rafraîchissement va dans le localStorage (ADR-002 du backend). Un seul onglet à la fois échange le jeton : l'API coupe toutes les sessions d'un compte quand un jeton déjà utilisé revient.
- `AuthProvider` (`src/auth/`) restaure la session au chargement : refresh, puis `GET /api/me`. `useAuth()` donne l'utilisateur, l'état de la session, `login` et `logout`. La déconnexion vide la session locale sans attendre l'API.
- `getErrorMessage` (`src/api/errors.ts`) traduit les erreurs RFC 9457 en messages en français (DOC-02 §8, ADR-003) ; `ErrorMessage` (`src/components/ErrorMessage/`) les affiche dans un message d'erreur avec un bouton Réessayer facultatif. On n'affiche jamais le détail technique.
- Les gardes `RequireAuth` (connecté), `RequireRole` (rôle) et `GuestOnly` (`/connexion` et `/inscription`, réservés aux visiteurs) ne servent qu'à l'affichage : l'API reste seule juge des droits.
- L'accueil de chaque rôle est dans `HOME_PATHS` (`src/components/navigation.ts`).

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
