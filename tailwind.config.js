/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          light: '#173D32',
          dark: '#A6C7B2',
        },
        gold: '#C4A46B',
      },
    },
  },
  plugins: [],
}
