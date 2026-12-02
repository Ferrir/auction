import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state" [class.centered]="centered()">
      @if (icon()) {
        <div class="empty-icon" aria-hidden="true">
          <svg [attr.viewBox]="iconViewBox()" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5">
            <ng-content select="[slot=icon]"></ng-content>
          </svg>
        </div>
      }
      <h3 class="empty-title">{{ title() }}</h3>
      <p class="empty-description">{{ description() }}</p>
      @if (actionLabel() && action()) {
        <button class="empty-action" (click)="action().emit($event)">
          {{ actionLabel() }}
        </button>
      }
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: var(--space-10) var(--space-4);
      color: var(--color-text-secondary);
    }

    .empty-state.centered {
      min-height: 300px;
      justify-content: center;
    }

    .empty-icon {
      color: var(--color-neutral-300);
      margin-bottom: var(--space-4);
    }

    .empty-title {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
    }

    .empty-description {
      margin: 0 0 var(--space-6);
      max-width: 320px;
      font-size: var(--font-size-base);
      line-height: var(--line-height-relaxed);
    }

    .empty-action {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-6);
      background-color: var(--color-primary);
      color: white;
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      transition: background-color var(--transition-fast);
    }

    .empty-action:hover {
      background-color: var(--color-primary-hover);
    }
  `]
})
export class EmptyStateComponent {
  title = input('No results found');
  description = input('Try adjusting your search or filter criteria.');
  icon = input<string | null>(null);
  iconViewBox = input('0 0 24 24');
  actionLabel = input<string | null>(null);
  action = input<((event: Event) => void) | null>(null);
  centered = input(true);
}