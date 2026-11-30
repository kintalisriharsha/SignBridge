import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        brand: {
          bg: '#F7F9FB',
          surface: '#FFFFFF',
          teal: '#0F766E',
          'teal-hover': '#0D635C',
          'teal-soft': '#E6F4F2',
          navy: '#1E293B',
          'navy-deep': '#162032',
        },
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};

export default config;
