/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: 'var(--night)',
        studio: 'var(--studio)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        'ink-muted': 'var(--ink-muted)',
        sunrise: 'var(--sunrise)',
        'ink-on-bright': 'var(--ink-on-bright)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        hero: ['44px', { lineHeight: '48px', fontWeight: '800' }],
        title: ['28px', { lineHeight: '34px', fontWeight: '800' }],
        heading: ['20px', { lineHeight: '26px', fontWeight: '700' }],
        body: ['16px', { lineHeight: '24px' }],
        button: ['16px', { lineHeight: '20px', fontWeight: '700' }],
        label: ['13px', { lineHeight: '18px', fontWeight: '600' }],
      },
      borderRadius: { input: '8px', card: '16px', pill: '999px' },
    },
  },
  plugins: [],
}
