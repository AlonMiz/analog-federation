# Nx Vite Module Federation Demo

A working demonstration of Vite Module Federation across Angular (AnalogJS) and React applications in an Nx monorepo.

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

# Run all apps
npx nx run-many --target=serve --projects=host,remote-ng,remote-react

# Or run individually
npx nx serve host         # http://localhost:4200
npx nx serve remote-ng    # http://localhost:4201
npx nx serve remote-react # http://localhost:4202
```

Then open http://localhost:4200/mfe to see both remotes loaded.

## Ports

| App | Port | Technology |
|-----|------|------------|
| host | 4200 | Angular + AnalogJS |
| remote-ng | 4201 | Angular + AnalogJS |
| remote-react | 4202 | React + Vite |

## Remote Entry URLs

- Angular Remote: http://localhost:4201/remoteEntry.js
- React Remote: http://localhost:4202/remoteEntry.js

## How Federation Works

### React Remote

Exposes a `mount` function that renders a React component into a DOM element:

```typescript
// remote-react/src/mount.ts
export function mount(el: HTMLElement, props?: { title?: string }): () => void
```

### Angular Remote

Exposes a `registerElement` function that registers an Angular custom element:

```javascript
// remote-ng/src/element.js
export async function registerElement(): Promise<void>
// Registers <remote-ng-widget> custom element
```

### Host

Consumes both remotes on the `/mfe` page:

```typescript
// Load React remote
const { mount } = await import('remoteReact/mount');
mount(document.getElementById('react-slot'), { title: 'From Host' });

// Load Angular remote
const remoteNg = await import('remoteNg/element');
await remoteNg.registerElement();
// Then use <remote-ng-widget title="From Host"></remote-ng-widget>
```

## Known Issues

See [issues/WORKAROUNDS_SUMMARY.md](issues/WORKAROUNDS_SUMMARY.md) for details on:

1. **504 Outdated Optimize Dep** - Shared deps must be disabled in dev mode
2. **AnalogJS SPA Fallback** - Custom middleware needed for remoteEntry.js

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
└── issues/                   # Bug reports and workarounds
```

## Technologies

- **Nx** - Monorepo management
- **Vite** - Build tool
- **@module-federation/vite** - Vite Module Federation plugin
- **Angular 21** + **AnalogJS** - Host and Angular remote
- **React 19** - React remote
- **Angular Elements** - Custom elements for Angular components
