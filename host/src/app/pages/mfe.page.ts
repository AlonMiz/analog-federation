import {
  Component,
  OnInit,
  OnDestroy,
  PLATFORM_ID,
  inject,
  ElementRef,
  ViewChild,
  AfterViewInit,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-mfe-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="mfe-container">
      <h1>Module Federation Demo</h1>
      <p>This page loads micro-frontends from remote applications.</p>

      <a routerLink="/" class="back-link">← Back to Home</a>

      <div class="mfe-section">
        <h2>React Remote (port 4202)</h2>
        <div #reactSlot id="react-slot" class="mfe-slot"></div>
      </div>

      <div class="mfe-section">
        <h2>Angular Remote (port 4201)</h2>
        <div class="mfe-slot">
          <remote-ng-widget title="From Host"></remote-ng-widget>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .mfe-container {
        padding: 20px;
        max-width: 1200px;
        margin: 0 auto;
      }

      .mfe-container h1 {
        color: #333;
        margin-bottom: 10px;
      }

      .mfe-container p {
        color: #666;
        margin-bottom: 20px;
      }

      .back-link {
        display: inline-block;
        margin-bottom: 30px;
        color: #007bff;
        text-decoration: none;
      }

      .back-link:hover {
        text-decoration: underline;
      }

      .mfe-section {
        margin-bottom: 30px;
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
      }

      .mfe-section h2 {
        color: #444;
        margin-bottom: 15px;
      }

      .mfe-slot {
        min-height: 100px;
      }
    `,
  ],
})
export class MfePageComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('reactSlot', { static: false })
  reactSlotRef!: ElementRef<HTMLDivElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private reactCleanup: (() => void) | null = null;

  ngOnInit(): void {
    if (this.isBrowser) {
      this.loadAngularRemote();
    }
  }

  ngAfterViewInit(): void {
    if (this.isBrowser) {
      this.loadReactRemote();
    }
  }

  ngOnDestroy(): void {
    if (this.reactCleanup) {
      this.reactCleanup();
      this.reactCleanup = null;
    }
  }

  private async loadAngularRemote(): Promise<void> {
    try {
      const remoteNg = await import('remoteNg/element');
      console.log(JSON.stringify(remoteNg));
      await remoteNg.registerElement();
      console.log('Angular remote element registered');
    } catch (error) {
      console.error('Failed to load Angular remote:', error);
    }
  }

  private async loadReactRemote(): Promise<void> {
    try {
      const { mount } = await import('remoteReact/mount');

      if (this.reactSlotRef?.nativeElement) {
        this.reactCleanup = mount(this.reactSlotRef.nativeElement, {
          title: 'From Host',
        });
        console.log('React remote mounted');
      }
    } catch (error) {
      console.error('Failed to load React remote:', error);
    }
  }
}

export default MfePageComponent;
