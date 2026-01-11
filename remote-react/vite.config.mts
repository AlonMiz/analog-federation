/// <reference types='vitest' />
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';
import { federation } from '@module-federation/vite';
import * as path from 'path';

// Custom plugin to ensure remoteEntry.js is served correctly
// This plugin intercepts requests for remoteEntry.js and rewrites them
// to the virtual module path before Vite's SPA fallback can catch them
function serveRemoteEntry(): Plugin {
  return {
    name: 'serve-remote-entry',
    enforce: 'pre',
    configureServer(server) {
      // Insert middleware at the beginning of the stack
      server.middlewares.stack.unshift({
        route: '',
        handle: (req: any, res: any, next: any) => {
          // Check if this is a request for remoteEntry.js
          if (
            req.url === '/remoteEntry.js' ||
            req.url?.startsWith('/remoteEntry.js?')
          ) {
            // Rewrite to the virtual module path that federation plugin creates
            req.url = '/@id/virtual:mf-REMOTE_ENTRY_ID';
          }
          next();
        },
      });
    },
  };
}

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
      // Custom middleware to serve remoteEntry.js
      serveRemoteEntry(),
      // Federation plugin
      federation({
        name: 'remoteReact',
        filename: 'remoteEntry.js',
        exposes: {
          './mount': path.resolve(__dirname, 'src/mount.ts'),
        },
        // In dev mode, disable sharing to avoid Vite cache conflicts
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
