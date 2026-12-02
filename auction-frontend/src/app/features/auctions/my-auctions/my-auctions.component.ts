import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auction, AuctionStatus, AUCTION_STATUS_LABELS } from '../../../core/models';
import { AuctionService } from '../../../core/services/auction.service';
import { CurrencyPipe } from '../../../shared/pipes/currency.pipe';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../shared/components/error-display/error-display.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AuctionCardComponent } from '../components/auction-card/auction-card.component';

@Component({
  selector: 'app-my-auctions',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CurrencyPipe,
    LoadingSpinnerComponent,
    ErrorDisplayComponent,
    EmptyStateComponent,
    AuctionCardComponent
  ],
  template: `
    <div class="my-auctions-page">
      <header class="page-header">
        <div>
          <h1>My Auctions</h1>
          <p class="page-description">Manage your active and past auctions</p>
        </div>
        <a routerLink="/auctions/create" class="btn btn-primary">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create Auction
        </a>
      </header>

      <div class="tabs" role="tablist">
        @for (tab of tabs; track tab.id) {
          <button
            role="tab"
            [attr.aria-selected]="activeTab() === tab.id"
            [class.active]="activeTab() === tab.id"
            (click)="setActiveTab(tab.id)"
            class="tab-btn"
          >
            {{ tab.label }}
            <span class="tab-count">{{ tab.count() }}</span>
          </button>
        }
      </div>

      @if (loading()) {
        <div class="loading-grid">
          @for (i of [1,2,3,4]; track i) {
            <app-loading-spinner [inline]="true" />
          }
        </div>
      } @else if (filteredAuctions().length > 0) {
        <div class="auctions-grid">
          @for (auction of filteredAuctions(); track auction.id) {
            <app-auction-card [auction]="auction" />
          }
        </div>
      } @else {
        <app-empty-state
          [title]="emptyStateTitle()"
          [description]="emptyStateDescription()"
          [iconViewBox]="'0 0 24 24'"
          [centered]="true"
        >
          <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
        </app-empty-state>
      }

      @if (error()) {
        <app-error-display
          [error]="error()"
          [showRetry]="true"
          (retry)="retry()"
        />
      }
    </div>
  `,
  styles: [`
    .my-auctions-page {
      padding: var(--space-6);
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
      flex-wrap: wrap;
    }

    .page-header h1 {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
    }

    .page-description {
      margin: 0;
      color: var(--color-text-secondary);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius-md);
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover {
      background-color: var(--color-primary-hover);
    }

    .tabs {
      display: flex;
      gap: var(--space-1);
      margin-bottom: var(--space-6);
      border-bottom: 1px solid var(--color-border-primary);
      overflow-x: auto;
      padding-bottom: 1px;
    }

    .tab-btn {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      transition: all var(--transition-fast);
      white-space: nowrap;
    }

    .tab-btn:hover {
      color: var(--color-primary);
    }

    .tab-btn.active {
      color: var(--color-primary);
      border-bottom-color: var(--color-primary);
    }

    .tab-count {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      padding: var(--space-1) var(--space-2);
      background: var(--color-bg-tertiary);
      border-radius: var(--radius-full);
    }

    .tab-btn.active .tab-count {
      background: var(--color-primary);
      color: white;
    }

    .loading-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: var(--space-4);
    }

    .auctions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: var(--space-4);
    }
  `]
})
export class MyAuctionsComponent implements OnInit {
  private auctionService = inject(AuctionService);

  loading = signal(false);
  error = signal<string | null>(null);
  activeTab = signal<'all' | 'open' | 'closed' | 'finished'>('all');

  tabs = [
    { id: 'all' as const, label: 'All', count: computed(() => this.auctionService.myAuctions().length) },
    { id: 'open' as const, label: 'Open', count: computed(() => this.auctionService.myAuctions().filter(a => a.status === AuctionStatus.Open).length) },
    { id: 'closed' as const, label: 'Closed', count: computed(() => this.auctionService.myAuctions().filter(a => a.status === AuctionStatus.Closed).length) },
    { id: 'finished' as const, label: 'Finished', count: computed(() => this.auctionService.myAuctions().filter(a => a.status === AuctionStatus.Finished).length) }
  ];

  filteredAuctions = computed(() => {
    const auctions = this.auctionService.myAuctions();
    const tab = this.activeTab();
    if (tab === 'all') return auctions;
    return auctions.filter(a => a.status === tab);
  });

  emptyStateTitle = computed(() => {
    const titles: Record<string, string> = {
      all: 'No auctions yet',
      open: 'No open auctions',
      closed: 'No closed auctions',
      finished: 'No finished auctions'
    };
    return titles[this.activeTab()];
  });

  emptyStateDescription = computed(() => {
    const descriptions: Record<string, string> = {
      all: 'Create your first auction to get started',
      open: 'Your auctions that are currently accepting bids will appear here',
      closed: 'Auctions that have ended but not yet finalized',
      finished: 'Completed auctions with winners will appear here'
    };
    return descriptions[this.activeTab()];
  });

  ngOnInit(): void {
    this.loadAuctions();
  }

  loadAuctions(): void {
    this.loading.set(true);
    this.auctionService.getAuctions({ pageSize: 100 }).subscribe({
      next: () => this.loading.set(false),
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  setActiveTab(tab: 'all' | 'open' | 'closed' | 'finished'): void {
    this.activeTab.set(tab);
  }

  retry(): void {
    this.loadAuctions();
  }
}