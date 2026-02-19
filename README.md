# Nx Vite Module Federation Demo

A reproduction repo for the **504 Outdated Optimize Dep** error in `@module-federation/vite`, and a test harness for the fix ([PR #418](https://github.com/module-federation/vite/pull/418)).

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
│  │  │   remoteReact/mount │  │   remoteNg/element      │   │   │
│  │  └─────────────────────┘  └─────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Quick Start

```bash
# Install dependencies
npm install

# Start all apps
npm start

# Or run individually
npx nx serve host         # http://localhost:4200
npx nx serve remote-ng    # http://localhost:4201
npx nx serve remote-react # http://localhost:4202
```

Then open http://localhost:4200/mfe to see both remotes loaded.

## The 504 Problem

When using `@module-federation/vite` in dev mode, Vite returns **504 (Outdated Optimize Dep)** errors for virtual module files under `node_modules/__mf__virtual/`. This happens because:

1. The plugin creates virtual module files in `configResolved` (after Vite's optimization starts)
2. Vite discovers these "new" files mid-optimization and triggers re-optimization
3. In-flight requests for old optimized modules get a 504 response

The existing workaround (`optimizeDeps.force = true`) forces re-optimization every time, creating race conditions.

## Testing the Fix

This repo uses a symlinked fork of `@module-federation/vite` with the fix applied.

### Using the test script

```bash
# Run the automated 504 test (starts servers + runs Playwright tests)
./test-504-fix.sh
```

### Manual testing

```bash
# 1. Start all servers
npm start

# 2. Wait ~30 seconds for all servers to be ready

# 3. Run the Playwright tests
npx playwright test host-e2e/src/test-504-fix.spec.ts --reporter=list
```

### What to expect

With the fix applied, all 4 tests should pass:

```
✓ host page loads and renders correctly          — zero 504 errors
✓ remote-ng page loads and renders correctly     — zero 504 errors
✓ remote-react page loads and renders correctly  — zero 504 errors
✓ host page with MFE loads and renders correctly — zero 504 errors
```

Without the fix, you'll see 504 errors in the browser network tab and the tests will fail.

## Ports

| App | Port | Technology |
|-----|------|------------|
| host | 4200 | Angular + AnalogJS |
| remote-ng | 4201 | Angular + AnalogJS |
| remote-react | 4202 | React + Vite |

## Project Structure

```
analog-federation/
├── host/                     # Host application (Angular + AnalogJS)
│   ├── src/app/pages/
│   │   └── mfe.page.ts       # MFE page that loads remotes
│   └── vite.config.ts
├── remote-ng/                # Angular remote (AnalogJS)
│   ├── src/
│   │   ├── element.js        # Federation entry point
│   │   └── app/widget/       # Widget component
│   └── vite.config.ts
├── remote-react/             # React remote
│   ├── src/
│   │   ├── mount.ts          # Federation entry point
│   │   └── app/app.tsx       # Widget component
│   └── vite.config.mts
├── host-e2e/                 # Playwright tests
│   └── src/
│       └── test-504-fix.spec.ts  # 504 error verification tests
├── test-504-fix.sh           # Automated test runner
└── module-federation-vite-fork/  # Symlinked fork with fix (gitignored)
```

## Technologies

- **Nx** - Monorepo management
- **Vite** - Build tool
- **@module-federation/vite** - Vite Module Federation plugin
- **Angular 21** + **AnalogJS** - Host and Angular remote
- **React 19** - React remote
- **Angular Elements** - Custom elements for Angular components
- **Playwright** - E2E testing
