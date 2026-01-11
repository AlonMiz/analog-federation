import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-widget',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="widget-container">
      <h2>Angular Remote Widget</h2>
      <p>Title: {{ title }}</p>
      <p>
        This component is loaded from the Angular remote via Module Federation!
      </p>
    </div>
  `,
  styles: [
    `
      .widget-container {
        padding: 20px;
        border: 2px solid #dd0031;
        border-radius: 8px;
        background-color: #1a1a2e;
        color: white;
        margin: 10px;
      }
      .widget-container h2 {
        color: #dd0031;
        margin-bottom: 10px;
      }
      .widget-container p {
        margin: 5px 0;
      }
    `,
  ],
})
export class WidgetComponent {
  @Input() title = 'Angular Widget';
}
