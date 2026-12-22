import { arranqueEsencial } from './src/menus/Arranque.mjs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [arranqueEsencial({
    blanco: ['#fbedff', '#fff'], claro: ['#f8ebed', '#f8f2e6'], noche: ['#282032', '#151519'],
  })],
  build: {
    target: ['es2022', 'safari16'],
    assetsInlineLimit: 0,
  },
});
