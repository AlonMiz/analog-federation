# Nx Vite Module Federation Demo

This is a **working demonstration** of **Vite Module Federation** in an **Nx monorepo** with:
- **Host**: Angular + AnalogJS (Vite-powered, CSR only)
- **Remote NG**: Angular + AnalogJS with Angular Elements
- **Remote React**: React + Vite

## ✅ Status: Working

Both React and Angular remotes are successfully loaded and rendered in the host application via Module Federation.

## Key Implementation Details

### Workaround for Vite Dev Server Cache Conflicts

The `@module-federation/vite` plugin can cause **"504 Outdated Optimize Dep"** errors when shared dependencies are enabled in dev mode. The solution is to **disable shared dependencies in dev mode**:

```typescript
// In vite.config.ts
const isDev = command === 'serve';

federation({
  // ...
  shared: isDev ? {} : {
    // shared deps only in production
  },
})
```

### Workaround for remoteEntry.js Routing

AnalogJS's SPA fallback middleware intercepts requests for `/remoteEntry.js` and returns `index.html`. The solution is to add a custom middleware that rewrites the request before the SPA fallback:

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

### Workaround for Angular Compiler Stripping TypeScript Files

The Angular Vite plugin strips content from TypeScript files that don't contain Angular decorators. The solution is to place the element registration in a `.mjs` file outside the `src/` directory:

```javascript
// remote-ng/element.mjs
import 'zone.js';

export async function registerElement() {
  const [
    { createApplication },
    { createCustomElement },
    { WidgetComponent }
  ] = await Promise.all([
    import('@angular/platform-browser'),
    import('@angular/elements'),
    import('./src/app/widget/widget.component.ts')
  ]);
  // ... register custom element
}
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         HOST (port 4200)                        │
│                    Angular + AnalogJS + Vite                    │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    /mfe page                             │   │
│  │  ┌─────────────────────┐  ┌─────────────────────────┐   │   │
│  │  │   React Remote      │  │   Angular Remote        │   │   │
│  │  │   (port 4202)       │  │   (port 4201)           │   │   │
│  │  │                     │  │                         │   │   │
│  │  │   mount() function  │  │   <remote-ng-widget>    │   │   │
│  │  │   exposed via MF    │  │   Custom Element        │   │   │
│  │  └─────────────────────┘  └─────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites
- Node.js 18+
- npm (NOT pnpm or yarn)

### Installation

```bash
npm install
```

### Running All Apps

Run all three applications simultaneously:

```bash
npm start
# or
npx nx run-many --target=serve --projects=host,remote-ng,remote-react --parallel=3
```

### Running Individual Apps

```bash
# Host (port 4200)
npm run start:host

# Angular Remote (port 4201)
npm run start:remote-ng

# React Remote (port 4202)
npm run start:remote-react
```

## Ports

| Application   | Port | URL                          |
|---------------|------|------------------------------|
| Host          | 4200 | http://localhost:4200        |
| Remote NG     | 4201 | http://localhost:4201        |
| Remote React  | 4202 | http://localhost:4202        |

## Remote Entry URLs

The remotes expose their modules via these entry points:

- **Angular Remote**: http://localhost:4201/remoteEntry.js
- **React Remote**: http://localhost:4202/remoteEntry.js

## How Federation is Wired

### Remote React (`remote-react`)

Exposes a `mount` function that can render a React component into any DOM element:

```typescript
// remote-react/src/mount.ts
export function mount(el: HTMLElement, props?: { title?: string }): () => void
```

**Vite Config:**
```typescript
federation({
  name: 'remoteReact',
  filename: 'remoteEntry.js',
  exposes: {
    './mount': './src/mount.ts',
  },
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
  },
})
```

### Remote NG (`remote-ng`)

Exposes an Angular Element (Custom Element) that can be used in any HTML:

```javascript
// remote-ng/element.mjs (placed outside src/ to avoid Angular compiler stripping)
export async function registerElement(): Promise<void>
// Registers <remote-ng-widget title="...">
```

**Vite Config:**
```typescript
const isDev = command === 'serve';

