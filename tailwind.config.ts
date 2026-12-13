import type { Config } from 'tailwindcss'

// Neutral tool-site grays (slightly cool). The `slate/gray/zinc/neutral` aliases
// below all resolve here, so every legacy tool class picks the new palette up.
const neutralGray = {
  50: '#fafafa',
  100: '#f4f4f5',
  200: '#e4e4e7',
  300: '#d4d4d8',
  400: '#a1a1aa',
  500: '#71717a',
  600: '#52525b',
  700: '#3f3f46',
  800: '#27272a',
  900: '#18181b',
  950: '#0e0e10',
}

// Champagne / brushed-bronze accent (taken from the theme-toggle reference).
// 600+ carries white text at AA; 300–400 read at AA on the near-black canvas.
const champagne = {
  50: '#faf7f2',
  100: '#f2ebdf',
  200: '#e5d7c0',
  300: '#d3bd98',
  400: '#c2a479',
  500: '#a68759',
  600: '#7f6440',
  700: '#685133',
  800: '#523f28',
  900: '#3f311f',
  950: '#241c12',
}

const teal = {
  50: '#f2f9f7',
  100: '#e0f2ed',
  200: '#c0e3db',
  300: '#93d1c3',
  400: '#5db8a6',
  500: '#459c8b',
  600: '#367c6f',
  700: '#2a645b',
  800: '#254f49',
  900: '#203f3b',
  950: '#122925',
}

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  darkMode: 'class',
  future: { hoverOnlyWhenSupported: true },
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: ['text-blue-600', 'text-green-600', 'text-yellow-600', 'text-orange-600', 'text-red-600', 'text-red-700', 'text-brand-600'],
  theme: {
    extend: {
      colors: {
        'primary': token('primary'),
        'primary-active': token('primary-active'),
        'primary-disabled': token('primary-disabled'),
        'ink': token('ink'),
        'body': token('body'),
        'body-strong': token('body-strong'),
        'muted-soft': token('muted-soft'),
        'hairline': token('hairline'),
        'hairline-soft': token('hairline-soft'),
        'canvas': token('canvas'),
        'surface-soft': token('surface-soft'),
        'surface-card': token('surface-card'),
        'surface-strong': token('surface-strong'),
        'surface-dark': token('surface-dark'),
        'dark-elevated': token('dark-elevated'),
        'dark-soft': token('dark-soft'),
        'on-primary': token('on-primary'),
        'on-dark': token('on-dark'),
        'on-dark-soft': token('on-dark-soft'),
        'accent-teal': token('accent-teal'),
        'accent-amber': token('accent-amber'),
        'success': token('success'),
        'warning': token('warning'),
        'error': token('error'),
        'muted-ink': token('muted'),
        'coral': { ...champagne, DEFAULT: token('primary') },
        background: token('canvas'),
        card: token('surface-card'),
        border: token('hairline'),
        muted: token('surface-card'),
        brand: champagne,
        slate: neutralGray, gray: neutralGray, zinc: neutralGray, neutral: neutralGray,
        blue: champagne, indigo: champagne, sky: champagne, violet: champagne, purple: champagne, fuchsia: champagne,
        cyan: teal, teal,
      },
      fontFamily: {
        // `font-serif` is the display face: sans for UI/tool pages, serif inside blog
        // articles (see --font-display in app/globals.css).
        serif: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        sm: '0 1px 2px rgba(16,16,20,.06), 0 1px 3px rgba(16,16,20,.06)',
        DEFAULT: 'none', md: 'none', lg: 'none', xl: 'none', '2xl': 'none', inner: 'none',
      },
    },
  },
  plugins: [],
}

export default config
