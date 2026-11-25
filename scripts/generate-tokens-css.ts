// Régénère src/styles/tokens.css depuis src/theme/tokens.ts (commande : npm run tokens).
import { writeFileSync } from 'node:fs'
import { renderTokensCss } from '../src/theme/cssVariables.ts'

const target = new URL('../src/styles/tokens.css', import.meta.url)
writeFileSync(target, renderTokensCss())
console.log('src/styles/tokens.css régénéré.')
