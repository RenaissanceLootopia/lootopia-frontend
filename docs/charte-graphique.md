# Charte graphique de Lootopia

Document 10 du dossier. Il fixe l'identité visuelle du site web Lootopia (et de la future application mobile du Joueur) : logo, couleurs, typographies, espacements, composants et règles d'accessibilité. Il s'adresse à l'équipe et à l'encadrant.

Toutes les valeurs de couleur viennent d'une source unique, `brand/tokens.json`. Les ratios de contraste de ce document sont calculés par le script `brand/scripts/contrastes.py` (formule WCAG 2, arrondi à l'inférieur) et les tableaux marqués « généré » sont réécrits par ce script : ne pas les modifier à la main.

```bash
python3 brand/scripts/contrastes.py --ecrire docs/charte-graphique.md   # met à jour les tableaux
python3 brand/scripts/contrastes.py --css brand/variables-design.css    # variables CSS des deux thèmes
python3 brand/scripts/test_petite_taille.py                             # lisibilité du favicon à 16 et 32 px
```

La planche de synthèse du kit est `brand/kit/planche-kit.png`.

## 1. L'idée

**Le Poteau** : un t minuscule dont la barre est un panneau de randonnée qui pointe vers l'étape suivante. Une chasse Lootopia, c'est avancer d'étape en étape dans un lieu réel ; le panneau dit « par ici, la suite ». Le poteau porte la couleur de marque (terre cuite), le panneau la couleur d'accent (bleu canard), comme un balisage de sentier.

Le symbole évite les clichés du genre (tête de mort, parchemin, coffre, X rouge, boussole, loupe) et ne reprend aucune marque existante.

### Corrections apportées après la phase de concepts

| Faiblesse relevée                                                                                           | Traitement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| À 16 px, la flèche du panneau disparaissait (pointe au même niveau que le pied du t, 1,5 px de profondeur). | Deux dessins selon la taille. Le **symbole principal** est construit sur un module de 8 unités (net au pixel près à 32 px) et la pointe dépasse le pied de 5 colonnes à 32 px. Le **symbole petite taille**, dessiné directement sur une grille de 16 px, a un panneau deux fois plus haut que le poteau n'est large (6 px contre 3 px) et une pointe à 45° de 3 px qui dépasse le pied de 4 px. Vérifié sur les rendus réels par `brand/scripts/test_petite_taille.py` (section 11).                               |
| Un t minuscule seul rappelle le logo de Tumblr.                                                             | Le panneau domine désormais la lecture : il est plus long (presque toute la largeur), plus haut que le poteau n'est large, et sa flèche est l'élément le plus à droite, au delà du pied. Le poteau est interrompu de part et d'autre du panneau par un jour de 8 unités : on lit un panneau fixé sur un poteau, pas une lettre. Le symbole est toujours en deux couleurs (ou en une couleur avec ces jours), jamais blanc seul dans un carré bleu arrondi : c'est la présentation de Tumblr, interdite (section 3). |
| La marque #B9472A n'atteignait que 4,55:1 sur le fond clair.                                                | Marque foncée en **#AE4328** : 5,00:1 sur le fond, 5,45:1 sur les surfaces, et 5,77:1 pour un texte blanc sur un bouton de marque. Les couleurs d'état sont vérifiées dans les deux thèmes et éloignées de la marque (Delta E de 31 à 90, section 4.4).                                                                                                                                                                                                                                                             |

## 2. Logo

### 2.1 Déclinaisons

| Fichier (dans `brand/logo/`)                                                          | Usage                                                                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `lootopia-horizontal-clair.svg`                                                       | Logo principal sur fond clair : en-tête du site, documents                |
| `lootopia-horizontal-sombre.svg`                                                      | Logo principal en thème sombre                                            |
| `lootopia-horizontal-une-couleur.svg`                                                 | Une seule encre #2A1F1A : impression noir et blanc, tampon, gravure       |
| `lootopia-horizontal-inverse.svg`                                                     | Blanc, sur photo ou fond foncé qui n'est pas le fond sombre du site       |
| `lootopia-symbole-clair.svg`, `-sombre.svg`, `-une-couleur.svg`, `-inverse.svg`       | Symbole seul, à partir de 32 px : avatar, icône d'application, chargement |
| `lootopia-symbole-petit-clair.svg`, `-sombre.svg`, `-une-couleur.svg`, `-inverse.svg` | Symbole petite taille, de 16 à 31 px : favicon, puces, petits boutons     |
| `png/`                                                                                | Exports PNG (logo horizontal 1200 px, symbole 512 px) pour les documents  |

Fichiers servis par le site (dossier `public/`) : `marque/` (logo horizontal et symboles clair et sombre), `favicon.svg`, `favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `site.webmanifest`, `badges/`.

Le mot-symbole est la police Outfit en graisse 600, vectorisée (aucun texte dans les SVG), approche resserrée de 1 %. Thème clair : poteau et mot en #AE4328, panneau en #0F5866. Thème sombre : poteau #E9845F, panneau #5FC3D3, mot #F3ECE6.

### 2.2 Zone de protection et tailles minimales

- **Zone de protection** : autour du logo, laisser un espace libre au moins égal à la hauteur du panneau (le quart de la hauteur du symbole). Aucun texte, bord d'écran ou autre image dans cette zone.
- **Logo horizontal** : 140 px de large au minimum à l'écran (25 mm à l'impression). En dessous, utiliser le symbole seul.
- **Symbole principal** : 32 px au minimum.
- **Symbole petite taille** : de 16 à 31 px. Ne pas l'agrandir au delà : ses proportions renforcées sont faites pour les petites tailles.

### 2.3 Fonds autorisés

| Fond                                                    | Version                              |
| ------------------------------------------------------- | ------------------------------------ |
| `--color-bg` et `--color-surface` du thème clair, blanc | Clair (deux couleurs) ou une couleur |
| `--color-bg` et `--color-surface` du thème sombre       | Sombre                               |
| Photo, fond de couleur foncé (bleu canard, terre cuite) | Inversé (blanc)                      |

### 2.4 Usages interdits

- Changer les couleurs, inverser poteau et panneau, ajouter un dégradé, une ombre ou un contour.
- Déformer, incliner, faire pivoter, retourner le symbole (la flèche pointe toujours vers la droite : la suite du parcours).
- Supprimer les jours entre le poteau et le panneau du symbole principal, ou utiliser le symbole petite taille au delà de 31 px.
- Poser le symbole en blanc seul dans un carré arrondi bleu ou bleu marine : c'est la présentation du logo de Tumblr. Pour une tuile d'application, utiliser `brand/icones/icone-app.svg` (fond crème, symbole en deux couleurs).
- Recomposer le mot-symbole dans une autre police, changer l'écart entre symbole et mot, l'écrire en capitales.
- Placer le logo clair sur un fond foncé ou le logo sombre sur un fond clair.

## 3. Favicon et icônes

- `favicon.svg` : symbole petite taille sur une tuile crème arrondie, lisible sur un onglet clair comme sur un onglet sombre (vérifié en rendu réel sur #35363A, gris des onglets sombres de Chrome).
- `favicon-16.png`, `favicon-32.png` : mêmes dessins en PNG.
- `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` : symbole principal à 72 % sur fond crème plein, qui reste dans la zone sûre des icônes masquables (cercle de 80 %).

Balises à placer dans le `<head>` de `index.html` :

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
<link rel="icon" href="/favicon-16.png" sizes="16x16" type="image/png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#F4EEE4" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#1A1412" media="(prefers-color-scheme: dark)" />
```

