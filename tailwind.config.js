/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF6835',
          50: '#FFF5F2',
          100: '#FFE8E0',
          200: '#FFD1C2',
          300: '#FFB399',
          400: '#FF8A66',
          500: '#FF6835',
          600: '#FF4500',
          700: '#E63900',
          800: '#CC3300',
          900: '#B32D00',
        },
      },
    },
  },
  plugins: [],
}
