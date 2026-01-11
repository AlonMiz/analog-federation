/// <reference types="vitest" />

import analog from '@analogjs/platform';
import { defineConfig, Plugin } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { federation } from '@module-federation/vite';
import * as path from 'path';

// WORKAROUND: Custom plugin to serve remoteEntry.js correctly
// AnalogJS's SPA fallback intercepts /remoteEntry.js and returns index.html
// This middleware rewrites the URL to the virtual module path before that happens
// See issues/ISSUE_002_REMOTE_ENTRY_SPA_FALLBACK.md
function serveRemoteEntry(): Plugin {
  return {
    name: 'serve-remote-entry',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.stack.unshift({
        route: '',
        handle: (req: any, res: any, next: any) => {
          if (
            req.url === '/remoteEntry.js' ||
            req.url?.startsWith('/remoteEntry.js?')
          ) {
            req.url = '/@id/virtual:mf-REMOTE_ENTRY_ID';
          }
          next();
        },
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  // In dev mode, don't share dependencies to avoid Vite cache conflicts
  const isDev = command === 'serve';

  return {
    root: __dirname,
    cacheDir: `../node_modules/.vite/remote-ng`,
    build: {
      outDir: '../dist/remote-ng/client',
      reportCompressedSize: true,
      target: 'esnext',
      minify: false,
      cssCodeSplit: false,
    },
    server: {
      port: 4201,
      host: 'localhost',
      origin: 'http://localhost:4201',
      cors: true,
      fs: {
        allow: ['..'],
        strict: false,
      },
    },
    optimizeDeps: {
      exclude: ['@module-federation/vite', '@module-federation/runtime'],
      include: [
        '@angular/core',
        '@angular/common',
        '@angular/router',
        '@angular/platform-browser',
        '@angular/elements',
        'rxjs',
        'zone.js',
      ],
    },
    plugins: [
      // WORKAROUND: Serve remoteEntry.js correctly (AnalogJS SPA fallback issue)
      serveRemoteEntry(),
      // Federation plugin
      federation({
        name: 'remoteNg',
        filename: 'remoteEntry.js',
        exposes: {
          // Expose a plain JavaScript file to avoid Angular compiler cross-origin issues
          './element': path.resolve(__dirname, 'src/element.js'),
        },
        // WORKAROUND: Disable shared deps in dev mode to avoid 504 Outdated Optimize Dep errors
        // See issues/ISSUE_001_504_OUTDATED_OPTIMIZE_DEP.md
        shared: isDev
          ? {}
          : {
              '@angular/core': {
                singleton: true,
                requiredVersion: '^21.0.0',
              },
              '@angular/common': {
                singleton: true,
                requiredVersion: '^21.0.0',
              },
              '@angular/router': {
                singleton: true,
                requiredVersion: '^21.0.0',
              },
              '@angular/platform-browser': {
                singleton: true,
                requiredVersion: '^21.0.0',
              },
              rxjs: {
                singleton: true,
                requiredVersion: '^7.8.0',
              },
              'zone.js': {
                singleton: true,
                requiredVersion: '^0.15.0',
              },
            },
      }),
      analog({
        ssr: false,
        static: false,
        prerender: {
          routes: [],
        },
      }),
      nxViteTsPaths(),
    ],
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
      reporters: ['default'],
    },
  };
});
