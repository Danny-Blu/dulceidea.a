import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/dulceidea.a/',
  plugins: [react()],
  server: {
    host: 'localhost',
  },
});
