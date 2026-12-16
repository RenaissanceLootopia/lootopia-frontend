// Met à jour la copie du contrat OpenAPI du backend (openapi/openapi.json), puis régénère les types.
// Usage :
//   npm run api:sync                       dernière CI réussie de develop (par défaut, pendant un sprint)
//   npm run api:sync -- --release v1.2.0   contrat joint à une release (au moment d'une livraison)
//   npm run api:sync -- --url http://localhost:8080/api/docs/openapi.json   backend lancé en local
// Les deux premières sources passent par la CLI gh : les dépôts sont privés.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BACKEND_REPO = 'RenaissanceLootopia/lootopia-backend'
const CONTRACT = fileURLToPath(new URL('../openapi/openapi.json', import.meta.url))

function gh(args: string[]): string {
  return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
}

function downloadToTemp(download: (directory: string) => void): string {
  const directory = mkdtempSync(join(tmpdir(), 'lootopia-openapi-'))
  try {
    download(directory)
    return readFileSync(join(directory, 'openapi.json'), 'utf8')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

function fromLatestDevelopRun(): string {
  const [runId, sha] = gh([
    'run',
    'list',
    '--repo',
    BACKEND_REPO,
    '--workflow',
    'ci.yml',
    '--branch',
    'develop',
    '--status',
    'success',
    '--limit',
    '1',
    '--json',
    'databaseId,headSha',
    '--jq',
    '.[0] | "\\(.databaseId) \\(.headSha)"',
  ]).split(' ')
  if (!runId) throw new Error('Aucune exécution réussie de la CI backend sur develop.')
  console.log(`Contrat de develop, commit ${sha.slice(0, 7)} (exécution ${runId}).`)
  return downloadToTemp((directory) =>
    gh(['run', 'download', runId, '--repo', BACKEND_REPO, '--name', 'openapi', '--dir', directory]),
  )
}

function fromRelease(tag: string): string {
  console.log(`Contrat de la release ${tag}.`)
  return downloadToTemp((directory) =>
    gh([
      'release',
      'download',
      tag,
      '--repo',
      BACKEND_REPO,
      '--pattern',
      'openapi.json',
      '--dir',
      directory,
    ]),
  )
}

async function fromUrl(url: string): Promise<string> {
  console.log(`Contrat lu sur ${url}.`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} a répondu ${response.status}.`)
  return response.text()
}

async function readContract([option, value]: string[]): Promise<string> {
  if (option === undefined) return fromLatestDevelopRun()
  if (option === '--release' && value) return fromRelease(value)
  if (option === '--url' && value) return fromUrl(value)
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
