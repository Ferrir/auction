import { Component, input, output, signal, computed, inject, effect, OnDestroy } from '@angular/core';
import { CommonModule, FormsModule } from '@angular/common';
import { Auction, Money, BidValidationResult } from '../../../../core/models';
import { AuctionService } from '../../../../core/services/auction.service';
import { BidService } from '../../../../core/services/bid.service';
import { CurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { MoneyUtils } from '../../../../core/models/money.model';

@Component({
  selector: 'app-bid-form',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, LoadingSpinnerComponent, ErrorDisplayComponent],
  template: `
    <div class="bid-form" [class.disabled]="!canBid().canBid || isPlacingBid()">
      <div class="form-header">
        <h3>Place Your Bid</h3>
        <span class="current-price" [class.leading]="isCurrentLeader()">
          Current: {{ auction().currentPrice | currency }}
          @if (isCurrentLeader()) {
            <span class="leading-badge">You're winning</span>
          }
        </span>
      </div>

      @if (!canBid().canBid) {
        <div class="bid-blocked">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
          </svg>
          <p>{{ canBid().reason }}</p>
        </div>
      } @else {
        <div class="form-field">
          <label for="bidAmount" class="field-label">Your Bid</label>
          <div class="input-wrapper">
            <span class="currency-symbol">R$</span>
            <input
              #bidInput
              type="number"
              id="bidAmount"
              class="bid-input"
              [value]="bidAmount()"
              (input)="onBidInput($event)"
              (blur)="onBidBlur()"
              [min]="minBidAmount()"
              [step]="stepAmount()"
              [disabled]="isPlacingBid()"
              placeholder="Enter amount"
              autocomplete="off"
              aria-describedby="bidHelp"
            >
          </div>
          <div class="field-help" id="bidHelp">
            @if (validation().minimumAmount && !isValidBid()) {
              <span class="help-error">Minimum bid: {{ validation().minimumAmount | currency }}</span>
            } @else if (isValidBid()) {
              <span class="help-success">✓ Valid bid</span>
            } @else {
              <span>Minimum bid: {{ validation().minimumAmount | currency }}</span>
            }
          </div>
        </div>

        @if (quickBidAmounts().length > 0) {
          <div class="quick-bids">
            <span class="quick-bids-label">Quick bids:</span>
            <div class="quick-bid-buttons">
              @for (amount of quickBidAmounts(); track amount) {
                <button
                  type="button"
                  class="quick-bid-btn"
                  [class.active]="bidAmount() === amount"
                  (click)="setBidAmount(amount)"
                  [disabled]="isPlacingBid()"
                >
                  {{ amount | currency }}
                </button>
              }
            </div>
          </div>
        }

        <div class="form-actions">
          <button
            type="button"
            class="btn btn-primary btn-lg"
            (click)="placeBid()"
            [disabled]="!isValidBid() || isPlacingBid()"
            [app-loading-spinner]="{ show: isPlacingBid(), inline: true, size: 20 }"
          >
            <span class="btn-text">Place Bid</span>
          </button>
        </div>

        @if (validation().errorMessage) {
          <app-error-display
            [error]="validation().errorMessage"
            [inline]="true"
            [dismissible]="false"
          />
        }
      }

      @if (lastError()) {
        <app-error-display
          [error]="lastError()"
          [inline]="true"
          [showRetry]="true"
          (retry)="clearError()"
        />
      }
    </div>
  `,
  styles: [`
    .bid-form {
      padding: var(--space-6);
      background: var(--color-bg-secondary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
    }

    .bid-form.disabled {
      opacity: 0.7;
      pointer-events: none;
    }

    .form-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-4);
    }

    .form-header h3 {
      margin: 0;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
    }

    .current-price {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
    }

    .current-price.leading {
      color: var(--color-success-600);
    }

    .leading-badge {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      padding: var(--space-1) var(--space-2);
      background: var(--color-success-100);
      color: var(--color-success-700);
      border-radius: var(--radius-full);
    }

    .bid-blocked {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-4);
      background: var(--color-warning-50);
      border: 1px solid var(--color-warning-200);
      border-radius: var(--radius-md);
      color: var(--color-warning-700);
      text-align: center;
    }

    .form-field {
      margin-bottom: var(--space-4);
    }

    .field-label {
      display: block;
      margin-bottom: var(--space-1);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .currency-symbol {
      position: absolute;
      left: var(--space-3);
      color: var(--color-text-tertiary);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-medium);
    }

    .bid-input {
      width: 100%;
      padding: var(--space-3) var(--space-3) var(--space-3) var(--space-10);
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
      background: var(--color-bg-primary);
      border: 2px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .bid-input:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-primary-light);
    }

    .bid-input:disabled {
      background: var(--color-bg-tertiary);
      color: var(--color-text-tertiary);
    }

    .bid-input::placeholder {
      color: var(--color-text-tertiary);
    }

    .field-help {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-1);
      font-size: var(--font-size-sm);
    }

    .help-error {
      color: var(--color-error-600);
    }

    .help-success {
      color: var(--color-success-600);
    }

    .quick-bids {
      margin-bottom: var(--space-4);
    }

    .quick-bids-label {
      display: block;
      margin-bottom: var(--space-2);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .quick-bid-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .quick-bid-btn {
      padding: var(--space-2) var(--space-3);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
    }

    .quick-bid-btn:hover:not(:disabled) {
      border-color: var(--color-primary);
      color: var(--color-primary);
    }

    .quick-bid-btn.active {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: white;
    }

    .quick-bid-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .form-actions {
      margin-top: var(--space-2);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      width: 100%;
      padding: var(--space-4) var(--space-6);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
    }

    .btn-lg {
      padding: var(--space-4) var(--space-6);
      font-size: var(--font-size-lg);
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
      border: none;
    }

    .btn-primary:hover:not(:disabled) {
      background-color: var(--color-primary-hover);
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class BidFormComponent implements OnDestroy {
  private auctionService = inject(AuctionService);
  private bidService = inject(BidService);

  auction = input.required<Auction>();

  // Outputs
  bidPlaced = output<void>();
  error = output<string>();

  // Local state
  bidAmount = signal<number>(0);
  lastError = signal<string | null>(null);

  // Computed
  canBid = computed(() => this.auctionService.canUserBid(this.auction()));
  validation = computed(() => {
    const amount = MoneyUtils.create(this.bidAmount());
    return this.bidService.validateBid(this.auction().id, amount);
  });
  isValidBid = computed(() => this.validation().isValid && this.bidAmount() > 0);
  isPlacingBid = computed(() => this.bidService.isPlacingBid(this.auction().id));
  isCurrentLeader = computed(() => {
    const currentBid = this.bidService.getCachedCurrentBid(this.auction().id);
    const user = this.auctionService['authService']?.user(); // Access private for demo
    return currentBid?.currentBidderId === user?.id;
  });

  minBidAmount = computed(() => {
    const validation = this.validation();
    return validation.minimumAmount?.amount || 0;
  });

  stepAmount = computed(() => {
    return this.auction().minBidIncrement.amount;
  });

  quickBidAmounts = computed(() => {
    const currentPrice = this.auction().currentPrice.amount;
    const increment = this.auction().minBidIncrement.amount;
    const amounts = [];
    for (let i = 1; i <= 5; i++) {
      amounts.push(currentPrice + increment * i);
    }
    return amounts;
  });

  constructor() {
    // Initialize bid amount to minimum
    effect(() => {
      const min = this.minBidAmount();
      if (min > 0 && this.bidAmount() < min) {
        this.bidAmount.set(min);
      }
    });
  }

  onBidInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = parseFloat(input.value);
    if (!isNaN(value)) {
      this.bidAmount.set(value);
    }
  }

  onBidBlur(): void {
    const min = this.minBidAmount();
    if (this.bidAmount() < min) {
      this.bidAmount.set(min);
    }
  }

  setBidAmount(amount: number): void {
    this.bidAmount.set(amount);
  }

  async placeBid(): Promise<void> {
    if (!this.isValidBid()) return;

    const amount = MoneyUtils.create(this.bidAmount());

    try {
      const response = await this.bidService.placeBidWithRetry(
        this.auction().id,
        amount
      ).toPromise();

      if (response?.success) {
        this.bidPlaced.emit();
        this.lastError.set(null);
      } else if (response?.error) {
        this.lastError.set(response.error);
        this.error.emit(response.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to place bid';
      this.lastError.set(message);
      this.error.emit(message);
    }
  }

  clearError(): void {
    this.lastError.set(null);
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }
}