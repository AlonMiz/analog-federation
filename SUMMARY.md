# Fix Plan: 504 Outdated Optimize Dep Errors

## Status: Stalled 🔴

## Goals
- [x] **Analyze the Issue**: Understand why `optimizeDeps.force = true` causes 504 errors.
- [x] **Setup Dev Environment**: Clone the repo and link it locally for testing.
- [x] **Implement Hash-based Invalidation**: Only force re-optimization when config changes.
- [x] **Debug Hash Instability**: Fix the issue where the hash changes on every restart due to unsorted keys.
- [x] **Fix Hash Collision**: Ensure each project uses a unique hash file to avoid overwriting each other.
- [ ] **Verify Fix**: Confirm that the hash is stable and 504 errors are gone on restart.
- [ ] **Fix "Factory is not a function" on Restart**:
    - **Issue**: When restarting the server (without clearing cache), the app crashes with `TypeError: factory is not a function`.
    - **Root Cause**: When Vite uses the cache (`force=false`), it skips the `customResolver` hook for cached dependencies. The `@module-federation/vite` plugin relies on this hook to populate `usedShares` and generate the `localSharedImportMap`. If `usedShares` is empty, `loadShare` fails to find the module.
    - **Attempted Fix**: Modified `pluginProxySharedModule_preBuild.ts` to eagerly populate `usedShares` and generate virtual modules during the `config` hook.
    - **Current Blocker**: `NX Cannot read properties of undefined (reading 'writeSync')`. This happens because `loadShareCacheMap` or `VirtualModule` is not initialized correctly when called from the `config` hook.

## Summary for Next Agent

We are trying to fix a race condition in `@module-federation/vite` where `optimizeDeps.force = true` causes 504 errors on server start.

**Current State:**
1.  We implemented a hash-based invalidation strategy in `normalizeOptimizeDeps.ts` to avoid `force=true` unless the config changes.
2.  This exposed a *new* bug: when `force=false` (using cache), the federation plugin fails to initialize shared modules (`factory is not a function`), because it relies on Vite's resolution hooks (which are skipped for cached modules) to populate its internal state (`usedShares`).
3.  We tried to fix this by eagerly populating `usedShares` in `pluginProxySharedModule_preBuild.ts` inside the `config` hook.
4.  This caused a build error: `Cannot read properties of undefined (reading 'writeSync')`. This suggests that the `VirtualModule` instances or the cache maps (`loadShareCacheMap`) are not ready or accessible in the `config` hook context.

**Key Files Modified:**
1.  `module-federation-vite-fork/src/utils/normalizeOptimizeDeps.ts`: Implements the hash-based invalidation logic and manual cache clearing.
2.  `module-federation-vite-fork/src/plugins/pluginProxySharedModule_preBuild.ts`: Modified to eagerly populate `usedShares` (currently broken).
3.  `module-federation-vite-fork/src/index.ts`: Updated to use the new `normalizeOptimizeDeps` plugin.

**Next Steps:**
1.  **Fix `writeSync` Error**: Investigate why `writeLoadShareModule` fails in the `config` hook. It likely depends on `VirtualModule` which might need initialization or context that isn't available yet.
2.  **Alternative Hook**: If `config` is too early, try `buildStart` or `configResolved`. However, we need to ensure `usedShares` is populated *before* the app requests the virtual modules.
3.  **Verify Restart**: Once the build passes, verify that restarting the server (without clearing cache) works without the "factory is not a function" error.
