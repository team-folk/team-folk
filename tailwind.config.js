/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#06080f',
          900: '#0a0e1a',
          850: '#0e1322',
          800: '#131a2e',
          700: '#1c2742',
          600: '#2a3a5e',
        },
        neon: {
          green: '#22ff9c',
          cyan: '#33e1ff',
          amber: '#ffb545',
          red: '#ff4d6a',
          pink: '#ff5ca8',
        },
      },
      boxShadow: {
        'neon-green': '0 0 24px rgba(34,255,156,0.25), 0 0 4px rgba(34,255,156,0.4)',
        'neon-cyan': '0 0 24px rgba(51,225,255,0.25), 0 0 4px rgba(51,225,255,0.4)',
        'neon-amber': '0 0 24px rgba(255,181,69,0.25), 0 0 4px rgba(255,181,69,0.4)',
        'neon-red': '0 0 24px rgba(255,77,106,0.3), 0 0 4px rgba(255,77,106,0.45)',
        card: '0 8px 30px rgba(0,0,0,0.45)',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 16px rgba(34,255,156,0.2)' },
          '50%': { boxShadow: '0 0 32px rgba(34,255,156,0.45)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
