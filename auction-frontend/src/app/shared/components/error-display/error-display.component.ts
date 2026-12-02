import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-error-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (error()) {
      <div class="error-container" [class.inline]="inline()">
        <div class="error-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
        </div>
        <div class="error-content">
          <h3 class="error-title">{{ title() }}</h3>
          <p class="error-message">{{ error() }}</p>
        </div>
        @if (showRetry() && !inline()) {
          <button class="retry-btn" (click)="retry.emit()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
            Try Again
          </button>
        }
        @if (dismissible()) {
          <button class="dismiss-btn" (click)="dismiss.emit()" aria-label="Dismiss error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        }
      </div>
    }
  `,
  styles: [`
    .error-container {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-4);
      background-color: var(--color-error-50);
      border: 1px solid var(--color-error-200);
      border-radius: var(--radius-lg);
      color: var(--color-error-700);
    }

    .error-container.inline {
      padding: var(--space-2) var(--space-3);
      font-size: var(--font-size-sm);
    }

    .error-icon {
      flex-shrink: 0;
      color: var(--color-error-500);
      margin-top: 2px;
    }

    .error-content {
      flex: 1;
      min-width: 0;
    }

    .error-title {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--color-error-800);
    }

    .error-message {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--color-error-600);
    }

    .retry-btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      padding: var(--space-2) var(--space-3);
      background-color: var(--color-error-600);
      color: white;
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      transition: background-color var(--transition-fast);
    }

    .retry-btn:hover {
      background-color: var(--color-error-700);
    }

    .dismiss-btn {
      flex-shrink: 0;
      padding: var(--space-1);
      color: var(--color-error-500);
      border-radius: var(--radius-sm);
      transition: background-color var(--transition-fast);
    }

    .dismiss-btn:hover {
      background-color: var(--color-error-100);
    }
  `]
})
export class ErrorDisplayComponent {
  error = input<string | null>(null);
  title = input('Error');
  inline = input(false);
  showRetry = input(false);
  dismissible = input(false);

  retry = output<void>();
  dismiss = output<void>();
}