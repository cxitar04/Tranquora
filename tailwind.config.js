/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: 'rgb(15 30 77 / <alpha-value>)',
        studio: 'var(--studio)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        'ink-muted': 'var(--ink-muted)',
        sunrise: 'var(--sunrise)',
        'ink-on-bright': 'var(--ink-on-bright)',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        hero: ['clamp(40px, 6vw, 60px)', { lineHeight: '1.02', fontWeight: '500', letterSpacing: '-0.01em' }],
        title: ['34px', { lineHeight: '38px', fontWeight: '500' }],
        heading: ['24px', { lineHeight: '30px', fontWeight: '600' }],
        body: ['16px', { lineHeight: '24px' }],
        button: ['15px', { lineHeight: '20px', fontWeight: '600', letterSpacing: '0.03em' }],
        label: ['13px', { lineHeight: '18px', fontWeight: '600', letterSpacing: '0.02em' }],
      },
      borderRadius: { input: '8px', card: '16px', pill: '999px' },
    },
  },
  plugins: [],
}
