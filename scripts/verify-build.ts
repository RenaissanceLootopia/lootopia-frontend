// Vérifie après `npm run build` que la page de démonstration n'est pas livrée en production.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const DIST = new URL('../dist/', import.meta.url).pathname
// Textes propres à la page /demo : ils survivent à la minification, contrairement aux noms.
const MARKERS = ['Démonstration du thème', 'demo-page']

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? listFiles(path) : [path]
  })
}

const files = listFiles(DIST).filter((file) => /\.(html|js|css)$/.test(file))
const offenders = files.filter((file) => {
  const content = readFileSync(file, 'utf8')
  return MARKERS.some((marker) => content.includes(marker))
})

if (files.length === 0) {
  console.error('dist/ est vide : lancez npm run build avant cette vérification.')
  process.exit(1)
}
if (offenders.length > 0) {
  console.error(
    `La page de démonstration se trouve dans le build de production :\n${offenders.join('\n')}`,
  )
  process.exit(1)
}
console.log(`Build vérifié : ${files.length} fichiers, aucune trace de la page /demo.`)
