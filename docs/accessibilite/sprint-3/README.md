# Revue de design et audit d'accessibilité, sprint 3

Ticket : [LOOT-367](https://jasonngueguim.atlassian.net/browse/LOOT-367). Exigences visées : ENF-003, ENF-004, ENF-006, ENF-016 et CR-06 (DOC-02).

Audit fait le 18/12/2026 sur `develop` (commit `98a0289`), avec le jeu de démonstration du backend (`./mvnw spring-boot:run -Dspring-boot.run.profiles=demo`).

## Résultat en bref

- Aucune violation relevée par axe-core sur E-01, E-02, E-03, E-08 et E-09, en clair et en sombre, à 1280 px et à 360 px : 28 analyses de l'état initial et 8 analyses d'états intermédiaires (erreurs, fenêtre de confirmation, message après publication).
- Les 86 couples de contraste de la charte sont conformes en clair et en sombre (`python3 brand/scripts/contrastes.py`) : au moins 4,5:1 pour le texte.
- Le parcours « l'Organisateur crée et publie une chasse, puis le Joueur la voit dans le catalogue » se fait entièrement au clavier.
- Aucun défilement horizontal à 360 px sur les cinq écrans, dont E-03.
- Les écarts avec les maquettes sont mineurs ou attendus (fonctions pas encore livrées). Ils sont listés plus bas et notés dans les tickets des écrans.

## Méthode

- Outil : [axe-core](https://github.com/dequelabs/axe-core) 4.14.1, le moteur d'axe DevTools, lancé dans Chrome 158 par un script Playwright. Règles WCAG 2.0, 2.1 et 2.2 niveaux A et AA, plus les bonnes pratiques d'axe. Une violation critique, sérieuse, modérée ou mineure aurait été listée ; il n'y en a aucune.
- Thème forcé par `localStorage` (`lootopia.theme` à `light` ou `dark`), comme le fait le sélecteur de thème.
- Chaque analyse a sa capture pleine page dans `captures/`. Dans une capture pleine page, les éléments fixes (barre d'onglets mobile, voile de la fenêtre de confirmation) restent à la hauteur de la fenêtre d'origine : ce n'est pas un défaut de l'écran.
- Sur Windows (comme sur macOS), `npm run dev` affiche une page blanche : `StepForm.tsx` et `stepForm.ts` entrent en collision sur un système de fichiers insensible à la casse. L'audit a donc tourné dans un conteneur `node:24`, comme le conseille la page « État de l'application ».

## Fichiers

| Fichier                                                       | Contenu                                                                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `axe-resultats.json`                                          | Une entrée par écran, thème et largeur : violations, nombre de règles passées, débordement horizontal en pixels |
| `parcours-clavier-clair.json`, `parcours-clavier-sombre.json` | Journal du parcours au clavier et analyses axe des états intermédiaires                                         |
| `captures/<ecran>-<etat>-<largeur>[-sombre].jpg`              | Une capture par analyse de l'état initial                                                                       |
| `captures/clavier-<etat>[-sombre].jpg`                        | Une capture par état intermédiaire du parcours au clavier                                                       |

## Écrans analysés

| Écran                    | Route                                          | États analysés                                                                                                 | Clair            | Sombre           | 360 px             |
| ------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------- | ---------------- | ------------------ |
| E-01 Connexion           | `/connexion`                                   | Repos                                                                                                          | Aucune violation | Aucune violation | Pas de débordement |
| E-02 Inscription         | `/inscription`                                 | Repos                                                                                                          | Aucune violation | Aucune violation | Pas de débordement |
| E-03 Catalogue           | `/catalogue`                                   | Liste (Joueur)                                                                                                 | Aucune violation | Aucune violation | Pas de débordement |
| E-08 Mes chasses         | `/organisateur/chasses`                        | Liste, message après publication                                                                               | Aucune violation | Aucune violation | Pas de débordement |
| E-09 Création et édition | `/organisateur/chasses/nouvelle` et `/:huntId` | Création, erreurs de champ, brouillon, brouillon complet, confirmation de publication, publiée (lecture seule) | Aucune violation | Aucune violation | Pas de débordement |

## Parcours au clavier seul

Touches utilisées : Tab, Maj+Tab, Entrée, Espace, flèches et Échap. Fait en clair puis en sombre.

1. E-01 : les champs e-mail et mot de passe sont atteints au clavier, Entrée envoie le formulaire.
2. E-08 : « Créer une chasse » s'atteint au clavier et ouvre E-09.
3. E-09 création : l'envoi du formulaire vide affiche les erreurs sous les champs et place le focus sur le premier champ en erreur (Titre).
4. Après « Créer le brouillon », le focus est posé sur le message « Chasse créée en brouillon ».
5. Ajout de deux étapes : « Ajouter une étape » ouvre le formulaire avec le focus sur le titre de l'étape ; le type se choisit aux flèches ; après l'ajout, le focus revient sur « Ajouter une étape ».
6. « Publier » ouvre la fenêtre de confirmation avec le focus sur « Annuler ». Le focus reste dans la fenêtre. Échap la ferme et rend le focus à « Publier ». « Publier la chasse » confirme.
7. Retour sur E-08 avec le focus sur le message « Chasse publiée. ».
8. Déconnexion au clavier, connexion du Joueur, E-03 : la carte de la nouvelle chasse s'atteint au clavier, l'anneau de focus entoure toute la carte, Entrée ouvre `/catalogue/:huntId`.

Deux lignes des journaux JSON sont à lire avec cette précision :

- « Brouillon créé au clavier, focus sur : (body) » : le script mesure juste après le changement d'adresse, avant que l'écran pose le focus. Vérifié à part : 100 ms plus tard, le focus est bien sur le message de création (point 4).
- « Éléments focalisés sans indicateur de focus détecté : la carte » : sur la carte du catalogue, l'anneau est dessiné autour de la carte et non sur le lien lui-même. Vérifié sur capture : l'anneau est visible.

## Écarts avec les maquettes

Comparaison faite avec `docs/maquettes/png` (E-01 `repos` et `bureau`, E-02 `repos` et `bureau`, E-03 `liste` et `liste-sombre`, E-08 `liste` et `liste-sombre`, E-09 `creation`, `edition`, `erreurs`, `publication` et `lecture-seule`).

| Écran                                 | Écart                                                                                                                                                                              | Nature                                                                                                   | Suite                               |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| E-01, E-02                            | Aucun                                                                                                                                                                              |                                                                                                          |                                     |
| Tous les écrans connectés, ordinateur | Le pseudo du compte (icône et pseudo, à gauche de « Se déconnecter ») n'est pas affiché dans l'en-tête                                                                             | Écart de design                                                                                          | Noté dans LOOT-362                  |
| E-03                                  | Titre des cartes en 20 px (`--text-xl`) alors que la maquette le rend en 24 px                                                                                                     | Écart de design mineur                                                                                   | Noté dans LOOT-366                  |
| E-03                                  | Bouton « Se déconnecter » (icône) dans l'en-tête mobile, absent de la maquette                                                                                                     | Choix assumé : sans page Profil, c'est le seul moyen de se déconnecter sur mobile                        | À revoir quand E-11 Profil existera |
| E-03                                  | Pas de pastille « En cours » ou « Terminée », pas de bouton « Afficher plus de chasses »                                                                                           | Attendu : les participations n'existent pas et le catalogue n'est pas paginé                             | Aucune                              |
| E-08                                  | Pas d'actions « Suivi » et « Clôturer » ; « Modifier » est un lien pour toutes les chasses, alors que la maquette en fait un bouton pour un brouillon                              | Attendu pour Suivi et Clôturer (EF-018 et clôture pas encore planifiés) ; écart mineur pour « Modifier » | Noté dans LOOT-362                  |
| E-09 création                         | Liste « Avant de publier » avec des coches au lieu des icônes d'information de la maquette                                                                                         | Écart de design mineur                                                                                   | Noté dans LOOT-363                  |
| E-09 erreurs                          | Pas de bandeau « Certains champs ne sont pas valides... » en haut de la page pour les erreurs détectées avant l'envoi ; les erreurs sont sous les champs et le focus va au premier | Écart de design ; le comportement reste accessible                                                       | Noté dans LOOT-363                  |
| E-09 édition                          | Les manques de la zone Publication sont des liens qui placent le focus sur le champ concerné                                                                                       | Choix de LOOT-365, plus accessible que la maquette                                                       | Aucune                              |
| E-09 édition                          | Pas de « Tester une réponse » (AnswerTester, EF-015)                                                                                                                               | Attendu : pas encore livré                                                                               | Aucune                              |
| E-09, 360 px                          | Le fil d'Ariane passe à la ligne avant le chevron                                                                                                                                  | Écart mineur, pas de maquette à 360 px pour cet écran                                                    | Voir maquettes manquantes           |

## Maquettes manquantes, pour le prochain sprint

Les maquettes de E-08 et E-09 n'existent qu'en 1280 px, et celle de E-03 qu'en 360 px, alors que l'application les affiche à toutes les largeurs. Les états suivants ne sont pas dessinés :

- E-03 sur ordinateur (grille de 2 puis 3 colonnes).
- E-08 à 360 px (le tableau devient une liste de cartes).
- E-09 à 360 px (zones Informations, Étapes et Publication empilées, fil d'Ariane).
- E-09 avec une chasse de 20 étapes (limite atteinte, message « Une chasse compte au plus 20 étapes »).
- E-09 avec une longue liste de ce qui manque (beaucoup d'étapes incomplètes).

## Ce qui reste à auditer

- E-05 Étape en cours, le quatrième écran cité par ENF-006 : il n'existe pas encore. À auditer quand il sera livré.
- E-04, E-06, E-07, E-10 et E-11 : pas encore livrés.
- Lecteur d'écran (NVDA ou VoiceOver) : non testé dans cet audit ; axe vérifie les rôles et les noms, pas l'écoute réelle.
- Le script de l'audit n'est pas versionné : il dépend de Playwright et d'axe-core, que le dépôt n'utilise pas. Pour refaire l'audit à chaque sprint, il faudrait décider de les ajouter en dépendances de développement.
