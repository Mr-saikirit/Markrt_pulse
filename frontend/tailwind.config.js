/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#121212', // Pure dark background
        surface: '#1e1e1e', // Slightly lighter for cards
        'surface-hover': '#2a2a2a',
        border: '#333333',
        'text-primary': '#ffffff',
        'text-secondary': '#a0a0a0',
        primary: '#00d09c', // Groww green
        'primary-dim': '#00d09c20',
        buy: '#00d09c',
        'buy-dim': '#00d09c20',
        sell: '#eb5b3c', // Red tone for sell
        'sell-dim': '#eb5b3c20',
        hold: '#f5a623',
        'hold-dim': '#f5a62320',
        accent: '#00d09c', // Primary color for buttons
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slideDown 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        slideDown: { '0%': { transform: 'translateY(-20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
      },
      boxShadow: {
        'glow-primary': '0 0 20px rgba(0, 208, 156, 0.15)',
        'glow-sell': '0 0 20px rgba(235, 91, 60, 0.15)',
      }
    },
  },
  plugins: [],
}
