import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auction, Bid, BidStatus, BID_STATUS_LABELS, AuctionStatus } from '../../../core/models';
import { AuctionService } from '../../../core/services/auction.service';
import { BidService } from '../../../core/services/bid.service';
import { CurrencyPipe } from '../../../shared/pipes/currency.pipe';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../shared/components/error-display/error-display.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-my-bids',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CurrencyPipe,
    LoadingSpinnerComponent,
    ErrorDisplayComponent,
    EmptyStateComponent
  ],
  template: `
    <div class="my-bids-page">
      <header class="page-header">
        <div>
          <h1>My Bids</h1>
          <p class="page-description">Track your bidding activity across all auctions</p>
        </div>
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
        <div class="loading-table">
          @for (i of [1,2,3,4,5]; track i) {
            <div class="loading-row"></div>
          }
        </div>
      } @else if (filteredBids().length > 0) {
        <div class="bids-table-container">
          <table class="bids-table">
            <thead>
              <tr>
                <th>Auction</th>
                <th>Your Bid</th>
                <th>Current Price</th>
                <th>Status</th>
                <th>Placed At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (bid of filteredBids(); track bid.id) {
                <tr>
                  <td>
                    <div class="auction-info">
                      <a [routerLink]="['/auctions', bid.auctionId]" class="auction-link">
                        {{ getAuctionTitle(bid.auctionId) }}
                      </a>
                      <span class="auction-status" [class]="getAuctionStatusClass(bid.auctionId)">
                        {{ getAuctionStatus(bid.auctionId) }}
                      </span>
                    </div>
                  </td>
                  <td class="bid-amount">{{ bid.amount | currency }}</td>
                  <td class="current-price">{{ getCurrentPrice(bid.auctionId) | currency }}</td>
                  <td>
                    <span class="status-badge" [class]="statusClass(bid.status)">
                      {{ statusLabel(bid.status) }}
                    </span>
                  </td>
                  <td class="bid-time">{{ bid.placedAt | date:'short' }}</td>
                  <td>
                    @if (canBidMore(bid)) {
                      <a [routerLink]="['/auctions', bid.auctionId]" class="btn btn-sm btn-primary">
                        Bid Again
                      </a>
                    } @else if (bid.status === BidStatus.Accepted || bid.status === BidStatus.Outbid) {
                      <a [routerLink]="['/auctions', bid.auctionId]" class="btn btn-sm btn-secondary">
                        View
                      </a>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-empty-state
          [title]="emptyStateTitle()"
          [description]="emptyStateDescription()"
          [iconViewBox]="'0 0 24 24'"
          [centered]="true"
        >
          <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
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
    .my-bids-page {
      padding: var(--space-6);
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      margin-bottom: var(--space-6);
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

    .loading-table {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .loading-row {
      height: 60px;
      background: linear-gradient(90deg, var(--color-bg-tertiary) 25%, var(--color-bg-secondary) 50%, var(--color-bg-tertiary) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: var(--radius-md);
    }

    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    .bids-table-container {
      overflow-x: auto;
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
    }

    .bids-table {
      width: 100%;
      border-collapse: collapse;
    }

    .bids-table th,
    .bids-table td {
      padding: var(--space-4);
      text-align: left;
      border-bottom: 1px solid var(--color-border-primary);
    }

    .bids-table th {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-secondary);
      background: var(--color-bg-secondary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .bids-table tbody tr:last-child td {
      border-bottom: none;
    }

    .bids-table tbody tr:hover td {
      background: var(--color-bg-secondary);
    }

    .auction-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .auction-link {
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .auction-link:hover {
      color: var(--color-primary);
    }

    .auction-status {
      font-size: var(--font-size-xs);
      color: var(--color-text-tertiary);
    }

    .bid-amount {
      font-weight: var(--font-weight-bold);
      color: var(--color-primary);
    }

    .current-price {
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .bid-time {
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
      white-space: nowrap;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      padding: var(--space-1) var(--space-2);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .status-pending { background: var(--color-warning-100); color: var(--color-warning-700); }
    .status-accepted { background: var(--color-success-100); color: var(--color-success-700); }
    .status-rejected { background: var(--color-error-100); color: var(--color-error-700); }
    .status-outbid { background: var(--color-primary-light); color: var(--color-primary-text); }
    .status-won { background: var(--color-success-100); color: var(--color-success-700); }
    .status-lost { background: var(--color-neutral-200); color: var(--color-neutral-700); }
    .status-cancelled { background: var(--color-neutral-200); color: var(--color-neutral-700); }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-3);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius-md);
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
    }

    .btn-sm {
      padding: var(--space-1) var(--space-3);
      font-size: var(--font-size-xs);
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover {
      background-color: var(--color-primary-hover);
    }

    .btn-secondary {
      background-color: var(--color-bg-secondary);
      color: var(--color-text-primary);
      border: 1px solid var(--color-border-primary);
    }

    .btn-secondary:hover {
      background-color: var(--color-bg-tertiary);
    }
  `]
})
export class MyBidsComponent implements OnInit {
  private auctionService = inject(AuctionService);
  private bidService = inject(BidService);

