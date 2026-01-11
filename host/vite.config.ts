/// <reference types="vitest" />

import analog from '@analogjs/platform';
import { defineConfig } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { federation } from '@module-federation/vite';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  return {
    root: __dirname,
    cacheDir: `../node_modules/.vite/host`,
    build: {
      outDir: '../dist/host/client',
      reportCompressedSize: true,
      target: 'esnext',
      minify: false,
      cssCodeSplit: false,
    },
    server: {
      port: 4200,
      host: 'localhost',
      origin: 'http://localhost:4200',
      cors: true,
      fs: {
        allow: ['.'],
      },
    },
    plugins: [
      analog({
        ssr: false,
        static: false,
        prerender: {
          routes: [],
        },
      }),
      nxViteTsPaths(),
      federation({
        name: 'host',
        remotes: {
          remoteNg: {
            type: 'module',
            name: 'remoteNg',
            entry: 'http://localhost:4201/remoteEntry.js',
            entryGlobalName: 'remoteNg',
          },
          remoteReact: {
            type: 'module',
            name: 'remoteReact',
            entry: 'http://localhost:4202/remoteEntry.js',
            entryGlobalName: 'remoteReact',
          },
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
