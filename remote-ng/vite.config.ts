/// <reference types="vitest" />

import analog from '@analogjs/platform';
import { defineConfig, Plugin } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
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
      // Custom middleware to serve remoteEntry.js
      serveRemoteEntry(),
      // Federation plugin
      federation({
        name: 'remoteNg',
        filename: 'remoteEntry.js',
        exposes: {
          './element': path.resolve(__dirname, 'element.mjs'),
        },
        // In dev mode, disable sharing to avoid Vite cache conflicts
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
        vite: {
          // Include element.ts in Angular compilation
          include: ['src/element.ts'],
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
