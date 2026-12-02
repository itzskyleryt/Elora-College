tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        // Glass / aurora palette (kept under the "space" name so existing classes keep working)
        space: {
          950: '#0a0b1f',
          900: '#12143a',
          800: '#1b1d4d',
          700: '#2a2c66',
          600: '#3d3f8f',
          500: '#8b5cf6', // violet accent
          400: '#7dd3fc', // sky accent
        },
      },
    },
  },
};