## 4. Couleurs

### 4.1 Principe

- **Terre cuite** (marque) : l'action principale et l'identité. Un seul bouton principal par écran.
- **Bleu canard** (accent) : ce qui guide, comme le panneau du logo : liens, focus clavier, étape en cours, ruban des badges.
- **Crème et brun** (neutres) : fond chaud, texte brun très foncé plutôt que noir pur.
- **États** : succès vert, erreur framboise (volontairement plus rose que la marque pour ne jamais être confondue avec elle), avertissement ocre, information bleu.
- Une couleur ne porte jamais seule une information : un message d'état a toujours un texte et une icône.

Deux thèmes obligatoires. Par défaut le site suit la préférence du système (`prefers-color-scheme`) ; un choix manuel de l'utilisateur est mémorisé et posé sur `<html data-theme="light">` ou `data-theme="dark"`.

### 4.2 Contrastes du thème clair (généré)

Seuils : 4,5:1 pour le texte (4,8:1 demandé pour le texte de marque, pour garder une marge), 3:1 pour les contours de champ, le focus et les éléments graphiques.

<!-- debut:contrastes-clair -->

| Avant-plan              | Fond                     | Valeurs             | Ratio       | Seuil   | Résultat    | Usage                                                                        |
| ----------------------- | ------------------------ | ------------------- | ----------- | ------- | ----------- | ---------------------------------------------------------------------------- |
| `--color-text`          | `--color-bg`             | #2A1F1A sur #F4EEE4 | **13,89:1** | 4,50:1  | conforme    | Texte courant sur la page                                                    |
| `--color-text`          | `--color-surface`        | #2A1F1A sur #FBF8F3 | **15,13:1** | 4,50:1  | conforme    | Texte courant dans une carte ou un champ                                     |
| `--color-text`          | `--color-surface-sunken` | #2A1F1A sur #EDE6DB | **12,93:1** | 4,50:1  | conforme    | Texte dans une zone en retrait                                               |
| `--color-text-muted`    | `--color-bg`             | #5E5049 sur #F4EEE4 | **6,69:1**  | 4,50:1  | conforme    | Texte secondaire sur la page                                                 |
| `--color-text-muted`    | `--color-surface`        | #5E5049 sur #FBF8F3 | **7,28:1**  | 4,50:1  | conforme    | Aide de champ, texte indicatif                                               |
| `--color-text-muted`    | `--color-surface-sunken` | #5E5049 sur #EDE6DB | **6,22:1**  | 4,50:1  | conforme    | Texte secondaire en retrait                                                  |
| `--color-brand`         | `--color-bg`             | #AE4328 sur #F4EEE4 | **5,00:1**  | 4,80:1  | conforme    | Texte de marque sur la page (marge demandée : 4,8:1)                         |
| `--color-brand`         | `--color-surface`        | #AE4328 sur #FBF8F3 | **5,45:1**  | 4,80:1  | conforme    | Texte de marque dans une carte, bouton secondaire                            |
| `--color-brand`         | `--color-surface-sunken` | #AE4328 sur #EDE6DB | **4,66:1**  | 4,50:1  | conforme    | Texte de marque en retrait                                                   |
| `--color-brand`         | `--color-brand-subtle`   | #AE4328 sur #F6E2D9 | **4,62:1**  | 4,50:1  | conforme    | Texte de marque sur fond léger de marque                                     |
| `--color-on-brand`      | `--color-brand`          | #FFFFFF sur #AE4328 | **5,77:1**  | 4,50:1  | conforme    | Libellé du bouton principal                                                  |
| `--color-on-brand`      | `--color-brand-hover`    | #FFFFFF sur #8F3520 | **7,78:1**  | 4,50:1  | conforme    | Libellé du bouton principal au survol                                        |
| `--color-on-brand`      | `--color-brand-active`   | #FFFFFF sur #7A2D1B | **9,46:1**  | 4,50:1  | conforme    | Libellé du bouton principal enfoncé                                          |
| `--color-text`          | `--color-brand-subtle`   | #2A1F1A sur #F6E2D9 | **12,82:1** | 4,50:1  | conforme    | Texte d'un élément sélectionné                                               |
| `--color-link`          | `--color-bg`             | #0F5866 sur #F4EEE4 | **6,97:1**  | 4,50:1  | conforme    | Lien sur la page                                                             |
| `--color-link`          | `--color-surface`        | #0F5866 sur #FBF8F3 | **7,60:1**  | 4,50:1  | conforme    | Lien dans une carte                                                          |
| `--color-link-hover`    | `--color-bg`             | #0B4550 sur #F4EEE4 | **9,18:1**  | 4,50:1  | conforme    | Lien survolé                                                                 |
| `--color-focus`         | `--color-bg`             | #0F5866 sur #F4EEE4 | **6,97:1**  | 3,00:1  | conforme    | Anneau de focus sur la page                                                  |
| `--color-focus`         | `--color-surface`        | #0F5866 sur #FBF8F3 | **7,60:1**  | 3,00:1  | conforme    | Anneau de focus dans une carte                                               |
| `--color-border`        | `--color-bg`             | #8A7A6E sur #F4EEE4 | **3,57:1**  | 3,00:1  | conforme    | Contour de champ sur la page                                                 |
| `--color-border`        | `--color-surface`        | #8A7A6E sur #FBF8F3 | **3,89:1**  | 3,00:1  | conforme    | Contour de champ dans une carte                                              |
| `--color-brand`         | `--color-bg`             | #AE4328 sur #F4EEE4 | **5,00:1**  | 3,00:1  | conforme    | Bouton principal (forme) sur la page                                         |
| `--color-accent`        | `--color-bg`             | #0F5866 sur #F4EEE4 | **6,97:1**  | 3,00:1  | conforme    | Panneau du logo, ruban de badge, repère d'étape                              |
| `--color-success`       | `--color-bg`             | #2F6B34 sur #F4EEE4 | **5,55:1**  | 4,50:1  | conforme    | Texte de succès sur la page                                                  |
| `--color-success`       | `--color-surface`        | #2F6B34 sur #FBF8F3 | **6,05:1**  | 4,50:1  | conforme    | Texte de succès dans une carte                                               |
| `--color-success`       | `--color-success-bg`     | #2F6B34 sur #E4EEDF | **5,37:1**  | 4,50:1  | conforme    | Titre et icône dans un message de succès                                     |
| `--color-text`          | `--color-success-bg`     | #2A1F1A sur #E4EEDF | **13,43:1** | 4,50:1  | conforme    | Texte dans un message de succès                                              |
| `--color-error`         | `--color-bg`             | #A51D4A sur #F4EEE4 | **6,33:1**  | 4,50:1  | conforme    | Message d'erreur de champ sur la page                                        |
| `--color-error`         | `--color-surface`        | #A51D4A sur #FBF8F3 | **6,89:1**  | 4,50:1  | conforme    | Message d'erreur dans une carte, contour de champ en erreur                  |
| `--color-error`         | `--color-error-bg`       | #A51D4A sur #F8E3E8 | **5,96:1**  | 4,50:1  | conforme    | Titre et icône dans un message d'erreur                                      |
| `--color-text`          | `--color-error-bg`       | #2A1F1A sur #F8E3E8 | **13,09:1** | 4,50:1  | conforme    | Texte dans un message d'erreur                                               |
| `--color-on-error`      | `--color-error`          | #FFFFFF sur #A51D4A | **7,30:1**  | 4,50:1  | conforme    | Libellé d'un bouton de suppression                                           |
| `--color-warning`       | `--color-bg`             | #805300 sur #F4EEE4 | **5,76:1**  | 4,50:1  | conforme    | Texte d'avertissement sur la page                                            |
| `--color-warning`       | `--color-surface`        | #805300 sur #FBF8F3 | **6,28:1**  | 4,50:1  | conforme    | Texte d'avertissement dans une carte                                         |
| `--color-warning`       | `--color-warning-bg`     | #805300 sur #F6E8C8 | **5,48:1**  | 4,50:1  | conforme    | Titre et icône dans un avertissement                                         |
| `--color-text`          | `--color-warning-bg`     | #2A1F1A sur #F6E8C8 | **13,20:1** | 4,50:1  | conforme    | Texte dans un avertissement                                                  |
| `--color-info`          | `--color-bg`             | #2F55A4 sur #F4EEE4 | **6,15:1**  | 4,50:1  | conforme    | Texte d'information sur la page                                              |
| `--color-info`          | `--color-surface`        | #2F55A4 sur #FBF8F3 | **6,70:1**  | 4,50:1  | conforme    | Texte d'information dans une carte                                           |
| `--color-info`          | `--color-info-bg`        | #2F55A4 sur #E2E9F6 | **5,82:1**  | 4,50:1  | conforme    | Titre et icône dans une information                                          |
| `--color-text`          | `--color-info-bg`        | #2A1F1A sur #E2E9F6 | **13,15:1** | 4,50:1  | conforme    | Texte dans une information                                                   |
| `--color-on-brand`      | `--color-brand`          | #FFFFFF sur #AE4328 | **5,77:1**  | 3,00:1  | conforme    | Pictogramme sur le disque d'un badge obtenu                                  |
| `--color-text-muted`    | `--color-surface-sunken` | #5E5049 sur #EDE6DB | **6,22:1**  | 3,00:1  | conforme    | Cadenas d'un badge à débloquer                                               |
| `--color-text-disabled` | `--color-disabled-bg`    | #8F8279 sur #E6DED3 | **2,79:1**  | exempté | information | Bouton désactivé (exempté par le critère WCAG 1.4.3, donné pour information) |

