// Met à jour la copie du contrat OpenAPI du backend (openapi/openapi.json), puis régénère les types.
// Usage :
//   npm run api:sync                       contrat de develop (par défaut, pendant un sprint)
//   npm run api:sync -- --release v1.2.0   contrat joint à une release (au moment d'une livraison)
//   npm run api:sync -- --url http://localhost:8080/api/docs/openapi.json   backend lancé en local
// Les deux premières sources sont des releases publiques du backend, lisibles sans compte GitHub
// (ADR-011 du backend) : contrat-develop est une pré-release que la CI du backend tient à jour.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BACKEND_RELEASES = 'https://github.com/RenaissanceLootopia/lootopia-backend/releases/download'
const DEVELOP_TAG = 'contrat-develop'
const CONTRACT = fileURLToPath(new URL('../openapi/openapi.json', import.meta.url))

async function download(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} a répondu ${response.status}.`)
  return response.text()
}

async function readContract([option, value]: string[]): Promise<string> {
  if (option === undefined) {
    console.log('Contrat de develop (pré-release contrat-develop du backend).')
    return download(`${BACKEND_RELEASES}/${DEVELOP_TAG}/openapi.json`)
  }
  if (option === '--release' && value) {
    console.log(`Contrat de la release ${value}.`)
    return download(`${BACKEND_RELEASES}/${encodeURIComponent(value)}/openapi.json`)
  }
  if (option === '--url' && value) {
    console.log(`Contrat lu sur ${value}.`)
    return download(value)
  }
  throw new Error('Usage : npm run api:sync [-- --release <tag> | --url <adresse>]')
}

const raw = await readContract(process.argv.slice(2))
const spec = JSON.parse(raw) as { openapi?: string }
if (!spec.openapi) throw new Error("Le fichier reçu n'est pas une description OpenAPI.")
// Mise en forme stable : le diff de la PR montre seulement ce qui a changé dans le contrat.
writeFileSync(CONTRACT, JSON.stringify(spec, null, 2) + '\n')
execFileSync('npm', ['run', '--silent', 'api:generate'], { stdio: 'inherit' })
console.log(
  'Contrat et types à jour. Lancez npm run typecheck pour voir ce que le changement casse.',
)
