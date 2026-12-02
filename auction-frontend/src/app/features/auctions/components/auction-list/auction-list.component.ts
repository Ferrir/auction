import { Component, inject, signal, computed, effect, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auction, AuctionStatus, AUCTION_STATUS_LABELS, AuctionListParams } from '../../../../core/models';
import { AuctionService } from '../../../../core/services/auction.service';
import { CurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { AuctionCardComponent } from '../auction-card/auction-card.component';

@Component({
  selector: 'app-auction-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    CurrencyPipe,
    LoadingSpinnerComponent,
    ErrorDisplayComponent,
    EmptyStateComponent,
    AuctionCardComponent
  ],
  template: `
    <div class="auction-list-page">
      <header class="page-header">
        <div class="header-content">
          <h1>Auctions</h1>
          <p class="page-description">Discover and bid on live auctions</p>
        </div>
        <a routerLink="/auctions/create" class="btn btn-primary">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create Auction
        </a>
      </header>

      <div class="filters-bar">
        <div class="search-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="search"
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearchChange($event)"
            placeholder="Search auctions..."
            class="search-input"
            aria-label="Search auctions"
          >
        </div>

        <div class="filter-group">
          <select
            [(ngModel)]="selectedStatus"
            (ngModelChange)="onFilterChange()"
            class="filter-select"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            @for (status of statusOptions; track status.value) {
              <option [value]="status.value">{{ status.label }}</option>
            }
          </select>

          <select
            [(ngModel)]="sortBy"
            (ngModelChange)="onFilterChange()"
            class="filter-select"
            aria-label="Sort by"
          >
            <option value="createdAt">Newest First</option>
            <option value="endTime">Ending Soon</option>
            <option value="currentPrice">Price: High to Low</option>
            <option value="startTime">Starting Soon</option>
          </select>
        </div>
      </div>

      @if (loading()) {
        <div class="loading-grid">
          @for (i of [1,2,3,4,5,6]; track i) {
            <app-loading-spinner [inline]="true" />
          }
        </div>
      } @else if (auctions().length > 0) {
        <div class="auctions-grid">
          @for (auction of auctions(); track auction.id) {
            <app-auction-card [auction]="auction" />
          }
        </div>

        @if (pagination().totalPages > 1) {
          <nav class="pagination" aria-label="Pagination">
            <button
              class="page-btn"
              (click)="goToPage(pagination().page - 1)"
              [disabled]="pagination().page === 1"
              aria-label="Previous page"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            <div class="page-numbers">
              @for (page of pageNumbers(); track page) {
                <button
                  class="page-btn page-number"
                  [class.active]="page === pagination().page"
                  (click)="goToPage(page)"
                  [attr.aria-label]="'Page ' + page"
                  [attr.aria-current]="page === pagination().page ? 'page' : null"
                >
                  {{ page }}
                </button>
              }
            </div>

            <button
              class="page-btn"
              (click)="goToPage(pagination().page + 1)"
              [disabled]="pagination().page === pagination().totalPages"
              aria-label="Next page"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </nav>
        }
      } @else {
        <app-empty-state
          title="No auctions found"
          [description]="emptyStateDescription()"
          iconViewBox="0 0 24 24"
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
    .auction-list-page {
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

    .header-content h1 {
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
      transition: all var(--transition-fast);
      border: none;
      cursor: pointer;
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover {
      background-color: var(--color-primary-hover);
    }

    .filters-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
      padding: var(--space-4);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      flex-wrap: wrap;
    }

    .search-box {
      position: relative;
      flex: 1;
      min-width: 280px;
      max-width: 400px;
    }

    .search-box svg {
      position: absolute;
      left: var(--space-3);
      top: 50%;
      transform: translateY(-50%);
      color: var(--color-text-tertiary);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      padding: var(--space-2) var(--space-3) var(--space-2) var(--space-10);
      font-size: var(--font-size-sm);
      color: var(--color-text-primary);
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .search-input:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-primary-light);
    }

    .filter-group {
      display: flex;
      gap: var(--space-3);
    }

    .filter-select {
      padding: var(--space-2) var(--space-8) var(--space-2) var(--space-3);
      font-size: var(--font-size-sm);
      color: var(--color-text-primary);
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right var(--space-3) center;
      transition: border-color var(--transition-fast);
    }

    .filter-select:focus {
      outline: none;
      border-color: var(--color-border-focus);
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

    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      margin-top: var(--space-8);
    }

    .page-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 40px;
      height: 40px;
      padding: 0 var(--space-3);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
    }

    .page-btn:hover:not(:disabled) {
      background: var(--color-bg-secondary);
      border-color: var(--color-primary);
      color: var(--color-primary);
    }

    .page-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .page-number {
      min-width: 40px;
    }

    .page-number.active {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: white;
    }

    .page-numbers {
      display: flex;
      gap: var(--space-1);
    }
  `]
})
export class AuctionListComponent implements OnInit {
  private auctionService = inject(AuctionService);

  // State
  searchQuery = signal('');
  selectedStatus = signal<AuctionStatus | ''>('');
  sortBy = signal<'createdAt' | 'endTime' | 'currentPrice' | 'startTime'>('createdAt');
  currentPage = signal(1);

  // Computed from service
  auctions = this.auctionService.auctions;
  loading = this.auctionService.loading;
  error = this.auctionService.error;
  pagination = this.auctionService.pagination;

  statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: AuctionStatus.Open, label: 'Open' },
    { value: AuctionStatus.Scheduled, label: 'Scheduled' },
    { value: AuctionStatus.Closed, label: 'Closed' },
    { value: AuctionStatus.Finished, label: 'Finished' }
  ];

  pageNumbers = computed(() => {
    const total = this.pagination().totalPages;
    const current = this.pagination().page;
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1); // ellipsis
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
        pages.push(i);
      }
      if (current < total - 2) pages.push(-1);
      pages.push(total);
    }
    return pages;
  });

  emptyStateDescription = computed(() => {
    if (this.searchQuery()) return `No auctions found for "${this.searchQuery()}"`;
    if (this.selectedStatus()) return `No ${this.selectedStatus().toLowerCase()} auctions found`;
    return 'No auctions available at the moment';
  });

  ngOnInit(): void {
    this.loadAuctions();
  }

  loadAuctions(): void {
    const params: AuctionListParams = {
      page: this.currentPage(),
      pageSize: 20,
      status: this.selectedStatus() || undefined,
      search: this.searchQuery() || undefined,
      sortBy: this.sortBy(),
      sortOrder: this.sortBy() === 'currentPrice' ? 'desc' : 'asc'
    };

    this.auctionService.getAuctions(params).subscribe();
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
    this.currentPage.set(1);
    this.loadAuctions();
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadAuctions();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.pagination().totalPages) {
      this.currentPage.set(page);
      this.loadAuctions();
    }
  }

  retry(): void {
    this.loadAuctions();
  }
}