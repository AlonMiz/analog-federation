// Element registration module - plain JavaScript to avoid Angular compiler issues
// This file dynamically imports the Angular-compiled widget component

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
    console.log('remote-ng-widget already registered');
    return;
  }

  try {
    // Dynamic imports to get Angular-compiled modules
    const { createApplication } = await import('@angular/platform-browser');
    const { createCustomElement } = await import('@angular/elements');
    const { WidgetComponent } = await import('./app/widget/widget.component');

    console.log('WidgetComponent:', WidgetComponent);
    console.log('WidgetComponent.ɵcmp:', WidgetComponent?.ɵcmp);

    if (!WidgetComponent || !WidgetComponent.ɵcmp) {
      throw new Error('WidgetComponent is not properly compiled. Missing ɵcmp metadata.');
    }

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

// Also export as default for flexibility
export default registerElement;