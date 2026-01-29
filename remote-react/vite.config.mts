/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';
import { federation } from '@module-federation/vite';
import * as path from 'path';

export default defineConfig(({ command }) => {
  return {
    root: __dirname,
    cacheDir: '../node_modules/.vite/remote-react',
    server: {
      port: 4202,
      host: 'localhost',
      origin: 'http://localhost:4202',
      cors: true,
      fs: {
        allow: ['..'],
        strict: false,
      },
    },
    preview: {
      port: 4202,
      host: 'localhost',
    },
    optimizeDeps: {
      exclude: ['@module-federation/vite', '@module-federation/runtime'],
      include: ['react', 'react-dom'],
    },
    plugins: [
      // Federation plugin
      federation({
        name: 'remoteReact',
        filename: 'remoteEntry.js',
        exposes: {
          './mount': path.resolve(__dirname, 'src/mount.ts'),
        },
        shared: {
          react: {
            singleton: true,
            requiredVersion: '^19.0.0',
          },
          'react-dom': {
            singleton: true,
            requiredVersion: '^19.0.0',
          },
        },
      }),
      react(),
      nxViteTsPaths(),
      nxCopyAssetsPlugin(['*.md']),
    ],
    build: {
      outDir: '../dist/remote-react',
      emptyOutDir: true,
      reportCompressedSize: true,
      target: 'esnext',
      minify: false,
      cssCodeSplit: false,
      commonjsOptions: {
        transformMixedEsModules: true,
      },
    },
  };
});
