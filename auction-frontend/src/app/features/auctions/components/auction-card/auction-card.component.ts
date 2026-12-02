import { Component, input, output, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auction, AuctionStatus, AUCTION_STATUS_LABELS } from '../../../../core/models';
import { CurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { TimeRemainingPipe } from '../../../../shared/pipes/time-remaining.pipe';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-auction-card',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe, TimeRemainingPipe],
  template: `
    <article class="auction-card" [class]="'status-' + auction().status.toLowerCase()">
      <div class="card-image">
        @if (auction().imageUrl) {
          <img [src]="auction().imageUrl" [alt]="auction().title" loading="lazy">
        } @else {
          <div class="placeholder-image">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          </div>
        }
        <span class="status-badge" [class]="statusClass()">{{ statusLabel() }}</span>
        @if (isEndingSoon()) {
          <span class="ending-soon-badge">Ending Soon</span>
        }
      </div>

      <div class="card-content">
        <h3 class="card-title">{{ auction().title }}</h3>
        @if (auction().description) {
          <p class="card-description">{{ auction().description }}</p>
        }

        <div class="card-prices">
          <div class="price-row">
            <span class="price-label">Current Bid</span>
            <span class="price-value current">{{ auction().currentPrice | currency }}</span>
          </div>
          @if (auction().reservePrice && !reserveMet()) {
            <div class="price-row reserve">
              <span class="price-label">Reserve</span>
              <span class="price-value">{{ auction().reservePrice | currency }}</span>
              <span class="reserve-status">Not met</span>
            </div>
          } @else if (auction().reservePrice && reserveMet()) {
            <div class="price-row reserve met">
              <span class="price-label">Reserve</span>
              <span class="price-value">{{ auction().reservePrice | currency }}</span>
              <span class="reserve-status">Met ✓</span>
            </div>
          }
        </div>

        <div class="card-meta">
          <div class="meta-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>{{ timeRemaining() }}</span>
          </div>
          <div class="meta-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <span>{{ bidCount() }} bids</span>
          </div>
        </div>
      </div>

      <div class="card-actions">
        <a [routerLink]="['/auctions', auction().id]" class="btn btn-primary">
          View Details
        </a>
      </div>
    </article>
  `,
  styles: [`
    .auction-card {
      display: flex;
      flex-direction: column;
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      overflow: hidden;
      transition: box-shadow var(--transition-normal), transform var(--transition-fast);
    }

    .auction-card:hover {
      box-shadow: var(--shadow-lg);
      transform: translateY(-2px);
    }

    .card-image {
      position: relative;
      aspect-ratio: 16/10;
      background: var(--color-bg-tertiary);
      overflow: hidden;
    }

    .card-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform var(--transition-slow);
    }

    .auction-card:hover .card-image img {
      transform: scale(1.05);
    }

    .placeholder-image {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      color: var(--color-neutral-400);
    }

    .status-badge {
      position: absolute;
      top: var(--space-3);
      left: var(--space-3);
      padding: var(--space-1) var(--space-2);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-draft { background: var(--color-neutral-200); color: var(--color-neutral-700); }
    .status-scheduled { background: var(--color-primary-light); color: var(--color-primary-text); }
    .status-open { background: var(--color-success-100); color: var(--color-success-700); }
    .status-closed { background: var(--color-warning-100); color: var(--color-warning-600); }
    .status-cancelled { background: var(--color-error-100); color: var(--color-error-700); }
    .status-finished { background: var(--color-neutral-200); color: var(--color-neutral-700); }

    .ending-soon-badge {
      position: absolute;
      top: var(--space-3);
      right: var(--space-3);
      padding: var(--space-1) var(--space-2);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      background: var(--color-error-600);
      color: white;
      border-radius: var(--radius-full);
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }

    .card-content {
      display: flex;
      flex-direction: column;
      flex: 1;
      padding: var(--space-4);
    }

    .card-title {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
      line-height: var(--line-height-tight);
    }

    .card-description {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
      line-height: var(--line-height-normal);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-prices {
      margin-bottom: var(--space-3);
    }

    .price-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-1);
    }

    .price-row:last-child {
      margin-bottom: 0;
    }

    .price-label {
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
      min-width: 70px;
    }

    .price-value {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      color: var(--color-text-primary);
    }

    .price-value.current {
      color: var(--color-primary);
    }

    .price-row.reserve {
      padding-top: var(--space-2);
      border-top: 1px solid var(--color-border-primary);
    }

    .reserve-status {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--color-warning-600);
    }

    .price-row.reserve.met .reserve-status {
      color: var(--color-success-600);
    }

    .card-meta {
      display: flex;
      gap: var(--space-4);
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border-primary);
      margin-top: auto;
    }

    .meta-item {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .meta-item svg {
      flex-shrink: 0;
    }

    .card-actions {
      padding: var(--space-4);
      border-top: 1px solid var(--color-border-primary);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius-md);
      text-decoration: none;
      transition: all var(--transition-fast);
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover {
      background-color: var(--color-primary-hover);
    }
  `]
})
export class AuctionCardComponent {
  auction = input.required<Auction>();

  // Computed values
  statusLabel = computed(() => AUCTION_STATUS_LABELS[this.auction().status]?.label || this.auction().status);
  statusClass = computed(() => AUCTION_STATUS_LABELS[this.auction().status]?.class || '');
  reserveMet = computed(() => {
    const auction = this.auction();
    if (!auction.reservePrice) return true;
    return auction.currentPrice.amount >= auction.reservePrice.amount;
  });
  isEndingSoon = computed(() => {
    const endTime = new Date(this.auction().endTime).getTime();
    const now = Date.now();
    const diff = endTime - now;
    return diff > 0 && diff < 30 * 60 * 1000; // Less than 30 minutes
  });
  timeRemaining = computed(() => this.auction().endTime);
  bidCount = computed(() => 0); // Would come from real-time data or API
}