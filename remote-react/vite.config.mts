/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';
import { federation } from '@module-federation/vite';
import * as path from 'path';

export default defineConfig(({ command }) => {
  // In dev mode, don't share dependencies to avoid Vite cache conflicts
  const isDev = command === 'serve';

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
        // WORKAROUND: Disable shared deps in dev mode to avoid 504 Outdated Optimize Dep errors
        // See issues/ISSUE_001_504_OUTDATED_OPTIMIZE_DEP.md
        shared: isDev
          ? {}
          : {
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
