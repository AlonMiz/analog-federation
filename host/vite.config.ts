/// <reference types="vitest" />

import analog from '@analogjs/platform';
import { defineConfig } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { federation } from '@module-federation/vite';

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  // In dev mode, don't share dependencies to avoid Vite cache conflicts
  const isDev = command === 'serve';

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
        allow: ['..'],
        strict: false,
      },
    },
    optimizeDeps: {
      // Exclude federation virtual modules from optimization
      exclude: ['@module-federation/vite', '@module-federation/runtime'],
      // Include shared dependencies to ensure they're pre-bundled
      include: [
        '@angular/core',
        '@angular/common',
        '@angular/router',
        '@angular/platform-browser',
        'rxjs',
        'zone.js',
        'react',
        'react-dom',
      ],
    },
    plugins: [
      // Federation plugin MUST come first to handle remotes before SPA routing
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
