# Bug Report: 504 Outdated Optimize Dep Errors with Shared Dependencies

## Repository
**@module-federation/vite** - https://github.com/module-federation/vite

## Description
When using `@module-federation/vite` with shared dependencies enabled in Vite dev server mode, requests to shared dependencies fail with "504 Outdated Optimize Dep" errors.

## Environment
- **@module-federation/vite**: 1.9.4
- **Vite**: 7.0.0
- **Node.js**: 22.x
- **OS**: macOS

## Steps to Reproduce

1. Create an Nx monorepo with multiple apps using `@module-federation/vite`
2. Configure shared dependencies in the federation config:

```typescript
// vite.config.ts
import { federation } from '@module-federation/vite';

export default defineConfig({
  plugins: [
    federation({
      name: 'remoteApp',
      filename: 'remoteEntry.js',
      exposes: {
        './Component': './src/component.ts',
      },
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
      },
    }),
  ],
});
```

3. Start the dev server: `npx vite`
4. Load the app in browser
5. Observe 504 errors in the network tab for shared dependencies

## Expected Behavior
Shared dependencies should load correctly without errors.

## Actual Behavior
Requests to shared dependencies fail with:
```
504 (Outdated Optimize Dep)
```

The browser console shows errors like:
```
Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html".
```

## Root Cause Analysis

The issue appears to be a race condition between Vite's dependency optimization and Module Federation's virtual modules:

1. Vite pre-bundles dependencies into `.vite` cache during startup
2. Module Federation creates virtual modules that reference shared dependencies
3. When virtual modules are loaded, they trigger Vite to detect dependency changes
4. Vite invalidates the old optimized deps before new ones are ready
5. Requests during this window return 504 errors

## Workaround

Disable shared dependencies in dev mode:

```typescript
export default defineConfig(({ command }) => {
  const isDev = command === 'serve';

  return {
    plugins: [
      federation({
        name: 'remoteApp',
        shared: isDev ? {} : {
          react: { singleton: true },
          'react-dom': { singleton: true },
        },
      }),
    ],
  };
});
```

## Impact of Workaround
- Each app loads its own copy of dependencies in dev mode (no sharing)
- Increased memory usage during development
- Production builds still share dependencies correctly

## Suggested Fix

The federation plugin should:
1. Register shared dependencies with Vite's `optimizeDeps.include` before optimization starts
2. Use Vite's `server.warmup` API to pre-load shared modules
3. Coordinate with Vite's optimization lifecycle to avoid race conditions

## Related Issues
- (Link to any related issues if found)

## Reproduction Repository
https://github.com/[your-repo]/analog-federation

See `issues/WORKAROUNDS_SUMMARY.md` for full context.