import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F8F5',
          100: '#DCF0E8',
          200: '#B8DEC9',
          300: '#84C5A4',
          400: '#4FA87E',
          500: '#2F8A64',
          600: '#1E6A50', // primary (richer pine green)
          700: '#185640',
          800: '#144535',
          900: '#10392C',
          950: '#091F18',
        },
        saffron: {
          50: '#FFF9F0',
          100: '#FFF0D9',
          200: '#FCDDB0',
          300: '#F7C47A',
          400: '#F2A93B', // accent (warmer sunrise amber)
          500: '#EC8E1E',
          600: '#D97216',
          700: '#B45514',
          800: '#904218',
          900: '#763718',
        },
        coral: {
          50: '#FFF5F3',
          100: '#FFE8E4',
          200: '#FFD5CD',
          300: '#FFB5A6',
          400: '#F28B74',
          500: '#E86F56',
          600: '#D4533A',
          700: '#B2412D',
        },
        dawn: {
          50: '#FFF7ED',
          100: '#FFECD4',
          200: '#FFD9AD',
          300: '#FFC07A',
        },
        ink: {
          950: '#101C19',
          900: '#182724',
          800: '#213430',
          700: '#304542',
        },
        sand: {
          50: '#FCFAF7',
          100: '#F7F4EF',
          200: '#EFEAE2',
        }
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(16, 28, 25, 0.05), 0 12px 28px rgba(16, 28, 25, 0.06)',
        'lift': '0 10px 30px rgba(16, 28, 25, 0.10), 0 2px 8px rgba(16, 28, 25, 0.05)',
        'glow': '0 0 0 1px rgba(242, 169, 59, 0.25), 0 10px 36px rgba(242, 169, 59, 0.18)',
        'glow-brand': '0 0 0 1px rgba(30, 106, 80, 0.18), 0 10px 36px rgba(30, 106, 80, 0.14)',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(180deg, #FFEEDC 0%, #FDF0E2 22%, #E9F3E9 52%, #FCFAF7 100%)',
        'mountain-mist': 'linear-gradient(180deg, rgba(243,248,244,0) 0%, rgba(243,248,244,0.85) 60%, #FCFAF7 100%)',
        'dawn-glow': 'radial-gradient(ellipse at top right, rgba(242,169,59,0.22), transparent 55%), radial-gradient(ellipse at left, rgba(30,106,80,0.10), transparent 50%)',
      },
      keyframes: {
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'drive': {
          '0%': { transform: 'translateX(-10%)' },
          '100%': { transform: 'translateX(110%)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(18px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'float-slow': 'float-slow 6s ease-in-out infinite',
        'fade-up': 'fade-up 0.6s ease-out both',
        'fade-in': 'fade-in 0.5s ease-out both',
        'slide-in-right': 'slide-in-right 0.6s ease-out both',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 8s ease infinite',
      },
    },
  },
  plugins: [],
};

export default config;