federation({
  name: 'remoteNg',
  filename: 'remoteEntry.js',
  exposes: {
    './element': path.resolve(__dirname, 'element.mjs'),
  },
  // Shared deps disabled in dev mode to avoid cache conflicts
  shared: isDev ? {} : {
    '@angular/core': { singleton: true },
    '@angular/common': { singleton: true },
    // ... other Angular packages
  },
})
```

### Host (`host`)

Consumes both remotes dynamically:

```typescript
federation({
  name: 'host',
  remotes: {
    remoteNg: {
      type: 'module',
      name: 'remoteNg',
      entry: 'http://localhost:4201/remoteEntry.js',
    },
    remoteReact: {
      type: 'module',
      name: 'remoteReact',
      entry: 'http://localhost:4202/remoteEntry.js',
    },
  },
  shared: {
    // Shares both Angular and React dependencies
  },
})
```

## Verification Steps

### 1. Check Remote Entries

After starting all apps, verify the remote entries are accessible:

```bash
curl http://localhost:4201/remoteEntry.js
curl http://localhost:4202/remoteEntry.js
```

### 2. Check Browser DevTools

1. Open http://localhost:4200
2. Navigate to the MFE page (/mfe)
3. Open DevTools → Network tab
4. Verify requests to:
   - `http://localhost:4201/remoteEntry.js`
   - `http://localhost:4202/remoteEntry.js`

### 3. Verify React Singleton

If React is properly shared as a singleton, you should NOT see:
- "Invalid hook call" errors
- Multiple React instances warning

Check in DevTools Console for any React-related errors.

### 4. Verify Angular Remote

The `<remote-ng-widget>` custom element should:
- Render with the title passed from the host
- Display styled content from the Angular remote

## Common Failure Modes

### 1. Duplicate React Instances

**Symptom:** "Invalid hook call" error

**Cause:** React is not properly shared as a singleton

**Solution:** Ensure both host and remote have matching shared config:
```typescript
shared: {
  react: { singleton: true },
  'react-dom': { singleton: true },
}
```

### 2. Angular Version Mismatch

**Symptom:** Runtime errors about missing providers or incompatible versions

**Cause:** Host and remote using different Angular versions

**Solution:** Ensure all apps use the same Angular version in `package.json`

### 3. Remote Entry Not Found

**Symptom:** 404 errors for remoteEntry.js

**Cause:** Remote app not running or wrong port

**Solution:** 
1. Ensure all remotes are running
2. Check port configuration in vite.config.ts
3. Verify CORS is enabled on remotes

### 4. Custom Element Not Defined

**Symptom:** `<remote-ng-widget>` renders as empty/unknown element

**Cause:** `registerElement()` not called before rendering

**Solution:** Ensure the element registration happens before the template renders:
```typescript
async ngOnInit() {
  const { registerElement } = await import('remoteNg/element');
  await registerElement();
}
```

### 5. Zone.js Conflicts

**Symptom:** Change detection issues in Angular remote

**Cause:** Multiple zone.js instances

**Solution:** Share zone.js as singleton:
```typescript
shared: {
  'zone.js': { singleton: true },
}
```

## Project Structure

```
analog-federation/
├── host/                    # Host Angular + AnalogJS app
│   ├── src/
│   │   ├── app/
│   │   │   └── pages/
│   │   │       ├── (home).page.ts
│   │   │       └── mfe.page.ts    # MFE integration page
│   │   └── federation.d.ts        # Type declarations for remotes
│   └── vite.config.ts
├── remote-ng/               # Angular + AnalogJS remote
│   ├── element.mjs                # Angular Elements registration (outside src/)
│   ├── src/
│   │   └── app/
│   │       └── widget/
│   │           └── widget.component.ts
│   └── vite.config.ts
├── remote-react/            # React + Vite remote
│   ├── src/
│   │   ├── app/
│   │   │   └── app.tsx
│   │   └── mount.ts               # Mount function for federation (non-JSX)
│   └── vite.config.mts
├── package.json
├── nx.json
├── ISSUE_REPORT.md          # Known issues with @module-federation/vite
└── README.md
```

## Nx Commands Reference

```bash
# Serve all apps
npx nx run-many --target=serve --projects=host,remote-ng,remote-react --parallel=3

# Build all apps
npx nx run-many --target=build --projects=host,remote-ng,remote-react

# Lint all apps
npx nx run-many --target=lint --all

# Test all apps
npx nx run-many --target=test --all

# Show project graph
npx nx graph
```

## Technology Stack

- **Nx**: 22.3.3
- **Angular**: 21.0.0
- **AnalogJS**: 2.2.1
- **React**: 19.0.0
- **Vite**: 7.0.0
- **@module-federation/vite**: 1.9.4

## License

MIT
