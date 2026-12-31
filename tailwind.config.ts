import type { Config } from 'tailwindcss'

// Değerler app/globals.css'teki değişkenlerden gelir.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  // Dokunmatikte yapışan hover olmasın.
  future: { hoverOnlyWhenSupported: true },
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
      next: token('next'),
      warn: token('warn'),
    },
    borderRadius: { none: '0', frame: '6px', control: '12px', panel: '22px', full: '9999px' },
    boxShadow: {
      print: '0 1px 2px rgb(8 20 60 / .16), 0 8px 18px -10px rgb(8 20 60 / .45)',
      lift: '0 2px 4px rgb(8 20 60 / .2), 0 20px 30px -16px rgb(8 20 60 / .6)',
      window: 'var(--panel-shadow)',
      none: 'none',
    },
    extend: {
      borderColor: { DEFAULT: token('line') },
      fontFamily: { sans: ['var(--font-urbanist)', 'system-ui', 'sans-serif'] },
      fontSize: {
        edge: ['0.875rem', { lineHeight: '1.4' }],
        title: ['1.4375rem', { lineHeight: '1.2' }],
      },
      zIndex: { header: '30', tabbar: '30', toast: '60' },
      maxWidth: { page: '1240px' },
      transitionTimingFunction: { out: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    },
  },
  plugins: [],
}

export default config
