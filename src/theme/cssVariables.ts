import {
  borderWidth,
  colors,
  contentWidth,
  controlMinHeight,
  duration,
  easing,
  focusRing,
  fontFallback,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  radius,
  shadows,
  space,
  textLineHeight,
  type ColorName,
  type FontSizeName,
} from './tokens.ts'

/** Une variable CSS : sa valeur en thème clair et, si elle change, en thème sombre. */
export interface CssVariable {
  name: string
  light: string
  dark?: string
}

/**
 * Variables qui ne figurent pas dans `brand/tokens.json` mais dont la valeur vient de la charte
 * (section 5, interligne de chaque taille de texte). Le test de synchronisation les autorise.
 */
export const APP_ONLY_VARIABLES = [
  '--leading-sm',
  '--leading-lg',
  '--leading-xl',
  '--leading-2xl',
  '--leading-3xl',
  '--leading-4xl',
] as const

const ROOT_FONT_SIZE = 16

function rem(px: number): string {
  return `${px / ROOT_FONT_SIZE}rem`
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function cssColor(value: string): string {
  return value.startsWith('#') ? value.toLowerCase() : value
}

function fontStack(family: string): string {
  return `'${family}', ${fontFallback}`
}

/** Liste ordonnée des variables CSS, dans l'ordre de `brand/tokens.json`. */
export function cssVariables(): CssVariable[] {
  const colorVariables = (Object.keys(colors.light) as ColorName[]).map((key) => ({
    name: `--color-${kebab(key)}`,
    light: cssColor(colors.light[key]),
    dark: cssColor(colors.dark[key]),
  }))

  const sizes = Object.keys(fontSize) as FontSizeName[]

  return [
    ...colorVariables,
    { name: '--font-title', light: fontStack(fontFamily.title) },
    { name: '--font-body', light: fontStack(fontFamily.body) },
    { name: '--weight-regular', light: String(fontWeight.regular) },
    { name: '--weight-semibold', light: String(fontWeight.semibold) },
    ...sizes.map((size) => ({ name: `--text-${size}`, light: rem(fontSize[size]) })),
    { name: '--leading-tight', light: String(lineHeight.tight) },
    { name: '--leading-body', light: String(lineHeight.body) },
    ...Object.entries(space).map(([step, px]) => ({ name: `--space-${step}`, light: rem(px) })),
    ...Object.entries(radius).map(([size, px]) => ({ name: `--radius-${size}`, light: `${px}px` })),
    { name: '--shadow-1', light: shadows.light[1], dark: shadows.dark[1] },
    { name: '--shadow-2', light: shadows.light[2], dark: shadows.dark[2] },
    { name: '--border-width', light: `${borderWidth.default}px` },
    { name: '--border-width-strong', light: `${borderWidth.strong}px` },
    { name: '--focus-ring', light: `${focusRing.width}px solid var(--color-focus)` },
    { name: '--control-min-height', light: `${controlMinHeight}px` },
    { name: '--content-width', light: rem(contentWidth) },
    { name: '--duration-fast', light: `${duration.fast}ms` },
    { name: '--duration-base', light: `${duration.base}ms` },
    { name: '--easing-standard', light: `cubic-bezier(${easing.standard.join(', ')})` },
    ...sizes
      .filter((size) => size !== 'base')
      .map((size) => ({ name: `--leading-${size}`, light: String(textLineHeight[size]) })),
  ]
}

function declarations(entries: [string, string][], indent: string): string {
  return entries.map(([name, value]) => `${indent}${name}: ${value};`).join('\n')
}

/** Contenu de `src/styles/tokens.css`, même structure que `brand/variables-design.css`. */
export function renderTokensCss(): string {
  const variables = cssVariables()
  const light = variables.map((v): [string, string] => [v.name, v.light])
  const dark = variables
    .filter((v) => v.dark !== undefined && v.dark !== v.light)
    .map((v): [string, string] => [v.name, v.dark as string])

  return `/* Variables de design de Lootopia.
   Fichier généré par \`npm run tokens\` depuis src/theme/tokens.ts : ne pas le modifier à la main.
   Thème clair par défaut, thème sombre selon le système ou le choix mémorisé (data-theme). */

:root,
[data-theme='light'] {
  color-scheme: light;
${declarations(light, '  ')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    color-scheme: dark;
${declarations(dark, '    ')}
  }
}

[data-theme='dark'] {
  color-scheme: dark;
${declarations(dark, '  ')}
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-fast: 0ms;
    --duration-base: 0ms;
  }
}
`
}
