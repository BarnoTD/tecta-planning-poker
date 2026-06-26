/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        'poker': {
          'table': '#1a472a',
          'table-light': '#2d6b45',
          'gold': '#f5b731',
          'amber': '#e8a317',
          'neon': '#00ff88',
          'red': '#ff3366',
          'crt': '#0a1a0f',
          'card-back': '#1e3a5f',
          'card-front': '#f8f4e3',
        },
      },
    },
  },
  plugins: [],
};
