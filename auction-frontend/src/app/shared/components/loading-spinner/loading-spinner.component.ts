import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (show()) {
      <div class="loading-overlay" [class.inline]="inline()">
        <div class="spinner" [style.width.px]="size()" [style.height.px]="size()"></div>
        @if (message()) {
          <p class="loading-message">{{ message() }}</p>
        }
      </div>
    }
  `,
  styles: [`
    .loading-overlay {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
      color: var(--color-text-secondary);
    }

    .loading-overlay.inline {
      padding: var(--space-4);
    }

    .spinner {
      border: 3px solid var(--color-border-primary);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .loading-message {
      font-size: var(--font-size-sm);
      margin: 0;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class LoadingSpinnerComponent {
  show = input(true);
  inline = input(false);
  size = input(32);
  message = input<string>('');
}