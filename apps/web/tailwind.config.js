/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Bangladesh Flag Inspired Palette
        bd: {
          green: {
            50:  '#e6f4ef',
            100: '#b3dece',
            200: '#80c8ad',
            300: '#4db28c',
            400: '#26a070',
            500: '#006A4E', // Bangladesh Green — Primary
            600: '#005f46',
            700: '#004f3a',
            800: '#003f2e',
            900: '#002f22',
          },
          red: {
            50:  '#fdeaec',
            100: '#f9bdc2',
            200: '#f59098',
            300: '#f1636e',
            400: '#ee4454',
            500: '#F42A41', // Bangladesh Red — Accent
            600: '#dc253b',
            700: '#b81e31',
            800: '#951827',
            900: '#71121d',
          },
        },
        // Dynamic surface colors mapped to CSS variables
        surface: {
          950: 'var(--color-bg)',
          900: 'var(--color-bg)',
          850: 'var(--color-bg)',
          800: 'var(--color-card)',
          700: 'var(--color-surface-hover)',
          600: 'var(--color-surface-active)',
          500: 'var(--color-primary)',
          400: 'var(--color-text)',
        },
        // Light mode
        light: {
          bg:    '#f0f2f5',
          card:  '#ffffff',
          hover: '#f5f6f7',
        },
      },
      fontFamily: {
        bangla: ['Hind Siliguri', 'sans-serif'],
        sans:   ['Inter', 'sans-serif'],
      },
      animation: {
        'fade-in':       'fadeIn 0.3s ease-in-out',
        'slide-up':      'slideUp 0.4s ease-out',
        'slide-down':    'slideDown 0.3s ease-out',
        'scale-in':      'scaleIn 0.2s ease-out',
        'pulse-soft':    'pulseSoft 2s ease-in-out infinite',
        'shimmer':       'shimmer 2s linear infinite',
        'bounce-gentle': 'bounceGentle 0.6s ease-out',
        'skeleton-pulse': 'skeletonPulse 1.5s ease-in-out infinite',
        'skeleton-slide': 'skeletonSlide 1.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%':   { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.6' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        bounceGentle: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%':      { transform: 'scale(1.15)' },
        },
        skeletonPulse: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.7' },
        },
        skeletonSlide: {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(200%)' },
        },
      },
      backgroundImage: {
        'bd-gradient':    'linear-gradient(135deg, #006A4E 0%, #004f3a 50%, #F42A41 100%)',
        'dark-gradient':  'linear-gradient(180deg, #0F1117 0%, #161b25 100%)',
        'card-gradient':  'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
        'shimmer-bg':     'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%)',
      },
      boxShadow: {
        'card':     '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
        'card-lg':  '0 4px 24px rgba(0,0,0,0.5)',
        'glow-green': '0 0 20px rgba(0, 106, 78, 0.4)',
        'glow-red':   '0 0 20px rgba(244, 42, 65, 0.4)',
      },
      borderRadius: {
        'xl':  '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
};
