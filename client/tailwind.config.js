export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        board: { 950: '#030712', 900: '#07101d', 800: '#0f172a', 700: '#16233a' },
        neon: { cyan: '#22d3ee', blue: '#3b82f6', red: '#f43f5e', green: '#22c55e', purple: '#a855f7', yellow: '#facc15' },
      },
      fontFamily: { display: ['Orbitron', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
