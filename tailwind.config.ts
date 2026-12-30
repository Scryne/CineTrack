import type { Config } from 'tailwindcss'

// Değerler app/globals.css'teki değişkenlerden gelir; kaynak DESIGN.md.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      black: '#000',
      white: '#fff',
      paper: token('paper'),
      sheet: token('sheet'),
      well: token('well'),
      line: token('line'),
      ink: { DEFAULT: token('ink'), soft: token('ink-soft'), mute: token('ink-mute') },
      mark: token('mark'),
      'on-mark': token('on-mark'),
      warn: token('warn'),
    },
    borderRadius: { none: '0', frame: '4px', control: '8px', panel: '12px', full: '9999px' },
    boxShadow: {
      print: '0 1px 2px rgb(0 0 0 / .18), 0 6px 14px -8px rgb(0 0 0 / .35)',
      lift: '0 2px 4px rgb(0 0 0 / .2), 0 18px 28px -16px rgb(0 0 0 / .5)',
      window: '0 24px 64px -16px rgb(0 0 0 / .45)',
      none: 'none',
    },
    extend: {
      borderColor: { DEFAULT: token('line') },
      fontFamily: { sans: ['var(--font-archivo)', 'system-ui', 'sans-serif'] },
      fontSize: {
        edge: ['0.8125rem', { lineHeight: '1.35' }],
        title: ['1.375rem', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
      },
      zIndex: { header: '30', tabbar: '30', toast: '60' },
      maxWidth: { page: '1240px' },
      transitionTimingFunction: { out: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    },
  },
  plugins: [],
}

export default config
