import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { WidgetComponent } from './app/widget/widget.component';
import { ApplicationRef } from '@angular/core';

let registered = false;

export async function registerElement(): Promise<void> {
  if (registered) {
    return;
  }

  // Check if already registered
  if (customElements.get('remote-ng-widget')) {
    registered = true;
    return;
  }

  try {
    const app: ApplicationRef = await createApplication({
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

export default registerElement;
