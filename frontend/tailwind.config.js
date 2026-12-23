/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#4CAF4F',
          hover: '#388E3B',
          dark: '#1B5E1F',
          tint: '#E8F5E9',
        },
        silver: '#F5F7FA',
        charcoal: '#263238',
        ink: {
          DEFAULT: '#4D4D4D',
          muted: '#717171',
          light: '#89939E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(171, 190, 209, 0.22)',
        soft: '0 8px 24px rgba(171, 190, 209, 0.28)',
      },
    },
  },
  plugins: [],
}
