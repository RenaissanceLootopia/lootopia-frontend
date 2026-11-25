// Pose le thème mémorisé sur <html> avant le premier rendu, pour éviter un éclair de l'autre thème.
// Fichier séparé plutôt que script en ligne : la politique de sécurité prévue est default-src 'self'.
// Même clé et mêmes valeurs que src/theme/themeStore.ts.
;(function () {
  try {
    const theme = window.localStorage.getItem('lootopia.theme')
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme)
    }
  } catch {
    // Stockage indisponible : le thème du système s'applique par les media queries.
  }
})()
