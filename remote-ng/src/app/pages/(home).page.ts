import { Component } from '@angular/core';

import { AnalogWelcomeComponent } from './analog-welcome.component';

@Component({
  selector: 'remote-ng-home',
  
  imports: [AnalogWelcomeComponent],
  template: `
     <remote-ng-analog-welcome/>
  `,
})
export default class HomeComponent {
}
