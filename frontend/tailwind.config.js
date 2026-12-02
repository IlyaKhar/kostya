/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        clinic: {
          50: '#f0fdf8',
          100: '#dcfceb',
          600: '#0f9f6e',
          700: '#0b7d56',
        },
      },
    },
  },
  plugins: [],
};