  loading = signal(false);
  error = signal<string | null>(null);
  activeTab = signal<'all' | 'active' | 'won' | 'lost'>('all');

  tabs = [
    { id: 'all' as const, label: 'All', count: computed(() => 0) },
    { id: 'active' as const, label: 'Active', count: computed(() => 0) },
    { id: 'won' as const, label: 'Won', count: computed(() => 0) },
    { id: 'lost' as const, label: 'Lost', count: computed(() => 0) }
  ];

  // In a real app, this would come from a user bids service
  // For now, we'll use bid history from auctions
  allBids = signal<Bid[]>([]);
  auctionMap = signal<Map<string, Auction>>(new Map());

  filteredBids = computed(() => {
    const bids = this.allBids();
    const tab = this.activeTab();

    if (tab === 'all') return bids;

    return bids.filter(bid => {
      const auction = this.auctionMap().get(bid.auctionId);
      if (!auction) return false;

      switch (tab) {
        case 'active':
          return bid.status === BidStatus.Accepted || bid.status === BidStatus.Outbid;
        case 'won':
          return bid.status === BidStatus.Won || (auction.status === AuctionStatus.Finished && auction.winnerId === this.auctionService['authService']?.user()?.id);
        case 'lost':
          return bid.status === BidStatus.Lost || bid.status === BidStatus.Outbid || bid.status === BidStatus.Rejected;
        default:
          return true;
      }
    });
  });

  emptyStateTitle = computed(() => {
    const titles: Record<string, string> = {
      all: 'No bids placed yet',
      active: 'No active bids',
      won: 'No won auctions yet',
      lost: 'No lost bids'
    };
    return titles[this.activeTab()];
  });

  emptyStateDescription = computed(() => {
    const descriptions: Record<string, string> = {
      all: 'Start bidding on auctions to see your activity here',
      active: 'Your current winning bids will appear here',
      won: 'Auctions you\'ve won will appear here',
      lost: 'Outbid or rejected bids will appear here'
    };
    return descriptions[this.activeTab()];
  });

  ngOnInit(): void {
    this.loadBids();
  }

  loadBids(): void {
    this.loading.set(true);
    // In real app, call a dedicated user bids endpoint
    // For now, we'll load from auctions the user has bid on
    this.auctionService.getAuctions({ pageSize: 100 }).subscribe({
      next: () => {
        // Load bid history for each auction
        const auctions = this.auctionService.auctions();
        const userId = this.auctionService['authService']?.user()?.id;

        if (userId) {
          // In real implementation, use a dedicated endpoint
          // This is simplified for demo
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  setActiveTab(tab: 'all' | 'active' | 'won' | 'lost'): void {
    this.activeTab.set(tab);
  }

  retry(): void {
    this.loadBids();
  }

  getAuctionTitle(auctionId: string): string {
    return this.auctionMap().get(auctionId)?.title || 'Loading...';
  }

  getAuctionStatus(auctionId: string): string {
    const auction = this.auctionMap().get(auctionId);
    return auction ? auction.status : '';
  }

  getAuctionStatusClass(auctionId: string): string {
    const auction = this.auctionMap().get(auctionId);
    return auction ? `status-${auction.status.toLowerCase()}` : '';
  }

  getCurrentPrice(auctionId: string): { amount: number; currency: string } {
    return this.auctionMap().get(auctionId)?.currentPrice || { amount: 0, currency: 'BRL' };
  }

  statusLabel(status: BidStatus): string {
    return BID_STATUS_LABELS[status]?.label || status;
  }

  statusClass(status: BidStatus): string {
    return BID_STATUS_LABELS[status]?.class || '';
  }

  canBidMore(bid: Bid): boolean {
    const auction = this.auctionMap().get(bid.auctionId);
    if (!auction) return false;
    return auction.status === AuctionStatus.Open && bid.status !== BidStatus.Won;
  }
}