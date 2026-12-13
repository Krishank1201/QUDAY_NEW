/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './constants.tsx',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './services/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Space Grotesk', 'sans-serif'],
      },
      colors: {
        quantum: {
          50: 'var(--q-50)',
          100: 'var(--q-100)',
          200: 'var(--q-200)',
          300: 'var(--q-300)',
          400: 'var(--q-400)',
          500: 'var(--q-500)',
          600: 'var(--q-600)',
          700: 'var(--q-700)',
          800: 'var(--q-800)',
          900: 'var(--q-900)',
        },
        surface: {
          base: 'var(--surface-base)',
          panel: 'var(--surface-panel)',
          border: 'var(--surface-border)',
        },
        content: {
          main: 'var(--content-main)',
          dim: 'var(--content-dim)',
          sub: 'var(--content-sub)',
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        marquee: 'marquee 50s linear infinite',
        'spin-slow': 'spin 15s linear infinite',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-15px)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [
    function ({ addVariant }) {
      addVariant('theme-ir', '.theme-ir &');
      addVariant('theme-uv', '.theme-uv &');
    },
  ],
};
