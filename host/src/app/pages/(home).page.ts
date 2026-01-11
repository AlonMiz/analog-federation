import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'host-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="home-container">
      <h1>Nx Vite Module Federation Demo</h1>
      <p>Welcome to the host application!</p>

      <div class="info-section">
        <h2>Architecture</h2>
        <ul>
          <li><strong>Host</strong> - Angular + AnalogJS (port 4200)</li>
          <li>
            <strong>Remote NG</strong> - Angular + AnalogJS with Angular
            Elements (port 4201)
          </li>
          <li><strong>Remote React</strong> - React + Vite (port 4202)</li>
        </ul>
      </div>

      <div class="action-section">
        <a routerLink="/mfe" class="mfe-link">
          View Module Federation Demo →
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .home-container {
        padding: 40px;
        max-width: 800px;
        margin: 0 auto;
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      h1 {
        color: #1a1a2e;
        margin-bottom: 10px;
      }

      p {
        color: #666;
        font-size: 1.1rem;
        margin-bottom: 30px;
      }

      .info-section {
        background: #f5f5f5;
        padding: 20px;
        border-radius: 8px;
        margin-bottom: 30px;
      }

      .info-section h2 {
        color: #333;
        margin-bottom: 15px;
      }

      .info-section ul {
        list-style: none;
        padding: 0;
      }

      .info-section li {
        padding: 8px 0;
        border-bottom: 1px solid #ddd;
      }

      .info-section li:last-child {
        border-bottom: none;
      }

      .action-section {
        text-align: center;
      }

      .mfe-link {
        display: inline-block;
        padding: 15px 30px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        text-decoration: none;
        border-radius: 8px;
        font-size: 1.1rem;
        font-weight: 500;
        transition:
          transform 0.2s,
          box-shadow 0.2s;
      }

      .mfe-link:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      }
    `,
  ],
})
export default class HomeComponent {}
