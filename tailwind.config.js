/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'ov-base':   '#0a0a0f',
        'ov-elev-1': '#111118',
        'ov-elev-2': '#16161f',
        'ov-card':   '#1a1a24',
        'ov-purple': '#a78bfa',
        'ov-blue':   '#60a5fa',
        'ov-cyan':   '#22d3ee',
        'ov-green':  '#34d399',
        'ov-yellow': '#fbbf24',
        'ov-red':    '#f87171',
      },
      fontFamily: {
        sans:  ['Geist', 'ui-sans-serif', 'sans-serif'],
        serif: ['Instrument Serif', 'ui-serif', 'serif'],
        mono:  ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}