<!-- fin:contrastes-clair -->

### 4.3 Contrastes du thème sombre (généré)

<!-- debut:contrastes-sombre -->

| Avant-plan              | Fond                     | Valeurs             | Ratio       | Seuil   | Résultat    | Usage                                                                        |
| ----------------------- | ------------------------ | ------------------- | ----------- | ------- | ----------- | ---------------------------------------------------------------------------- |
| `--color-text`          | `--color-bg`             | #F3ECE6 sur #1A1412 | **15,57:1** | 4,50:1  | conforme    | Texte courant sur la page                                                    |
| `--color-text`          | `--color-surface`        | #F3ECE6 sur #251D1A | **14,14:1** | 4,50:1  | conforme    | Texte courant dans une carte ou un champ                                     |
| `--color-text`          | `--color-surface-sunken` | #F3ECE6 sur #120E0C | **16,41:1** | 4,50:1  | conforme    | Texte dans une zone en retrait                                               |
| `--color-text-muted`    | `--color-bg`             | #BDAFA5 sur #1A1412 | **8,53:1**  | 4,50:1  | conforme    | Texte secondaire sur la page                                                 |
| `--color-text-muted`    | `--color-surface`        | #BDAFA5 sur #251D1A | **7,75:1**  | 4,50:1  | conforme    | Aide de champ, texte indicatif                                               |
| `--color-text-muted`    | `--color-surface-sunken` | #BDAFA5 sur #120E0C | **8,99:1**  | 4,50:1  | conforme    | Texte secondaire en retrait                                                  |
| `--color-brand`         | `--color-bg`             | #E9845F sur #1A1412 | **6,87:1**  | 4,80:1  | conforme    | Texte de marque sur la page (marge demandée : 4,8:1)                         |
| `--color-brand`         | `--color-surface`        | #E9845F sur #251D1A | **6,24:1**  | 4,80:1  | conforme    | Texte de marque dans une carte, bouton secondaire                            |
| `--color-brand`         | `--color-surface-sunken` | #E9845F sur #120E0C | **7,25:1**  | 4,50:1  | conforme    | Texte de marque en retrait                                                   |
| `--color-brand`         | `--color-brand-subtle`   | #E9845F sur #3A2219 | **5,57:1**  | 4,50:1  | conforme    | Texte de marque sur fond léger de marque                                     |
| `--color-on-brand`      | `--color-brand`          | #1A1412 sur #E9845F | **6,87:1**  | 4,50:1  | conforme    | Libellé du bouton principal                                                  |
| `--color-on-brand`      | `--color-brand-hover`    | #1A1412 sur #F29E7E | **8,64:1**  | 4,50:1  | conforme    | Libellé du bouton principal au survol                                        |
| `--color-on-brand`      | `--color-brand-active`   | #1A1412 sur #F7B59B | **10,44:1** | 4,50:1  | conforme    | Libellé du bouton principal enfoncé                                          |
| `--color-text`          | `--color-brand-subtle`   | #F3ECE6 sur #3A2219 | **12,61:1** | 4,50:1  | conforme    | Texte d'un élément sélectionné                                               |
| `--color-link`          | `--color-bg`             | #5FC3D3 sur #1A1412 | **8,87:1**  | 4,50:1  | conforme    | Lien sur la page                                                             |
| `--color-link`          | `--color-surface`        | #5FC3D3 sur #251D1A | **8,06:1**  | 4,50:1  | conforme    | Lien dans une carte                                                          |
| `--color-link-hover`    | `--color-bg`             | #8AD5E0 sur #1A1412 | **10,99:1** | 4,50:1  | conforme    | Lien survolé                                                                 |
| `--color-focus`         | `--color-bg`             | #5FC3D3 sur #1A1412 | **8,87:1**  | 3,00:1  | conforme    | Anneau de focus sur la page                                                  |
| `--color-focus`         | `--color-surface`        | #5FC3D3 sur #251D1A | **8,06:1**  | 3,00:1  | conforme    | Anneau de focus dans une carte                                               |
| `--color-border`        | `--color-bg`             | #8E7F75 sur #1A1412 | **4,72:1**  | 3,00:1  | conforme    | Contour de champ sur la page                                                 |
| `--color-border`        | `--color-surface`        | #8E7F75 sur #251D1A | **4,28:1**  | 3,00:1  | conforme    | Contour de champ dans une carte                                              |
| `--color-brand`         | `--color-bg`             | #E9845F sur #1A1412 | **6,87:1**  | 3,00:1  | conforme    | Bouton principal (forme) sur la page                                         |
| `--color-accent`        | `--color-bg`             | #5FC3D3 sur #1A1412 | **8,87:1**  | 3,00:1  | conforme    | Panneau du logo, ruban de badge, repère d'étape                              |
| `--color-success`       | `--color-bg`             | #7DC982 sur #1A1412 | **9,15:1**  | 4,50:1  | conforme    | Texte de succès sur la page                                                  |
| `--color-success`       | `--color-surface`        | #7DC982 sur #251D1A | **8,31:1**  | 4,50:1  | conforme    | Texte de succès dans une carte                                               |
| `--color-success`       | `--color-success-bg`     | #7DC982 sur #1C2A1D | **7,54:1**  | 4,50:1  | conforme    | Titre et icône dans un message de succès                                     |
| `--color-text`          | `--color-success-bg`     | #F3ECE6 sur #1C2A1D | **12,83:1** | 4,50:1  | conforme    | Texte dans un message de succès                                              |
| `--color-error`         | `--color-bg`             | #F28DA8 sur #1A1412 | **7,93:1**  | 4,50:1  | conforme    | Message d'erreur de champ sur la page                                        |
| `--color-error`         | `--color-surface`        | #F28DA8 sur #251D1A | **7,20:1**  | 4,50:1  | conforme    | Message d'erreur dans une carte, contour de champ en erreur                  |
| `--color-error`         | `--color-error-bg`       | #F28DA8 sur #341A22 | **6,94:1**  | 4,50:1  | conforme    | Titre et icône dans un message d'erreur                                      |
| `--color-text`          | `--color-error-bg`       | #F3ECE6 sur #341A22 | **13,63:1** | 4,50:1  | conforme    | Texte dans un message d'erreur                                               |
| `--color-on-error`      | `--color-error`          | #1A1412 sur #F28DA8 | **7,93:1**  | 4,50:1  | conforme    | Libellé d'un bouton de suppression                                           |
| `--color-warning`       | `--color-bg`             | #E8B74A sur #1A1412 | **9,80:1**  | 4,50:1  | conforme    | Texte d'avertissement sur la page                                            |
| `--color-warning`       | `--color-surface`        | #E8B74A sur #251D1A | **8,90:1**  | 4,50:1  | conforme    | Texte d'avertissement dans une carte                                         |
| `--color-warning`       | `--color-warning-bg`     | #E8B74A sur #2F2412 | **8,17:1**  | 4,50:1  | conforme    | Titre et icône dans un avertissement                                         |
| `--color-text`          | `--color-warning-bg`     | #F3ECE6 sur #2F2412 | **12,99:1** | 4,50:1  | conforme    | Texte dans un avertissement                                                  |
| `--color-info`          | `--color-bg`             | #93B2F2 sur #1A1412 | **8,58:1**  | 4,50:1  | conforme    | Texte d'information sur la page                                              |
| `--color-info`          | `--color-surface`        | #93B2F2 sur #251D1A | **7,79:1**  | 4,50:1  | conforme    | Texte d'information dans une carte                                           |
| `--color-info`          | `--color-info-bg`        | #93B2F2 sur #1A2236 | **7,45:1**  | 4,50:1  | conforme    | Titre et icône dans une information                                          |
| `--color-text`          | `--color-info-bg`        | #F3ECE6 sur #1A2236 | **13,53:1** | 4,50:1  | conforme    | Texte dans une information                                                   |
| `--color-on-brand`      | `--color-brand`          | #1A1412 sur #E9845F | **6,87:1**  | 3,00:1  | conforme    | Pictogramme sur le disque d'un badge obtenu                                  |
| `--color-text-muted`    | `--color-surface-sunken` | #BDAFA5 sur #120E0C | **8,99:1**  | 3,00:1  | conforme    | Cadenas d'un badge à débloquer                                               |
| `--color-text-disabled` | `--color-disabled-bg`    | #7D6F66 sur #2E2521 | **3,09:1**  | exempté | information | Bouton désactivé (exempté par le critère WCAG 1.4.3, donné pour information) |

