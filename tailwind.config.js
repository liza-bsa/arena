/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#04060d',
          900: '#070b16',
          850: '#0a101f',
          800: '#0e1526',
          700: '#141d33',
          600: '#1b2742',
        },
        line: 'rgba(148,163,184,0.12)',
        ink: {
          DEFAULT: '#e8ecf4',
          soft: '#b7c0d4',
          muted: '#8b96ab',
          faint: '#5d6880',
        },
        up: '#22c55e',
        down: '#ef4444',
        brand: {
          DEFAULT: '#3d7bff',
          soft: '#6b9bff',
          deep: '#2b5fe0',
        },
        warn: '#f5a524',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        xl2: '14px',
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.03) inset, 0 8px 30px rgba(2,6,17,0.5)',
        glow: '0 0 0 1px rgba(61,123,255,0.25), 0 10px 40px rgba(61,123,255,0.15)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-dot': {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
      },
      animation: {
        'fade-up': 'fade-up .5s ease both',
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
