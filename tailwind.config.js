/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#effcf9',
          100: '#c8f7ee',
          200: '#93eee0',
          300: '#5fdccd',
          400: '#31c2b5',
          500: '#17a69b',
          600: '#0c7671',
          700: '#0f6b67',
          800: '#115554',
          900: '#124746',
          950: '#042a2a',
        },
        sunset: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        sand: {
          50: '#fdfaf5',
          100: '#f8f1e4',
          200: '#f0e2ca',
          300: '#e5cda5',
          400: '#d7b179',
          500: '#c9995a',
        },
        ink: {
          900: '#0d1b1e',
          800: '#13272b',
          700: '#1c383d',
        },
      },
      boxShadow: {
        card: '0 12px 40px -18px rgba(13, 27, 30, 0.28)',
        lift: '0 24px 60px -28px rgba(13, 27, 30, 0.45)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
