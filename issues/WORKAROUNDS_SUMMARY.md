# Workarounds Summary

This document summarizes the workarounds required to make Vite Module Federation work with AnalogJS (Angular) and React.

## Status: WORKING ✅

---

## Issue 1: 504 Outdated Optimize Dep Errors

**Bug Report**: [ISSUE_001_504_OUTDATED_OPTIMIZE_DEP.md](./ISSUE_001_504_OUTDATED_OPTIMIZE_DEP.md)

**Library**: `@module-federation/vite`

**Problem**: When shared dependencies are enabled in dev mode, Vite throws "504 Outdated Optimize Dep" errors.

**Workaround**: Disable shared dependencies in dev mode:
```typescript
const isDev = command === 'serve';
shared: isDev ? {} : { /* shared deps */ }
```

**Files Modified**:
- `host/vite.config.ts`
- `remote-ng/vite.config.ts`
- `remote-react/vite.config.mts`

---

## Issue 2: AnalogJS SPA Fallback Intercepts remoteEntry.js

**Bug Report**: [ISSUE_002_REMOTE_ENTRY_SPA_FALLBACK.md](./ISSUE_002_REMOTE_ENTRY_SPA_FALLBACK.md)

**Library**: `@analogjs/platform`

**Problem**: AnalogJS's SPA routing intercepts requests to `/remoteEntry.js` and returns the index.html instead.

**Workaround**: Custom middleware that rewrites `/remoteEntry.js` to the virtual module path:
```typescript
function serveRemoteEntry(): Plugin {
  return {
    name: 'serve-remote-entry',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.stack.unshift({
        route: '',
        handle: (req, res, next) => {
          if (req.url === '/remoteEntry.js' || req.url?.startsWith('/remoteEntry.js?')) {
            req.url = '/@id/virtual:mf-REMOTE_ENTRY_ID';
          }
          next();
        },
      });
    },
  };
}
```

**Files Modified**:
- `remote-ng/vite.config.ts`

**Note**: This workaround is only needed for AnalogJS apps, not for React apps.

---

## Configuration Notes (Not Bugs)

### Angular Widget Component

The widget component must be included in the Angular compilation. This is done by adding it to `tsconfig.app.json`:

```json
{
  "include": [
    "src/app/widget/**/*.ts"
  ]
}
```

This is standard Angular configuration, not a bug.

### Plain JavaScript Entry Point

The federation entry point (`remote-ng/src/element.js`) is a plain JavaScript file that dynamically imports the Angular-compiled TypeScript files. This is a design choice to ensure the Angular compiler processes the component correctly.