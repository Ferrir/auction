import { Component, inject, signal, computed, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auction, AuctionStatus, AUCTION_STATUS_LABELS, Money } from '../../../../core/models';
import { AuctionService } from '../../../../core/services/auction.service';
import { BidService } from '../../../../core/services/bid.service';
import { SignalRService } from '../../../../core/services/signalr.service';
import { CurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { TimeRemainingPipe } from '../../../../shared/pipes/time-remaining.pipe';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { BidFormComponent } from '../bid-form/bid-form.component';
import { AuctionCardComponent } from '../auction-card/auction-card.component';
import { MoneyUtils } from '../../../../core/models/money.model';

@Component({
  selector: 'app-auction-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CurrencyPipe,
    TimeRemainingPipe,
    LoadingSpinnerComponent,
    ErrorDisplayComponent,
    EmptyStateComponent,
    BidFormComponent,
    AuctionCardComponent
  ],
  template: `
    @if (loading()) {
      <app-loading-spinner [show]="true" message="Loading auction..." />
    } @else if (auction(); as auction) {
      <div class="auction-detail">
        <div class="detail-header">
          <div class="breadcrumb">
            <a routerLink="/auctions" class="breadcrumb-link">Auctions</a>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">{{ auction.title }}</span>
          </div>

          <div class="header-content">
            <h1 class="auction-title">{{ auction.title }}</h1>
            <div class="header-meta">
              <span class="status-badge" [class]="statusClass()">{{ statusLabel() }}</span>
              @if (isEndingSoon()) {
                <span class="ending-badge">Ends in {{ auction.endTime | timeRemaining }}</span>
              }
            </div>
          </div>
        </div>

        <div class="detail-grid">
          <div class="main-content">
            @if (auction.imageUrl) {
              <div class="auction-image">
                <img [src]="auction.imageUrl" [alt]="auction.title">
              </div>
            }

            <div class="auction-info">
              @if (auction.description) {
                <section class="info-section">
                  <h2>Description</h2>
                  <p class="description">{{ auction.description }}</p>
                </section>
              }

              <section class="info-section">
                <h2>Auction Details</h2>
                <dl class="details-list">
                  <div class="detail-row">
                    <dt>Starting Price</dt>
                    <dd>{{ auction.startingPrice | currency }}</dd>
                  </div>
                  <div class="detail-row">
                    <dt>Current Price</dt>
                    <dd class="current-price">{{ auction.currentPrice | currency }}</dd>
                  </div>
                  @if (auction.reservePrice) {
                    <div class="detail-row" [class.reserve-met]="reserveMet()">
                      <dt>Reserve Price</dt>
                      <dd>{{ auction.reservePrice | currency }}</dd>
                      <dd class="reserve-status">
                        {{ reserveMet() ? '✓ Reserve met' : '✗ Reserve not met' }}
                      </dd>
                    </div>
                  }
                  <div class="detail-row">
                    <dt>Minimum Increment</dt>
                    <dd>{{ auction.minBidIncrement | currency }}</dd>
                  </div>
                  <div class="detail-row">
                    <dt>Next Minimum Bid</dt>
                    <dd class="next-bid">{{ nextMinimumBid() | currency }}</dd>
                  </div>
                  <div class="detail-row">
                    <dt>Start Time</dt>
                    <dd>{{ auction.startTime | date:'medium' }}</dd>
                  </div>
                  <div class="detail-row">
                    <dt>End Time</dt>
                    <dd>{{ auction.endTime | date:'medium' }}</dd>
                  </div>
                  <div class="detail-row">
                    <dt>Time Remaining</dt>
                    <dd class="time-remaining">{{ auction.endTime | timeRemaining }}</dd>
                  </div>
                </dl>
              </section>

              <app-bid-form
                [auction]="auction"
                (bidPlaced)="onBidPlaced()"
                (error)="onBidError($event)"
              />
            </div>
          </div>

          <aside class="sidebar">
            <section class="sidebar-section">
              <h3>Bid History</h3>
              @if (bidHistoryLoading()) {
                <app-loading-spinner [inline]="true" message="Loading bids..." />
              } @else if (bidHistory().length > 0) {
                <div class="bid-history">
                  @for (bid of bidHistory(); track bid.id) {
                    <article class="bid-item" [class.current-leader]="isCurrentLeader(bid)">
                      <div class="bid-info">
                        <div class="bidder">
                          <span class="bidder-name">{{ getBidderName(bid) }}</span>
                          @if (isCurrentLeader(bid)) {
                            <span class="leader-badge">Leading</span>
                          }
                        </div>
                        <span class="bid-time">{{ bid.placedAt | date:'short' }}</span>
                      </div>
                      <div class="bid-amount">{{ bid.amount | currency }}</div>
                    </article>
                  }
                </div>
              } @else {
                <app-empty-state
                  title="No bids yet"
                  description="Be the first to place a bid on this auction!"
                  iconViewBox="0 0 24 24"
                >
                  <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </app-empty-state>
              }
            </section>

            <section class="sidebar-section">
              <h3>Auction Status</h3>
              <div class="status-info">
                <div class="status-item">
                  <span class="status-label">Status</span>
                  <span class="status-value" [class]="statusClass()">{{ statusLabel() }}</span>
                </div>
                <div class="status-item">
                  <span class="status-label">Total Bids</span>
                  <span class="status-value">{{ bidCount() }}</span>
                </div>
                <div class="status-item">
                  <span class="status-label">Version</span>
                  <span class="status-value">{{ auction.version }}</span>
                </div>
              </div>
            </section>

            @if (auction.status === AuctionStatus.Open) {
              <section class="sidebar-section">
                <h3>Quick Actions</h3>
                <div class="quick-actions">
                  <button class="action-btn" (click)="shareAuction()">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="18" cy="5" r="3"></circle>
                      <circle cx="6" cy="12" r="3"></circle>
                      <circle cx="18" cy="19" r="3"></circle>
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                    </svg>
                    Share
                  </button>
                  <button class="action-btn" (click)="watchAuction()">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></path>
                    </svg>
                    Watch
                  </button>
                </div>
              </section>
            }
          </aside>
        </div>
      </div>
    } @else {
      <app-error-display
        [error]="'Auction not found'"
        [title]="'Not Found'"
        [showRetry]="true"
        (retry)="retry()"
      />
    }
  `,
  styles: [`
    .auction-detail {
      padding: var(--space-6);
    }

    .detail-header {
      margin-bottom: var(--space-6);
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-4);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .breadcrumb-link {
      color: var(--color-text-link);
    }

    .breadcrumb-link:hover {
      color: var(--color-text-link-hover);
    }

    .breadcrumb-separator {
      color: var(--color-text-tertiary);
    }

    .breadcrumb-current {
      color: var(--color-text-primary);
      font-weight: var(--font-weight-medium);
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .auction-title {
      margin: 0;
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
      color: var(--color-text-primary);
      line-height: var(--line-height-tight);
    }

    .header-meta {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--space-2);
    }

    .status-badge {
      padding: var(--space-1) var(--space-3);
      font-size: var(--font-size-sm);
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

    .ending-badge {
      padding: var(--space-1) var(--space-3);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      background: var(--color-error-600);
      color: white;
      border-radius: var(--radius-full);
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.8; }
    }

    .detail-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-6);
    }

    @media (min-width: 1024px) {
      .detail-grid {
        grid-template-columns: 1fr 320px;
      }
    }

    .main-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .auction-image {
      border-radius: var(--radius-xl);
      overflow: hidden;
      aspect-ratio: 16/9;
      background: var(--color-bg-tertiary);
    }

    .auction-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .info-section {
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      padding: var(--space-6);
    }

    .info-section h2 {
      margin: 0 0 var(--space-4);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--color-border-primary);
    }

    .description {
      margin: 0;
      line-height: var(--line-height-relaxed);
      color: var(--color-text-secondary);
    }

    .details-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: var(--space-4);
      margin: 0;
    }

    .detail-row {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .detail-row dt {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
    }

    .detail-row dd {
      margin: 0;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
    }

    .current-price {
      color: var(--color-primary);
      font-size: var(--font-size-xl);
    }

    .next-bid {
      color: var(--color-success-600);
      font-size: var(--font-size-lg);
    }

    .reserve-status {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-warning-600);
    }

    .detail-row.reserve-met .reserve-status {
      color: var(--color-success-600);
    }

    .time-remaining {
      font-family: var(--font-family-mono);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-primary);
    }

    .sidebar {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .sidebar-section {
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
    }

    .sidebar-section h3 {
      margin: 0 0 var(--space-4);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
    }

    .bid-history {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-height: 400px;
      overflow-y: auto;
    }

    .bid-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-3);
      background: var(--color-bg-secondary);
      border-radius: var(--radius-md);
      transition: background-color var(--transition-fast);
    }

    .bid-item.current-leader {
      background: var(--color-success-50);
      border: 1px solid var(--color-success-200);
    }

    .bid-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .bidder {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .bidder-name {
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .leader-badge {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      padding: var(--space-1) var(--space-2);
      background: var(--color-success-100);
      color: var(--color-success-700);
      border-radius: var(--radius-full);
    }

    .bid-time {
      font-size: var(--font-size-xs);
      color: var(--color-text-tertiary);
    }

    .bid-amount {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      color: var(--color-primary);
    }

    .status-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .status-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .status-label {
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .status-value {
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .status-value.status-open { color: var(--color-success-600); }
    .status-value.status-closed { color: var(--color-warning-600); }
    .status-value.status-finished { color: var(--color-neutral-600); }

    .quick-actions {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .action-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      width: 100%;
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
    }

    .action-btn:hover {
      background: var(--color-bg-tertiary);
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
  `]
})
export class AuctionDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auctionService = inject(AuctionService);
  private bidService = inject(BidService);
  private signalR = inject(SignalRService);

  auctionId = signal<string>('');
  auction = signal<Auction | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  bidHistory = signal<any[]>([]);
  bidHistoryLoading = signal(false);
  bidCount = signal(0);

  // Computed
  statusLabel = computed(() => this.auction() ? AUCTION_STATUS_LABELS[this.auction()!.status]?.label || this.auction()!.status : '');
  statusClass = computed(() => this.auction() ? AUCTION_STATUS_LABELS[this.auction()!.status]?.class || '' : '');
  reserveMet = computed(() => {
    const a = this.auction();
    if (!a || !a.reservePrice) return true;
    return a.currentPrice.amount >= a.reservePrice.amount;
  });
  nextMinimumBid = computed(() => {
    const a = this.auction();
    if (!a) return MoneyUtils.zero();
    return MoneyUtils.add(a.currentPrice, a.minBidIncrement);
  });
  isEndingSoon = computed(() => {
    const a = this.auction();
    if (!a) return false;
    const diff = new Date(a.endTime).getTime() - Date.now();
    return diff > 0 && diff < 30 * 60 * 1000;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.auctionId.set(id);
        this.loadAuction(id);
        this.setupRealTime(id);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.auctionId()) {
      this.signalR.leaveAuctionGroup(this.auctionId());
    }
  }

  private loadAuction(id: string): void {
    this.loading.set(true);
    this.auctionService.getAuction(id).subscribe({
      next: (auction) => {
        this.auction.set(auction);
        this.loading.set(false);
        this.loadBidHistory(id);
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  private loadBidHistory(auctionId: string): void {
    this.bidHistoryLoading.set(true);
    this.bidService.getBidHistory(auctionId, { pageSize: 20 }).subscribe({
      next: (response) => {
        this.bidHistory.set(response.items);
        this.bidCount.set(response.totalCount);
        this.bidHistoryLoading.set(false);
      },
      error: () => {
        this.bidHistoryLoading.set(false);
      }
    });
  }

  private setupRealTime(auctionId: string): void {
    this.signalR.joinAuctionGroup(auctionId);

    // Listen for real-time bid updates
    effect(() => {
      const bidUpdate = this.signalR.getBidUpdate(auctionId);
      if (bidUpdate) {
        this.handleBidUpdate(bidUpdate);
      }
    });

    // Listen for auction updates
    effect(() => {
      const auctionUpdate = this.signalR.getAuctionUpdate(auctionId);
      if (auctionUpdate) {
        this.auction.update(current => current ? { ...current, ...auctionUpdate.auction } : null);
      }
    });

    // Listen for status changes
    effect(() => {
      const statusUpdate = this.signalR.getStatusUpdate(auctionId);
      if (statusUpdate) {
        this.auction.update(current => current ? { ...current, status: statusUpdate.status, winnerId: statusUpdate.winnerId } : null);
      }
    });
  }

  private handleBidUpdate(update: any): void {
    // Add new bid to history
    this.bidHistory.update(history => [update.bid, ...history.slice(0, 19)]);
    this.bidCount.update(count => count + 1);

    // Update auction current price
    this.auction.update(current => current ? {
      ...current,
      currentPrice: update.currentPrice,
      version: update.version
    } : null);
  }

  onBidPlaced(): void {
    // Reload auction to get updated data
    this.loadAuction(this.auctionId());
  }

  onBidError(error: string): void {
    this.error.set(error);
    setTimeout(() => this.error.set(null), 5000);
  }

  retry(): void {
    if (this.auctionId()) {
      this.loadAuction(this.auctionId());
    }
  }

  getBidderName(bid: any): string {
    // In real app, this would come from user service
    return `Bidder ${bid.bidderId.slice(0, 8)}`;
  }

  isCurrentLeader(bid: any): boolean {
    const currentBid = this.bidService.getCachedCurrentBid(this.auctionId());
    return currentBid?.currentBidderId === bid.bidderId;
  }

  shareAuction(): void {
    if (navigator.share) {
      navigator.share({
        title: this.auction()?.title,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      // Show toast notification
    }
  }

  watchAuction(): void {
    // Add to watchlist
    console.log('Watch auction', this.auctionId());
  }
}