/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        surface: {
          DEFAULT: '#ffffff',
          muted: '#eef2f9',
          border: '#dde4f0',
        },
      },
      boxShadow: {
        card: '0 2px 8px -2px rgb(30 41 59 / 0.06), 0 1px 3px -1px rgb(30 41 59 / 0.04)',
        dropdown: '0 12px 24px -4px rgb(30 41 59 / 0.12), 0 4px 8px -2px rgb(30 41 59 / 0.06)',
      },
    },
  },
  plugins: [],
};
