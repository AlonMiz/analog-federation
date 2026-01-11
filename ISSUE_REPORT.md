# Bug Report: Vite Module Federation "504 Outdated Optimize Dep" Error

**This is a bug report to be filed against `@module-federation/vite`**

## Summary

When using `@module-federation/vite` with multiple Vite applications (host + remotes), the host application fails to load shared dependencies from remotes with a `504 (Outdated Optimize Dep)` error.

**Status**: This appears to be a bug in how `@module-federation/vite` interacts with Vite's dependency optimization system. We have not yet confirmed if this is a known issue.

## Environment

- **@module-federation/vite**: latest
- **Vite**: 6.x
- **Framework**: Angular (AnalogJS) + React
- **Nx**: 21.x
- **Node**: 22.x

## Error Message

```
GET http://localhost:4201/@fs/Users/.../node_modules/.vite/deps/__mf__virtual_remoteNg__prebuild___mf_0_angular_mf_1_platform_mf_2_browser__prebuild____js.js?v=404ea629 net::ERR_ABORTED 504 (Outdated Optimize Dep)

Uncaught TypeError: Failed to fetch dynamically imported module: http://localhost:4201/@fs/Users/.../node_modules/.vite/deps/__mf__virtual_remoteNg__prebuild___mf_0_angular_mf_1_platform_mf_2_browser__prebuild____js.js?v=404ea629
```

## Root Cause Analysis

### 1. Vite's Dependency Pre-bundling

Vite pre-bundles dependencies in `node_modules/.vite/deps/` for faster dev server startup. Each pre-bundled dependency gets a version hash (e.g., `?v=404ea629`) based on:
- Package version
- Lock file content
- Vite config

### 2. Module Federation Virtual Modules

`@module-federation/vite` creates virtual modules for shared dependencies:
- `__mf__virtual/remoteNg__prebuild___mf_0_angular_mf_1_core__prebuild__.js`
- `__mf__virtual/remoteNg__prebuild__react__prebuild__.js`
- etc.

These virtual modules are designed to enable sharing dependencies between host and remotes.

### 3. The Cache Mismatch Problem

When the host app tries to load a shared dependency from a remote:

1. The host requests the remote's `remoteEntry.js`
2. The remote's entry references virtual modules with version hashes
3. The host tries to load these modules from the remote's dev server
4. The remote's Vite server detects the version hash is "outdated" (different from its current cache)
5. Vite returns 504 instead of the module

### 4. Why This Happens

Each Vite dev server maintains its own dependency cache:
- Host: `node_modules/.vite/host/deps/`
- Remote-ng: `node_modules/.vite/remote-ng/deps/`
- Remote-react: `node_modules/.vite/remote-react/deps/`

The version hashes are generated independently, so they don't match across applications.

## Reproduction Steps

1. Create an Nx workspace with multiple Vite apps
2. Configure `@module-federation/vite` with shared dependencies
3. Start all apps (`nx run-many --target=serve`)
4. Navigate to the host app and try to load a remote module
5. Observe 504 errors in the browser console

## Attempted Workarounds

### 1. Exclude Federation Modules from optimizeDeps

```typescript
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ['@module-federation/vite'],
  },
});
```

**Result**: Does not fix the issue because the virtual modules are still created.

### 2. Force Dependency Pre-bundling

```typescript
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    force: true,
  },
});
```

**Result**: Does not fix the issue; just regenerates the cache on every restart.

### 3. Disable Dependency Optimization

```typescript
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    disabled: true,
  },
});
```

**Result**: Causes other issues with ESM module loading.

## Proposed Solutions

### Solution 1: Shared Cache Directory

Configure all apps to use the same Vite cache directory:

```typescript
// All vite.config.ts files
export default defineConfig({
  cacheDir: '../node_modules/.vite/shared',
});
```

**Concern**: May cause conflicts between different apps.

### Solution 2: Build Mode for Remotes

Run remotes in build/preview mode instead of dev mode:

```bash
nx build remote-ng && nx preview remote-ng
nx build remote-react && nx preview remote-react
nx serve host
```

**Concern**: Slower development experience, no HMR for remotes.

### Solution 3: Plugin-Level Fix

The `@module-federation/vite` plugin should:
1. Intercept requests for shared modules
2. Serve them without version hashes in dev mode
3. Or coordinate cache versions across apps

## Related Issues

- [Vite #8427 - Dependency optimization issues with Module Federation](https://github.com/vitejs/vite/issues/8427)
- [Module Federation Vite - Dev server issues](https://github.com/module-federation/vite/issues)

## Workaround for Now

The most reliable workaround is to use production builds for remotes during development:

```bash
# Terminal 1: Build and preview remotes
nx build remote-ng && nx build remote-react
nx preview remote-ng --port 4201 &
nx preview remote-react --port 4202 &

# Terminal 2: Run host in dev mode
nx serve host
```

This ensures the remotes serve stable, pre-built bundles without Vite's dev-time dependency optimization.

## Recommendation

This issue should be reported to:
1. **@module-federation/vite** repository - as the primary issue
2. **Vite** repository - for awareness about Module Federation compatibility

The ideal fix would be in `@module-federation/vite` to handle dev-time shared dependency resolution without relying on Vite's optimized deps cache.