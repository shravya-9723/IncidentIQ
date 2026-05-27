export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      animation: {
        'fade-in': 'fadeIn 420ms ease-out',
        'subtle-pulse': 'subtlePulse 1.8s ease-in-out infinite'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        subtlePulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(220, 38, 38, 0.25)' },
          '50%': { boxShadow: '0 0 0 5px rgba(220, 38, 38, 0)' }
        }
      }
    }
  },
  plugins: []
};
