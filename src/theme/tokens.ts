/**
 * Variables de design de Lootopia (charte graphique, document 10, sections 4 à 6 et 13).
 *
 * Source unique des valeurs côté code : les variables CSS du site (`src/styles/tokens.css`) sont
 * générées depuis ce fichier par `npm run tokens`. Le module n'importe rien et ne dépend ni du DOM
 * ni de React, pour que l'application mobile Expo puisse le reprendre tel quel : couleurs en
 * hexadécimal, tailles en pixels (nombres), durées en millisecondes.
 *
 * Un test (`scripts/design-tokens.test.ts`) vérifie que ces valeurs restent identiques à
 * `brand/tokens.json` et à `brand/variables-design.css`.
 */

export type ThemeName = 'light' | 'dark'

const lightColors = {
  bg: '#F4EEE4',
  surface: '#FBF8F3',
  surfaceSunken: '#EDE6DB',
  text: '#2A1F1A',
  textMuted: '#5E5049',
  textDisabled: '#8F8279',
  border: '#8A7A6E',
  borderSubtle: '#DDD3C6',
  brand: '#AE4328',
  brandHover: '#8F3520',
  brandActive: '#7A2D1B',
  brandSubtle: '#F6E2D9',
  onBrand: '#FFFFFF',
  accent: '#0F5866',
  link: '#0F5866',
  linkHover: '#0B4550',
  focus: '#0F5866',
  success: '#2F6B34',
  successBg: '#E4EEDF',
  error: '#A51D4A',
  errorBg: '#F8E3E8',
  onError: '#FFFFFF',
  warning: '#805300',
  warningBg: '#F6E8C8',
  info: '#2F55A4',
  infoBg: '#E2E9F6',
  disabledBg: '#E6DED3',
  overlay: 'rgba(42, 31, 26, 0.55)',
} as const

export type ColorName = keyof typeof lightColors
export type Palette = Record<ColorName, string>

const darkColors: Palette = {
  bg: '#1A1412',
  surface: '#251D1A',
  surfaceSunken: '#120E0C',
  text: '#F3ECE6',
  textMuted: '#BDAFA5',
  textDisabled: '#7D6F66',
  border: '#8E7F75',
  borderSubtle: '#3A2F2A',
  brand: '#E9845F',
  brandHover: '#F29E7E',
  brandActive: '#F7B59B',
  brandSubtle: '#3A2219',
  onBrand: '#1A1412',
  accent: '#5FC3D3',
  link: '#5FC3D3',
  linkHover: '#8AD5E0',
  focus: '#5FC3D3',
  success: '#7DC982',
  successBg: '#1C2A1D',
  error: '#F28DA8',
  errorBg: '#341A22',
  onError: '#1A1412',
  warning: '#E8B74A',
  warningBg: '#2F2412',
  info: '#93B2F2',
  infoBg: '#1A2236',
  disabledBg: '#2E2521',
  overlay: 'rgba(0, 0, 0, 0.65)',
}

export const colors: Record<ThemeName, Palette> = { light: lightColors, dark: darkColors }

/** Noms de famille des polices (fichiers dans `public/fonts/`). */
export const fontFamily = { title: 'Outfit', body: 'Public Sans' } as const

/** Police de repli quand les fichiers ne sont pas encore chargés. */
export const fontFallback = 'system-ui, sans-serif'

export const fontWeight = { regular: 400, semibold: 600 } as const

/** Tailles de texte en pixels (en `rem` sur le site, base 16 px). Rien sous 14 px. */
export const fontSize = {
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const

export type FontSizeName = keyof typeof fontSize

/** Interlignes génériques : titres et texte courant. */
export const lineHeight = { tight: 1.2, body: 1.5 } as const

/** Interligne associé à chaque taille (tableau « Échelle » de la charte, section 5). */
export const textLineHeight: Record<FontSizeName, number> = {
  sm: 1.45,
  base: 1.5,
  lg: 1.5,
  xl: 1.35,
  '2xl': 1.3,
  '3xl': 1.2,
  '4xl': 1.15,
}

/** Espacements en pixels, base 4 px. */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const

/** Rayons en pixels ; `full` sert aux pastilles. */
export const radius = { sm: 4, md: 8, lg: 16, full: 999 } as const

/** Ombres au format CSS (sur Expo, à traduire en `shadow*` ou `elevation`). */
export const shadows: Record<ThemeName, { 1: string; 2: string }> = {
  light: {
    1: '0 1px 2px rgba(42, 31, 26, 0.08), 0 1px 3px rgba(42, 31, 26, 0.06)',
    2: '0 4px 12px rgba(42, 31, 26, 0.12)',
  },
  dark: {
    1: '0 1px 2px rgba(0, 0, 0, 0.5)',
    2: '0 4px 16px rgba(0, 0, 0, 0.6)',
  },
}

export const borderWidth = { default: 1, strong: 2 } as const

/** Anneau de focus : trait plein en couleur `focus`, décalé de 2 px. */
export const focusRing = { width: 3, offset: 2 } as const

/** Hauteur et largeur minimales d'une cible tactile, en pixels. */
export const controlMinHeight = 44

/** Largeur maximale du contenu, en pixels (64 rem). */
export const contentWidth = 1024

/** Durées en millisecondes, ramenées à 0 quand le mouvement réduit est demandé. */
export const duration = { fast: 120, base: 200 } as const

/** Courbe de transition (points de contrôle d'une courbe de Bézier cubique). */
export const easing = { standard: [0.2, 0, 0, 1] } as const

export const tokens = {
  colors,
  fontFamily,
  fontFallback,
  fontWeight,
  fontSize,
  lineHeight,
  textLineHeight,
  space,
  radius,
  shadows,
  borderWidth,
  focusRing,
  controlMinHeight,
  contentWidth,
  duration,
  easing,
} as const
