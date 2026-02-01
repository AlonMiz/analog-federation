# Fix Plan: 504 Outdated Optimize Dep Errors

## Status: FIXED ✅

**Solution**: Create virtual module files in the `config` hook with `enforce: 'pre'` and add their loadShare import paths to `optimizeDeps.include`.

## The Problem

504 "Outdated Optimize Dep" errors occur when Vite re-optimizes dependencies after the initial crawl. The version hash changes, and pending browser requests with the old hash fail with 504.

## Root Cause

### Vite Plugin Lifecycle

```
1. config hook        → optimizeDeps.include is set here
2. configResolved     → virtual module files were created here (TOO LATE)
3. optimization crawl → only modules in include are pre-bundled
4. server starts      → browser requests modules
5. browser imports    → virtual modules discovered as "new dependencies"
6. re-optimization    → version hash changes → 504 errors
```

### Key Insight from Code

From [`virtualShared_preBuild.ts`](module-federation-vite-fork/src/virtualModules/virtualShared_preBuild.ts:1-10):
> "Even the resolveId hook cannot interfere with vite pre-build, and adding query parameter virtual modules will also fail."

This confirms: **Vite's optimization phase doesn't respect plugin hooks for resolution**.

### Why Physical Files

The plugin writes actual files to `node_modules/__mf__virtual/` instead of using Vite's standard virtual module pattern (`virtual:` prefix) because:
1. Vite's pre-build doesn't respect `resolveId` hooks
2. Virtual modules with query parameters fail during optimization
3. Physical files can be included in `optimizeDeps.include`

## The Solution

### Create files in `config` hook with `enforce: 'pre'` ✅ IMPLEMENTED

The fix involves two key changes:

1. **Create virtual module files EARLY** - In the `config` hook (before optimization starts) instead of `configResolved` (after optimization)

2. **Add loadShare import paths to `optimizeDeps.include`** - After creating the files, get their actual import IDs from the VirtualModule instances and add them to `optimizeDeps.include`

**Important**: Only add `loadShare` paths, NOT `prebuild` paths. The prebuild files are empty placeholders that get resolved via alias to the actual package. Adding them to `optimizeDeps.include` causes Vite to bundle the empty file, breaking module loading.

### Implementation Details

Created `createEarlyVirtualModulesPlugin` in [`index.ts`](module-federation-vite-fork/src/index.ts:43-127):

```typescript
function createEarlyVirtualModulesPlugin(options: NormalizedModuleFederationOptions): Plugin {
  return {
    name: 'vite:module-federation-early-init',
    enforce: 'pre',
    config(config: UserConfig, { command: _command }) {
      if (_command !== 'serve') return;

      // 1. Initialize virtual module infrastructure
      initVirtualModuleInfrastructure(root, virtualModuleDir);
      VirtualModule.setRoot(root);
      VirtualModule.ensureVirtualPackageExists();

      // 2. Create core virtual modules
      initVirtualModules();

      // 3. Create shared module virtual modules
      for (const key of Object.keys(shared)) {
        writeLoadShareModule(key, shareItem, _command);
        writePreBuildLibPath(key);
        addUsedShares(key);
        
        // 4. Only add loadShare paths to optimizeDeps.include
        // NOTE: Do NOT add prebuild paths - they are empty placeholders
        virtualModuleImportIds.push(getLoadShareModulePath(key));
      }

      // 5. Add to optimizeDeps.include
      for (const importId of virtualModuleImportIds) {
        config.optimizeDeps.include.push(importId);
        config.optimizeDeps.needsInterop.push(importId);
      }
    },
  };
}
```

### Why This Works

1. **Files exist before optimization** - By creating files in `config` hook with `enforce: 'pre'`, they exist when Vite starts its optimization crawl

2. **Vite knows about loadShare modules** - By adding the loadShare import IDs to `optimizeDeps.include`, Vite includes them in the initial optimization

3. **Prebuild files are resolved via alias** - The prebuild files are empty placeholders that get resolved to the actual package via the alias system in `pluginProxySharedModule_preBuild.ts`

4. **No re-optimization needed** - Since loadShare modules are known upfront, Vite doesn't discover them as "new dependencies"

5. **`holdUntilCrawlEnd = true`** - This setting in `normalizeOptimizeDeps.ts` ensures requests are held until optimization completes

## Files Modified

1. [`module-federation-vite-fork/src/index.ts`](module-federation-vite-fork/src/index.ts) - Added `createEarlyVirtualModulesPlugin`
2. [`module-federation-vite-fork/src/utils/VirtualModule.ts`](module-federation-vite-fork/src/utils/VirtualModule.ts) - Added `initVirtualModuleInfrastructure` function
3. [`module-federation-vite-fork/src/utils/normalizeOptimizeDeps.ts`](module-federation-vite-fork/src/utils/normalizeOptimizeDeps.ts) - Hash-based cache invalidation and `holdUntilCrawlEnd`

## Testing

Run the automated test:
```bash
./test-504-fix.sh
```

This will:
1. Kill any existing servers (stateless)
2. Reset NX daemon
3. Build the fork
4. Clear all caches
5. Start servers
6. Run Playwright tests that verify:
   - No 504 errors
   - No critical JavaScript errors
   - Pages actually render (Angular/React apps visible)
   - MFE loads successfully
7. Report pass/fail

### Test Results

```
Running 4 tests using 4 workers

=== Host Page Results ===
Console errors: 0
Network errors: 0
✓ host page loads and renders correctly

=== Remote-NG Page Results ===
Console errors: 0
Network errors: 0
✓ remote-ng page loads and renders correctly

=== Remote-React Page Results ===
Console errors: 0
Network errors: 0
✓ remote-react page loads and renders correctly

=== Host MFE Page Results ===
Console errors: 0
Network errors: 0
[log] React remote mounted
[log] Angular remote element registered
✓ host page with MFE loads and renders correctly

4 passed (12.0s)
```

**3 consecutive passes confirmed with comprehensive tests.**

## What We Tried Before (Failed Attempts)

| Attempt | Approach | Result | Why It Failed |
|---------|----------|--------|---------------|
| 1 | Pre-include virtual modules in `optimizeDeps.include` | ❌ | Files don't exist when `config` hook runs |
| 2 | Use `noDiscovery = true` | ❌ | Same - files must exist before optimization |
| 3 | Exclude virtual modules from optimization | ❌ | Virtual modules use CommonJS, need pre-bundling |
| 4 | Move file creation to `configResolved` | ❌ | Still after `config` where `include` is set |
| 5 | Create files early but don't add to include | ❌ | Files exist but Vite doesn't know about them |
| 6 | Add prebuild paths to optimizeDeps.include | ❌ | Prebuild files are empty placeholders, causes "Class extends undefined" errors |

## Key Learnings

1. **Timing is everything** - The `config` hook with `enforce: 'pre'` runs before other plugins' `config` hooks
2. **Files must exist AND be declared** - Creating files is not enough; they must be in `optimizeDeps.include`
3. **Only add loadShare paths** - Prebuild files are empty placeholders resolved via alias, not actual modules
4. **Use actual import IDs** - The paths must match exactly what Vite will encounter during import resolution
5. **`normalizeModuleFederationOptions` runs before hooks** - This is called in `federation()` before returning plugins, so `getNormalizeModuleFederationOptions()` works in the `config` hook
6. **`holdUntilCrawlEnd = true` helps** - This Vite option holds requests until optimization completes, reducing race conditions
