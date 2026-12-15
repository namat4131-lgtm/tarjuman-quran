import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const KEEP_AISTUDIO_ASSETS = new Set(['1794141781611_777c68a5.jpg']);

function pruneUnusedDistAistudioAssets(): Plugin {
  return {
    name: 'prune-unused-dist-aistudio-assets',
    closeBundle() {
      const distAistudioDir = path.resolve(import.meta.dirname, 'dist', 'assets', 'aistudio');
      if (!fs.existsSync(distAistudioDir)) return;
      for (const entry of fs.readdirSync(distAistudioDir)) {
        if (!KEEP_AISTUDIO_ASSETS.has(entry)) {
          try {
            fs.rmSync(path.join(distAistudioDir, entry), { recursive: true, force: true });
          } catch {
            // ignore cleanup errors
          }
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), pruneUnusedDistAistudioAssets()],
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
      sourcemap: false,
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
