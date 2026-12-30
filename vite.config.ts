import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' deixa o app funcionar em qualquer endereço (Vercel, prévia, subpasta).
export default defineConfig({
  base: './',
  plugins: [react()],
  // Prévia da Vercel (branch que não é o main) ou `VERSAO_DE_TESTE=1 npm run build`: abre no dia de teste e avisa na tela.
  define: { __VERSAO_DE_TESTE__: JSON.stringify(process.env.VERCEL_ENV === 'preview' || process.env.VERSAO_DE_TESTE === '1') },
  build: { chunkSizeWarningLimit: 900 },
});
