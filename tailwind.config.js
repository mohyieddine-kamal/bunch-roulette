/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './*.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      colors: {
        bunch: {
          orange: '#F97316',
          yellow: '#FACC15',
          dark: '#111827',
          light: '#F3F4F6',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        script: ['Pacifico', 'cursive'],
      },
    },
  },
  plugins: [],
};
