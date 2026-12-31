/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#e1e9f2',
          200: '#c3d3e6',
          300: '#95b4d4',
          400: '#618ebf',
          500: '#3e70a6',
          600: '#2e5788',
          700: '#26466f',
          750: '#1d3557',
          800: '#172a45',
          850: '#0f1c30',
          900: '#0a1424',
          950: '#060c16',
        },
        teal: {
          accent: '#0d9488',
          light: '#f0fdfa',
          glow: '#14b8a6',
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'sans-serif',
        ],
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgba(10, 20, 36, 0.05)',
        'subtle': '0 2px 10px rgba(11, 21, 40, 0.04), 0 1px 3px rgba(11, 21, 40, 0.06)',
        'card': '0 10px 30px -10px rgba(10, 20, 36, 0.08), 0 4px 6px -2px rgba(10, 20, 36, 0.03)',
        'elevated': '0 20px 40px -15px rgba(10, 20, 36, 0.12), 0 0 1px 1px rgba(10, 20, 36, 0.05)',
        'glow-teal': '0 0 25px -5px rgba(20, 184, 166, 0.3)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.2s ease-out both',
      },
    },
  },
  plugins: [],
}