<!-- fin:contrastes-sombre -->

### 4.4 Couleurs d'état distinctes de la marque (généré)

Distance de couleur Delta E CIE76 (espace CIELAB). Au delà de 20, deux couleurs ne se confondent pas à l'œil ; le script échoue sous ce seuil.

<!-- debut:distinctions -->

| Couleur           | Comparée à        | Delta E clair | Delta E sombre |
| ----------------- | ----------------- | ------------- | -------------- |
| `--color-error`   | `--color-brand`   | 32,4          | 35,0           |
| `--color-warning` | `--color-brand`   | 31,2          | 38,8           |
| `--color-success` | `--color-brand`   | 75,6          | 74,5           |
| `--color-info`    | `--color-brand`   | 89,5          | 78,4           |
| `--color-info`    | `--color-accent`  | 44,4          | 35,0           |
| `--color-success` | `--color-accent`  | 42,8          | 47,1           |
| `--color-error`   | `--color-warning` | 57,6          | 67,5           |

<!-- fin:distinctions -->

### 4.5 Règles d'emploi

- Texte de marque (#AE4328 en clair) : sur `--color-bg`, `--color-surface` ou `--color-brand-subtle` seulement.
- Liens : couleur `--color-link`, **toujours soulignés** (la couleur seule ne suffit pas), soulignement plus épais au survol.
- Le texte désactivé (`--color-text-disabled`) est exempté par le critère WCAG 1.4.3 ; il n'est utilisé que sur un contrôle réellement désactivé, jamais pour un texte à lire.
- Le voile des fenêtres modales (`--color-overlay`) est semi-transparent ; le texte n'est jamais posé directement dessus.

## 5. Typographies

| Rôle                                 | Police      | Graisses utilisées | Fichiers                                                      | Licence                                                      |
| ------------------------------------ | ----------- | ------------------ | ------------------------------------------------------------- | ------------------------------------------------------------ |
| Titres, mot-symbole, grands chiffres | Outfit      | 600                | `public/fonts/outfit-600.woff2`                               | SIL Open Font License 1.1, `public/fonts/OFL-Outfit.txt`     |
| Texte courant, libellés, boutons     | Public Sans | 400 et 600         | `public/fonts/public-sans-400.woff2`, `public-sans-600.woff2` | SIL Open Font License 1.1, `public/fonts/OFL-PublicSans.txt` |

- Les polices sont hébergées dans le dépôt (aucun CDN : la politique de sécurité `default-src 'self'` bloque Google Fonts). Elles sont réduites au jeu latin (français complet : accents, Œ et œ, guillemets « », apostrophe typographique, espace insécable, euro) et ne pèsent que 14 à 15 Ko chacune.
- La licence OFL autorise l'usage sur le web et dans un logo, la modification et la redistribution, à condition de joindre le fichier de licence et de ne pas vendre la police seule. Aucune des deux polices ne déclare de nom réservé.
- Déclarations `@font-face` : voir le haut de `brand/variables-design.css` (`font-display: swap`).
- Repli : `system-ui, sans-serif`.
- Pas d'italique (non chargé) : pour mettre en valeur, utiliser la graisse 600.
- L'espace fine insécable (U+202F) n'est pas dans les fichiers ; utiliser l'espace insécable (U+00A0) avant « : ; ! ? » et à l'intérieur des guillemets.

### Échelle

| Variable      | Taille | Interligne | Police          | Usage                                            |
| ------------- | ------ | ---------- | --------------- | ------------------------------------------------ |
| `--text-4xl`  | 36 px  | 1.15       | Outfit 600      | Titre de niveau 1 à partir de 640 px             |
| `--text-3xl`  | 30 px  | 1.2        | Outfit 600      | Titre de niveau 2 ; titre de niveau 1 sur mobile |
| `--text-2xl`  | 24 px  | 1.3        | Outfit 600      | Titre de niveau 3                                |
| `--text-xl`   | 20 px  | 1.35       | Outfit 600      | Titre de carte, niveau 4                         |
| `--text-lg`   | 18 px  | 1.5        | Public Sans 400 | Introduction, énoncé d'un indice                 |
| `--text-base` | 16 px  | 1.5        | Public Sans 400 | Texte courant, champs, boutons (600)             |
| `--text-sm`   | 14 px  | 1.45       | Public Sans 400 | Aides de champ, légendes, métadonnées            |

Rien sous 14 px. Les tailles sont en `rem` : elles suivent le réglage de taille de texte du navigateur, et la mise en page doit tenir à 200 %. Lignes de texte de 70 caractères au plus.

## 6. Espacements, rayons et ombres

- **Espacements** : base 4 px, échelle `--space-1` (4 px) à `--space-8` (64 px). Marges latérales de 16 px sur mobile, 24 à 64 px au delà.
- **Rayons** : 4 px (étiquettes, cases), 8 px (boutons, champs, messages, comme le coude intérieur du poteau), 16 px (cartes, fenêtres), plein pour les pastilles.
- **Ombres** : légères et chaudes en clair (`--shadow-1` au repos, `--shadow-2` au survol et pour les menus). En sombre, les ombres se voient peu : la séparation repose sur `--color-surface` plus clair que le fond et sur `--color-border-subtle`.
- **Cibles** : 44 px de haut et de large au minimum pour tout élément cliquable (`--control-min-height`), 8 px d'écart entre deux cibles. Seule exception : un lien placé dans une phrase garde la hauteur de la ligne (exemption du critère WCAG 2.5.8).
- **Mouvement** : transitions courtes (120 ms et 200 ms) ; à 0 ms quand `prefers-reduced-motion: reduce` est actif. Aucune animation qui clignote ou qui boucle, à une exception : l'icône de l'indicateur de chargement tourne tant que le chargement dure, et reste fixe quand l'utilisateur demande moins de mouvement.

## 7. Iconographie

- Bibliothèque conseillée : **Lucide** (`lucide-react`, licence ISC), une seule bibliothèque, importée icône par icône pour rester légère. Son trait régulier et ses angles nets s'accordent avec Outfit.
- Trait de 2 px, tailles 20 px (dans le texte et les boutons) et 24 px (navigation), couleur `currentColor`.
- Une icône seule dans un bouton porte un `aria-label` en français ; une icône décorative à côté d'un texte porte `aria-hidden="true"`.
- Icônes d'état : coche dans un cercle (succès), croix dans un cercle (erreur), triangle avec point d'exclamation (avertissement), « i » dans un cercle (information).
- Les icônes fonctionnelles (loupe pour rechercher, carte pour localiser) sont permises ; elles ne servent jamais d'illustration de marque.

## 8. Badges de récompense

Gabarits dans `brand/badges/` et `public/badges/` : `badge-obtenu-clair.svg`, `badge-obtenu-sombre.svg`, `badge-a-debloquer-clair.svg`, `badge-a-debloquer-sombre.svg` (grille de 128 unités).

- **Anatomie** : disque de marque (rayon 46, centre 64 et 58), anneau intérieur de 3 unités (rayon 38), pictogramme au centre dans un carré de 40 unités (trait de 8, extrémités arrondies, couleur `--color-on-brand`), ruban en forme de panneau qui pointe vers la droite (rappel du logo), en `--color-accent`, détouré par un jour de la couleur du fond.
- **Obtenu** : couleurs pleines. **À débloquer** : disque et ruban en `--color-surface-sunken` avec contour pointillé `--color-border`, cadenas en `--color-text-muted`.
- **Tailles** : 96 px (fin de chasse E-06), 64 px (Mon espace E-07), 48 px au minimum (listes).
- **Texte** : le nom du badge et son état (« Obtenu le 12 mars », « À débloquer ») s'écrivent en HTML sous l'image, jamais dans l'image. L'image a un `alt` qui dit la même chose, ou `alt=""` si le texte visible suffit.
- **Pictogramme** : la coche par défaut ; un pictogramme propre à une chasse est possible s'il tient dans le carré central, au même trait.
- Animation d'obtention : un simple agrandissement de 0,9 à 1 en 200 ms, supprimé si le mouvement est réduit.

## 9. États des composants

| Composant                   | Repos                                                                                                      | Survol                                     | Focus clavier                            | Enfoncé                                                     | Désactivé                                                                      | Erreur                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Bouton principal            | Fond `--color-brand`, texte `--color-on-brand` 600                                                         | Fond `--color-brand-hover`                 | Anneau `--focus-ring`, décalé de 2 px    | Fond `--color-brand-active`                                 | Fond `--color-disabled-bg`, texte `--color-text-disabled`, attribut `disabled` | Sans objet                                                                                                                     |
| Bouton secondaire           | Fond `--color-surface`, contour 2 px et texte `--color-brand`                                              | Fond `--color-brand-subtle`                | Anneau `--focus-ring`                    | Fond `--color-brand-subtle`, contour `--color-brand-active` | Contour et texte `--color-text-disabled`                                       | Sans objet                                                                                                                     |
| Bouton de suppression       | Fond `--color-error`, texte `--color-on-error`                                                             | Fond assombri de 10 %                      | Anneau `--focus-ring`                    | Idem survol                                                 | Comme le bouton principal                                                      | Sans objet                                                                                                                     |
| Bouton discret              | Sans fond ni contour, texte `--color-link` 600 souligné, cible de 44 px                                    | `--color-link-hover`, soulignement de 2 px | Anneau `--focus-ring`                    | Idem survol                                                 | Texte `--color-text-disabled`, sans soulignement, attribut `disabled`          | Sans objet                                                                                                                     |
| Bouton nu (icône seule)     | 44 × 44 px, sans fond ni contour, icône 24 px en `--color-text`, nom accessible obligatoire (`aria-label`) | Fond `--color-surface-sunken`              | Anneau `--focus-ring`                    | Fond `--color-brand-subtle`                                 | Icône `--color-text-disabled`, attribut `disabled`                             | Sans objet                                                                                                                     |
| Lien                        | `--color-link`, souligné                                                                                   | `--color-link-hover`, soulignement de 2 px | Anneau `--focus-ring`                    | Idem survol                                                 | Non utilisé (retirer le lien)                                                  | Sans objet                                                                                                                     |
| Champ de saisie             | Fond `--color-surface`, contour 1 px `--color-border`, libellé visible au dessus                           | Contour `--color-text-muted`               | Anneau `--focus-ring`                    | Sans objet                                                  | Fond `--color-disabled-bg`, texte `--color-text-disabled`                      | Contour 2 px `--color-error`, message sous le champ en `--color-error` avec icône, `aria-invalid="true"` et `aria-describedby` |
| Case à cocher, bouton radio | Contour 2 px `--color-border`, 20 px dans une cible de 44 px                                               | Contour `--color-text-muted`               | Anneau `--focus-ring`                    | Sans objet                                                  | `--color-text-disabled`                                                        | Comme le champ                                                                                                                 |
| Carte cliquable             | Fond `--color-surface`, `--shadow-1`, rayon 16 px                                                          | `--shadow-2`                               | Anneau `--focus-ring` autour de la carte | Sans objet                                                  | Sans objet                                                                     | Sans objet                                                                                                                     |
| Message d'état              | Fond `--color-*-bg`, bordure gauche 4 px et titre en `--color-*`, icône et texte                           | Sans objet                                 | Sans objet                               | Sans objet                                                  | Sans objet                                                                     | `role="alert"` pour une erreur, `role="status"` sinon                                                                          |

Chaque bouton fait 44 px de haut au minimum ; le libellé est un verbe (« Valider », « Rejoindre la chasse »). Un bouton en cours d'envoi garde sa taille, affiche « Envoi… » et reçoit `aria-busy="true"`.

## 10. Accessibilité

Exigence ENF-006, dans le thème clair comme dans le thème sombre.

- Texte à 4,5:1 au moins sur son fond, contours de champ, focus et éléments graphiques utiles à 3:1 (calculés aux sections 4.2 et 4.3).
- Focus toujours visible : `outline: var(--focus-ring); outline-offset: 2px;` sur `:focus-visible`, jamais `outline: none` sans remplacement.
- Chaque champ a un libellé visible relié par `for` et `id` ; le texte indicatif ne remplace jamais le libellé.
- Tout se fait au clavier, dans l'ordre de lecture ; lien d'évitement « Aller au contenu » en tête de page.
- Une information ne passe jamais par la couleur seule (icône et texte, liens soulignés).
- `prefers-reduced-motion` respecté (durées à 0 ms).
- Utilisable à 360 px de large sans défilement horizontal, cibles de 44 px (sauf un lien dans une phrase, exempté par le critère WCAG 2.5.8), texte à 200 % sans perte.
- Langue de la page `lang="fr"`, titres hiérarchisés sans saut de niveau.

## 11. Tests réalisés

**Contrastes** (`python3 brand/scripts/contrastes.py`) : 86 couples vérifiés (43 par thème) et 14 distinctions de couleur, tous conformes.

**Lisibilité à petite taille** (`python3 brand/scripts/test_petite_taille.py`) sur des rendus PNG réels produits par Chrome à 16 et 32 px. Chaque pixel est rangé dans la couleur pure la plus proche ; la flèche est jugée lisible si assez de colonnes de panneau dépassent le pied du poteau, si leur hauteur décroît jusqu'à une pointe et si le panneau pèse plus que le poteau.

| Rendu                                            | Taille | Colonnes de flèche après le pied (hauteurs) | Requis | Pointe | Panneau / poteau (px) | Lisible | Attendu |
| ------------------------------------------------ | ------ | ------------------------------------------- | ------ | ------ | --------------------- | ------- | ------- |
| `public/favicon-16.png`                          | 16 px  | 4 (6, 6, 4, 2)                              | 3      | oui    | 78 / 33               | oui     | oui     |
| `public/favicon-32.png`                          | 32 px  | 8 (12, 12, 12, 10, 8, 6, 4, 2)              | 5      | oui    | 306 / 132             | oui     | oui     |
| `brand/tests/rendu-favicon-16-onglet-sombre.png` | 16 px  | 4 (6, 6, 4, 2)                              | 3      | oui    | 78 / 33               | oui     | oui     |
| `brand/tests/rendu-favicon-32-onglet-sombre.png` | 32 px  | 8 (12, 12, 12, 10, 8, 6, 4, 2)              | 5      | oui    | 306 / 132             | oui     | oui     |
| `brand/tests/rendu-petit-sombre-16.png`          | 16 px  | 4 (6, 6, 4, 2)                              | 3      | oui    | 78 / 33               | oui     | oui     |
| `brand/tests/rendu-symbole-principal-32.png`     | 32 px  | 5 (8, 8, 6, 4, 2)                           | 5      | oui    | 172 / 122             | oui     | oui     |
| `brand/tests/rendu-symbole-principal-16.png`     | 16 px  | 2 (3, 1)                                    | 3      | oui    | 52 / 37               | non     | non     |
| `brand/tests/rendu-phase1-16.png`                | 16 px  | 0 (aucune)                                  | 3      | non    | 28 / 41               | non     | non     |
| `brand/tests/rendu-phase1-32.png`                | 32 px  | 0 (aucune)                                  | 5      | non    | 108 / 175             | non     | non     |

Lecture : le symbole de la phase de concepts perdait sa flèche à 16 et 32 px ; le symbole principal actuel tient à 32 px mais pas à 16 px, d'où le symbole petite taille, lisible à 16 et 32 px en thème clair, en thème sombre et sur un onglet sombre.

**Audit des SVG** (script d'audit, tous les SVG du kit) : aucun texte non vectorisé, aucune image matricielle, aucun filtre, aucun dégradé ; deux couleurs au plus pour chaque logo et symbole, cinq pour les gabarits de badge.

## 12. Ton des textes d'interface

- Français simple, phrases courtes, vouvoiement (« Saisissez votre réponse »).
- Ton d'aventure bienveillant, jamais enfantin : « Bien joué, l'étape 4 est débloquée » plutôt que « Super !!! ».
- Côté Organisateur, sobre et précis : « Chasse publiée », « 3 étapes sans indice ».
- Les messages d'erreur disent ce qui se passe et quoi faire, sans détail technique : « Ce n'est pas la bonne réponse. Relisez l'indice ou demandez de l'aide. »
- Boutons : un verbe d'action. Pas de capitales entières, pas de points d'exclamation en série, pas de tirets longs : une virgule, deux points ou une nouvelle phrase.

## 13. Variables de design (généré)

Table à reprendre telle quelle dans `src/styles/` (thème clair dans `:root` et `[data-theme='light']`, thème sombre dans `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) }` et `[data-theme='dark']`). Le fichier `brand/variables-design.css` contient exactement ces déclarations, avec les `@font-face`. « identique » signifie que la valeur ne change pas en thème sombre.

<!-- debut:variables -->

| Variable                 | Thème clair                                                          | Thème sombre                    | Usage                                                                              |
| ------------------------ | -------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------- |
| `--color-bg`             | `#F4EEE4`                                                            | `#1A1412`                       | Fond de page                                                                       |
| `--color-surface`        | `#FBF8F3`                                                            | `#251D1A`                       | Cartes, champs de saisie, en-tête, menus                                           |
| `--color-surface-sunken` | `#EDE6DB`                                                            | `#120E0C`                       | Zones en retrait, barre de progression vide, badge à débloquer                     |
| `--color-text`           | `#2A1F1A`                                                            | `#F3ECE6`                       | Texte courant et titres                                                            |
| `--color-text-muted`     | `#5E5049`                                                            | `#BDAFA5`                       | Texte secondaire, aides de champ, texte indicatif (placeholder)                    |
| `--color-text-disabled`  | `#8F8279`                                                            | `#7D6F66`                       | Texte d'un contrôle désactivé (toujours avec l'attribut disabled)                  |
| `--color-border`         | `#8A7A6E`                                                            | `#8E7F75`                       | Contour des champs, cases, boutons secondaires (3:1 minimum)                       |
| `--color-border-subtle`  | `#DDD3C6`                                                            | `#3A2F2A`                       | Séparateurs et contours décoratifs de cartes (aucune information portée)           |
| `--color-brand`          | `#AE4328`                                                            | `#E9845F`                       | Couleur de marque : bouton principal, poteau du logo, mot-symbole, texte de marque |
| `--color-brand-hover`    | `#8F3520`                                                            | `#F29E7E`                       | Bouton principal au survol                                                         |
| `--color-brand-active`   | `#7A2D1B`                                                            | `#F7B59B`                       | Bouton principal enfoncé                                                           |
| `--color-brand-subtle`   | `#F6E2D9`                                                            | `#3A2219`                       | Fond léger de marque : élément sélectionné, survol du bouton secondaire            |
| `--color-on-brand`       | `#FFFFFF`                                                            | `#1A1412`                       | Texte et icône posés sur la couleur de marque                                      |
| `--color-accent`         | `#0F5866`                                                            | `#5FC3D3`                       | Panneau du logo, ruban des badges, repères de parcours (étape en cours)            |
| `--color-link`           | `#0F5866`                                                            | `#5FC3D3`                       | Liens dans le texte (toujours soulignés)                                           |
| `--color-link-hover`     | `#0B4550`                                                            | `#8AD5E0`                       | Lien au survol                                                                     |
| `--color-focus`          | `#0F5866`                                                            | `#5FC3D3`                       | Anneau de focus clavier                                                            |
| `--color-success`        | `#2F6B34`                                                            | `#7DC982`                       | Succès : texte, icône et contour (réponse juste, étape validée)                    |
| `--color-success-bg`     | `#E4EEDF`                                                            | `#1C2A1D`                       | Fond d'un message de succès                                                        |
| `--color-error`          | `#A51D4A`                                                            | `#F28DA8`                       | Erreur : texte, icône et contour de champ en erreur                                |
| `--color-error-bg`       | `#F8E3E8`                                                            | `#341A22`                       | Fond d'un message d'erreur                                                         |
| `--color-on-error`       | `#FFFFFF`                                                            | `#1A1412`                       | Texte d'un bouton de suppression (fond --color-error)                              |
| `--color-warning`        | `#805300`                                                            | `#E8B74A`                       | Avertissement : texte, icône et contour                                            |
| `--color-warning-bg`     | `#F6E8C8`                                                            | `#2F2412`                       | Fond d'un avertissement                                                            |
| `--color-info`           | `#2F55A4`                                                            | `#93B2F2`                       | Information : texte, icône et contour                                              |
| `--color-info-bg`        | `#E2E9F6`                                                            | `#1A2236`                       | Fond d'une information                                                             |
| `--color-disabled-bg`    | `#E6DED3`                                                            | `#2E2521`                       | Fond d'un bouton désactivé                                                         |
| `--color-overlay`        | `rgba(42, 31, 26, 0.55)`                                             | `rgba(0, 0, 0, 0.65)`           | Voile derrière une fenêtre modale                                                  |
| `--font-title`           | `'Outfit', system-ui, sans-serif`                                    | `identique`                     | Titres, mot-symbole, chiffres mis en avant (graisse 600)                           |
| `--font-body`            | `'Public Sans', system-ui, sans-serif`                               | `identique`                     | Texte courant, libellés, boutons (graisses 400 et 600)                             |
| `--weight-regular`       | `400`                                                                | `identique`                     | Texte courant                                                                      |
| `--weight-semibold`      | `600`                                                                | `identique`                     | Titres, libellés de bouton, texte important                                        |
| `--text-sm`              | `0.875rem`                                                           | `identique`                     | 14 px, interligne 1.45 : aides de champ, légendes, métadonnées                     |
| `--text-base`            | `1rem`                                                               | `identique`                     | 16 px, interligne 1.5 : texte courant, champs, boutons                             |
| `--text-lg`              | `1.125rem`                                                           | `identique`                     | 18 px, interligne 1.5 : texte d'introduction, énoncé d'un indice                   |
| `--text-xl`              | `1.25rem`                                                            | `identique`                     | 20 px, interligne 1.35 : titre de niveau 4, titre de carte                         |
| `--text-2xl`             | `1.5rem`                                                             | `identique`                     | 24 px, interligne 1.3 : titre de niveau 3                                          |
| `--text-3xl`             | `1.875rem`                                                           | `identique`                     | 30 px, interligne 1.2 : titre de niveau 2 ; titre de niveau 1 sous 640 px          |
| `--text-4xl`             | `2.25rem`                                                            | `identique`                     | 36 px, interligne 1.15 : titre de niveau 1 à partir de 640 px                      |
| `--leading-tight`        | `1.2`                                                                | `identique`                     | Interligne des titres                                                              |
| `--leading-body`         | `1.5`                                                                | `identique`                     | Interligne du texte courant                                                        |
| `--space-1`              | `0.25rem`                                                            | `identique`                     | 4 px : écart icône et texte                                                        |
| `--space-2`              | `0.5rem`                                                             | `identique`                     | 8 px : écart libellé et champ, entre puces                                         |
| `--space-3`              | `0.75rem`                                                            | `identique`                     | 12 px : marge interne verticale des boutons et champs                              |
| `--space-4`              | `1rem`                                                               | `identique`                     | 16 px : marge interne des cartes, marges latérales mobiles                         |
| `--space-5`              | `1.5rem`                                                             | `identique`                     | 24 px : écart entre champs d'un formulaire, entre cartes                           |
| `--space-6`              | `2rem`                                                               | `identique`                     | 32 px : écart entre sections                                                       |
| `--space-7`              | `3rem`                                                               | `identique`                     | 48 px : grands blocs, haut de page                                                 |
| `--space-8`              | `4rem`                                                               | `identique`                     | 64 px : marges de page sur grand écran                                             |
| `--radius-sm`            | `4px`                                                                | `identique`                     | Étiquettes, cases à cocher                                                         |
| `--radius-md`            | `8px`                                                                | `identique`                     | Boutons, champs, messages                                                          |
| `--radius-lg`            | `16px`                                                               | `identique`                     | Cartes, fenêtres modales                                                           |
| `--radius-full`          | `999px`                                                              | `identique`                     | Pastilles, avatars, barre de progression                                           |
| `--shadow-1`             | `0 1px 2px rgba(42, 31, 26, 0.08), 0 1px 3px rgba(42, 31, 26, 0.06)` | `0 1px 2px rgba(0, 0, 0, 0.5)`  | Cartes au repos                                                                    |
| `--shadow-2`             | `0 4px 12px rgba(42, 31, 26, 0.12)`                                  | `0 4px 16px rgba(0, 0, 0, 0.6)` | Carte au survol, menus, fenêtres modales                                           |
| `--border-width`         | `1px`                                                                | `identique`                     | Contours de champs et de cartes                                                    |
| `--border-width-strong`  | `2px`                                                                | `identique`                     | Bouton secondaire, champ en erreur                                                 |
| `--focus-ring`           | `3px solid var(--color-focus)`                                       | `identique`                     | Contour de focus (outline), avec outline-offset: 2px                               |
| `--control-min-height`   | `44px`                                                               | `identique`                     | Hauteur minimale des boutons, champs et cibles tactiles                            |
| `--content-width`        | `64rem`                                                              | `identique`                     | Largeur maximale du contenu                                                        |
| `--duration-fast`        | `120ms`                                                              | `identique`                     | Survol, focus (0ms si prefers-reduced-motion: reduce)                              |
| `--duration-base`        | `200ms`                                                              | `identique`                     | Ouverture de menu, apparition d'un message (0ms si mouvement réduit)               |
| `--easing-standard`      | `cubic-bezier(0.2, 0, 0, 1)`                                         | `identique`                     | Courbe des transitions                                                             |

<!-- fin:variables -->
