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
| `npm run check`        | Toutes les vérifications à la suite, à lancer avant chaque commit |

## Organisation

```
src/
├── api/          client HTTP unique, session, traduction des erreurs, TanStack Query
├── auth/         contexte de session et gardes de route (connecté, rôle)
├── components/   éléments d'interface partagés
├── pages/        un fichier ou dossier par écran (E-01 à E-12)
├── styles/       styles globaux et variables
├── test/         configuration et utilitaires de test
└── routes.tsx    déclaration des routes
```

## Session et erreurs

- `src/api/httpClient.ts` est le seul point d'entrée vers l'API. Il ajoute le jeton d'accès, tente un refresh sur un 401 puis rejoue la requête une fois. Si le refresh échoue, la session est vidée et l'utilisateur revient sur `/connexion`.
- Le jeton d'accès reste en mémoire, le jeton de rafraîchissement va dans le localStorage (ADR-002 du backend).
- `getErrorMessage` (`src/api/errors.ts`) traduit les erreurs RFC 9457 en messages en français (DOC-02 §8, ADR-003). On n'affiche jamais le détail technique.
- Les gardes `RequireAuth` et `RequireRole` ne servent qu'à l'affichage : l'API reste seule juge des droits.
