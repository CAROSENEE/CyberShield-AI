/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#05080C', 900: '#070B10', 800: '#0B121A', 700: '#111B26', 600: '#1A2735' },
        neon: { DEFAULT: '#59FFB4', dim: '#2FCB8A' },
        cyan2: '#5CE1E6',
        warn: '#FFB84D',
        danger: '#FF5C7A',
        muted: '#8A98A8',
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
