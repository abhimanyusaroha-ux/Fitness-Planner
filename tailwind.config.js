/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#09090B',
          card: '#18181B',
          elevated: '#27272A',
          input: '#1E1E22',
        },
        border: {
          DEFAULT: '#3F3F46',
          subtle: '#27272A',
        },
        text: {
          primary: '#FAFAFA',
          secondary: '#A1A1AA',
          muted: '#71717A',
        },
        accent: {
          primary: '#A78BFA',
          'primary-dim': 'rgba(167, 139, 250, 0.15)',
          green: '#34D399',
          'green-dim': 'rgba(52, 211, 153, 0.15)',
          yellow: '#FBBF24',
          red: '#F87171',
          blue: '#60A5FA',
          orange: '#FB923C',
        },
        energy: {
          zombie: '#71717A',
          low: '#60A5FA',
          medium: '#A78BFA',
          high: '#34D399',
          wired: '#FBBF24',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #A78BFA 0%, #60A5FA 100%)',
        'gradient-fire': 'linear-gradient(135deg, #FB923C 0%, #F87171 100%)',
      },
      animation: {
        'breathing-glow': 'breathing-glow 3s ease-in-out infinite',
        'wiggle': 'wiggle 0.5s ease-in-out',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
      keyframes: {
        'breathing-glow': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(167, 139, 250, 0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(167, 139, 250, 0)' },
        },
        'wiggle': {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-8deg)' },
          '75%': { transform: 'rotate(8deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
}
