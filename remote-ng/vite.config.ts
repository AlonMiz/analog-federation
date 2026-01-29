/// <reference types="vitest" />

import analog from '@analogjs/platform';
import { defineConfig } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { federation } from '@module-federation/vite';
import * as path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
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
      federation({
        name: 'remoteNg',
        filename: 'remoteEntry.js',
        exposes: {
          // Expose a plain JavaScript file to avoid Angular compiler cross-origin issues
          './element': path.resolve(__dirname, 'src/element.js'),
        },
        shared: {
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
