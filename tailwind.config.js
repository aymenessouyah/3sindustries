/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        steel: {
          50: '#f6f8fa',
          100: '#eceff3',
          200: '#d4dbe4',
          300: '#b0bccb',
          400: '#8698ad',
          500: '#667c94',
          600: '#52637b',
          700: '#435063',
          800: '#3a4454',
          900: '#333c48',
        },
      },
    },
  },
  plugins: [],
};
