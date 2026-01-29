# Fix Plan: 504 Outdated Optimize Dep Errors

## Status: FIXED ✅

**Solution**: Create virtual module files in the `config` hook with `enforce: 'pre'` and add their import IDs to `optimizeDeps.include`.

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

### Option A: Create files in `config` hook with `enforce: 'pre'` ✅ IMPLEMENTED

The fix involves two key changes:

1. **Create virtual module files EARLY** - In the `config` hook (before optimization starts) instead of `configResolved` (after optimization)

2. **Add correct import IDs to `optimizeDeps.include`** - After creating the files, get their actual import IDs from the VirtualModule instances and add them to `optimizeDeps.include`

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
        
        // 4. Get actual import IDs and add to optimizeDeps.include
        virtualModuleImportIds.push(getPreBuildLibImportId(key));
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

2. **Vite knows about them** - By adding the import IDs to `optimizeDeps.include`, Vite includes them in the initial optimization

3. **No re-optimization needed** - Since all virtual modules are known upfront, Vite doesn't discover "new dependencies" and doesn't re-optimize

4. **Correct paths** - Using `getPreBuildLibImportId()` and `getLoadShareModulePath()` ensures we add the exact paths that Vite will encounter

## Files Modified

1. [`module-federation-vite-fork/src/index.ts`](module-federation-vite-fork/src/index.ts) - Added `createEarlyVirtualModulesPlugin`
2. [`module-federation-vite-fork/src/utils/VirtualModule.ts`](module-federation-vite-fork/src/utils/VirtualModule.ts) - Added `initVirtualModuleInfrastructure` function
3. [`module-federation-vite-fork/src/utils/normalizeOptimizeDeps.ts`](module-federation-vite-fork/src/utils/normalizeOptimizeDeps.ts) - Hash-based cache invalidation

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
6. Run Playwright tests
7. Report pass/fail

### Test Results

```
Running 4 tests using 4 workers

  ✓ host page loads without 504 errors
  ✓ remote-ng page loads without 504 errors
  ✓ remote-react page loads without 504 errors
  ✓ host page with MFE loads without 504 errors

4 passed (12.0s)
```

**3 consecutive passes confirmed.**

## What We Tried Before (Failed Attempts)

| Attempt | Approach | Result | Why It Failed |
|---------|----------|--------|---------------|
| 1 | Pre-include virtual modules in `optimizeDeps.include` | ❌ | Files don't exist when `config` hook runs |
| 2 | Use `noDiscovery = true` | ❌ | Same - files must exist before optimization |
| 3 | Exclude virtual modules from optimization | ❌ | Virtual modules use CommonJS, need pre-bundling |
| 4 | Move file creation to `configResolved` | ❌ | Still after `config` where `include` is set |
| 5 | Create files early but don't add to include | ❌ | Files exist but Vite doesn't know about them |

## Key Learnings

1. **Timing is everything** - The `config` hook with `enforce: 'pre'` runs before other plugins' `config` hooks
2. **Files must exist AND be declared** - Creating files is not enough; they must be in `optimizeDeps.include`
3. **Use actual import IDs** - The paths must match exactly what Vite will encounter during import resolution
4. **`normalizeModuleFederationOptions` runs before hooks** - This is called in `federation()` before returning plugins, so `getNormalizeModuleFederationOptions()` works in the `config` hook
