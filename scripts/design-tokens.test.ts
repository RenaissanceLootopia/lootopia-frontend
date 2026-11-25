// Garantit que les variables de design du code restent celles de la charte :
// src/theme/tokens.ts et src/styles/tokens.css contre brand/tokens.json et brand/variables-design.css.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { APP_ONLY_VARIABLES, cssVariables, renderTokensCss } from '../src/theme/cssVariables.ts'

// Chemins relatifs à la racine du dépôt, d'où Vitest est lancé.
function read(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf8')
}

interface BrandToken {
  nom: string
  clair: string
  sombre: string
}

interface ThemeBlocks {
  light: Map<string, string>
  darkMedia: Map<string, string>
  darkAttribute: Map<string, string>
  reducedMotion: Map<string, string>
}

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

function parseDeclarations(body: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const declaration of body.split(';')) {
    const index = declaration.indexOf(':')
    if (index === -1) continue
    map.set(declaration.slice(0, index).trim(), normalize(declaration.slice(index + 1)))
  }
  return map
}

function block(css: string, pattern: RegExp): Map<string, string> {
  const match = pattern.exec(css)
  if (!match) throw new Error(`Bloc introuvable : ${pattern}`)
  return parseDeclarations(match[1])
}

function parseThemeBlocks(source: string): ThemeBlocks {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
  return {
    light: block(css, /:root,\s*\[data-theme='light'\]\s*\{([^}]*)\}/),
    darkMedia: block(
      css,
      /@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme='light'\]\)\s*\{([^}]*)\}/,
    ),
    darkAttribute: block(css, /(?:^|\n)\[data-theme='dark'\]\s*\{([^}]*)\}/),
    reducedMotion: block(
      css,
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*:root\s*\{([^}]*)\}/,
    ),
  }
}

function fontFaces(source: string): string[] {
  return (source.match(/@font-face\s*\{[^}]*\}/g) ?? []).map(normalize)
}

const brandJson = JSON.parse(read('brand/tokens.json')) as {
  couleurs: BrandToken[]
  autres: BrandToken[]
}
const brandTokens = [...brandJson.couleurs, ...brandJson.autres]
const brandCss = read('brand/variables-design.css')
const siteCss = read('src/styles/tokens.css')

describe('variables de design', () => {
  const variables = new Map(cssVariables().map((v) => [v.name, v]))

  it('reprend chaque valeur de brand/tokens.json dans src/theme/tokens.ts', () => {
    for (const token of brandTokens) {
      const variable = variables.get(token.nom)
      expect(variable, token.nom).toBeDefined()
      expect(normalize(variable!.light), `${token.nom} (clair)`).toBe(normalize(token.clair))
      const expectedDark = token.sombre === 'identique' ? token.clair : token.sombre
      expect(normalize(variable!.dark ?? variable!.light), `${token.nom} (sombre)`).toBe(
        normalize(expectedDark),
      )
    }
  })

  it("n'ajoute que les variables propres au site, issues de la charte", () => {
    const brandNames = new Set(brandTokens.map((token) => token.nom))
    const extras = [...variables.keys()].filter((name) => !brandNames.has(name))
    expect(extras).toEqual([...APP_ONLY_VARIABLES])
  })

  it('garde src/styles/tokens.css à jour (sinon : npm run tokens)', () => {
    expect(siteCss).toBe(renderTokensCss())
  })

  it('déclare dans src/styles/tokens.css exactement les valeurs de brand/variables-design.css', () => {
    const brand = parseThemeBlocks(brandCss)
    const site = parseThemeBlocks(siteCss)
    for (const name of APP_ONLY_VARIABLES) site.light.delete(name)
    expect(site.light).toEqual(brand.light)
    expect(site.darkMedia).toEqual(brand.darkMedia)
    expect(site.darkAttribute).toEqual(brand.darkAttribute)
    expect(site.reducedMotion).toEqual(brand.reducedMotion)
  })

  it('charge les polices avec les mêmes @font-face que la charte (font-display: swap)', () => {
    const site = fontFaces(read('src/styles/fonts.css'))
    expect(site).toEqual(fontFaces(brandCss))
    expect(site).toHaveLength(3)
    for (const face of site) expect(face).toContain('font-display: swap')
  })
})
