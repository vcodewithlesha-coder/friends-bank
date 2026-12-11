/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#eef7f2',
          100: '#d5ece0',
          200: '#aed9c3',
          300: '#7ac09f',
          400: '#49a17a',
          500: '#27845e',
          600: '#19694a',
          700: '#15543c',
          800: '#124331',
          900: '#0F3124',
          950: '#081d15',
        },
        sage: {
          300: '#a8d08d',
          400: '#89bc6e',
          500: '#76A962',
          600: '#598a47',
        },
        cream: {
          50: '#FAF9F6',
          100: '#F5F3EE',
          200: '#EAE6DD',
          300: '#DDD6C9',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'card-soft': '0 20px 50px -15px rgba(15, 49, 36, 0.22)',
        'glass': '0 8px 32px rgba(15, 49, 36, 0.08)',
      },
    },
  },
  plugins: [],
};
