/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#dce7f3',
          200: '#bed3ea',
          300: '#91b5dc',
          400: '#5d8ec9',
          500: '#396eb6',
          600: '#285598',
          700: '#21457b',
          800: '#1e3a66',
          900: '#0f2942',
          950: '#091b2e',
        },
        brandOrange: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
