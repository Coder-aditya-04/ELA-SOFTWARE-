/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        tint: 'var(--tint)',
        'tint-2': 'var(--tint-2)',
        line: 'var(--line)',
        'line-2': 'var(--line-2)',
        'field-line': 'var(--field-line)',
        'field-bg': 'var(--field-bg)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        brand: 'var(--brand)',
        'brand-2': 'var(--brand-2)',
        head: 'var(--head)',
        rail: 'var(--rail)',
        'rail-ink': 'var(--rail-ink)',
        'rail-muted': 'var(--rail-muted)',
        'rail-line': 'var(--rail-line)',
        // fixed accents — same in both themes
        accent: '#EF5B34',
        gold: '#F5B301',
        success: '#1E7A54',
        google: '#EA4335',
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        display: ['Archivo', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow)',
      },
      backdropBlur: {
        glass: '18px',
      },
      borderRadius: {
        card: '12px',
        pill: '999px',
      },
      keyframes: {
        riseIn: {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to: { opacity: 1, transform: 'none' },
        },
        floatOrb: {
          '0%, 100%': { transform: 'translate3d(0,0,0)' },
          '50%': { transform: 'translate3d(0,-14px,0)' },
        },
      },
      animation: {
        riseIn: 'riseIn 200ms ease-out',
        floatOrb: '6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
