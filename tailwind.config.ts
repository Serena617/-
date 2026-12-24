import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#3B5BDB',
          soft: '#EDF2FF',
        },
        page: '#F6F7F9',
      },
    },
  },
  plugins: [],
};

export default config;
