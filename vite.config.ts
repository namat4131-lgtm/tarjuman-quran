import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'lucide-icons';
            }
            if (id.includes('node_modules/pdfjs-dist')) {
              return 'pdfjs-vendor';
            }
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'motion-vendor';
            }
            if (id.includes('/src/data/sahabaEncyclopedia')) {
              return 'sahaba-data';
            }
            if (
              id.includes('/src/data/kids1000Questions') ||
              id.includes('/src/data/kids200Questions') ||
              id.includes('/src/data/kids250') ||
              id.includes('/src/data/importedQuestionBank404')
            ) {
              return 'kids-questions-data';
            }
            if (
              id.includes('/src/data/new200Questions') ||
              id.includes('/src/data/new250Quiz') ||
              id.includes('/src/data/smart200QuizQuestions')
            ) {
              return 'quiz-questions-data';
            }
            if (
              id.includes('/src/data/hadithNarratorsAndBooks') ||
              id.includes('/src/data/hadithEncyclopediaData') ||
              id.includes('/src/data/hadithSupplementNarrators') ||
              id.includes('/src/data/hadithFemaleNarrators')
            ) {
              return 'hadith-data';
            }
            if (id.includes('/src/data/islamicLibraryData')) {
              return 'library-data';
            }
          }
        }
      }
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
