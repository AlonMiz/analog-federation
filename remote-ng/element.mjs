// Element registration module
// This file directly imports the widget component and registers it as a custom element

import 'zone.js';

let registered = false;
let registrationPromise = null;

async function doRegister() {
  if (registered) {
    return;
  }

  // Check if already registered
  if (customElements.get('remote-ng-widget')) {
    registered = true;
    return;
  }

  try {
    // Dynamically import Angular dependencies
    const [
      { createApplication },
      { createCustomElement },
      { WidgetComponent }
    ] = await Promise.all([
      import('@angular/platform-browser'),
      import('@angular/elements'),
      import('./src/app/widget/widget.component.ts')
    ]);

    const app = await createApplication({
      providers: [],
    });

    const widgetElement = createCustomElement(WidgetComponent, {
      injector: app.injector,
    });

    customElements.define('remote-ng-widget', widgetElement);
    registered = true;
    console.log('remote-ng-widget custom element registered successfully');
  } catch (error) {
    console.error('Failed to register remote-ng-widget:', error);
    throw error;
  }
}

// Named export
export function registerElement() {
  if (!registrationPromise) {
    registrationPromise = doRegister();
  }
  return registrationPromise;
}

export default registerElement;