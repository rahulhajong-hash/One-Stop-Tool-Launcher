import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets and CNAME into dist/ so root-relative assets and
      // GitHub Pages custom domain config resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const cnameSrc = path.resolve(__dirname, 'CNAME');
          const cnameDest = path.resolve(distDir, 'CNAME');
          if (fs.existsSync(distDir) && fs.existsSync(cnameSrc)) {
            fs.copyFileSync(cnameSrc, cnameDest);
          }
          // Also publish a ready-to-serve static copy in docs/ (with .nojekyll)
          // so GitHub Pages branch deployment ("main /docs") works even if
          // GitHub Actions workflows are not enabled.
          const docsDir = path.resolve(__dirname, 'docs');
          if (fs.existsSync(distDir)) {
            fs.rmSync(docsDir, {recursive: true, force: true});
            fs.cpSync(distDir, docsDir, {
              recursive: true,
              force: true,
              filter: (src) => !src.includes(`${path.sep}aistudio`),
            });
            fs.writeFileSync(path.join(docsDir, '.nojekyll'), '');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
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
