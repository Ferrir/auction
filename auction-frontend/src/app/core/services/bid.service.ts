import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap, catchError, throwError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Bid,
  PlaceBidRequest,
  PlaceBidResponse,
  BidHistoryParams,
  BidHistoryResponse,
  CurrentBidResponse,
  BidValidationResult,
  Money,
  ApiResponse,
  PaginatedResponse,
  ApiErrorCode
} from '../models';
import { AuthService } from './auth.service';
import { AuctionService } from './auction.service';
import { MoneyUtils } from '../models/money.model';

@Injectable({
  providedIn: 'root'
})
export class BidService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly auctionService = inject(AuctionService);
  private readonly apiUrl = `${environment.apiUrl}/bids`;

  // Local state signals
  readonly #bidHistory = signal<Map<string, Bid[]>>(new Map());
  readonly #currentBidData = signal<Map<string, CurrentBidResponse>>(new Map());
  readonly #placingBid = signal<Set<string>>(new Set()); // auctionIds currently placing bid
  readonly #lastError = signal<string | null>(null);
  readonly #versionCache = signal<Map<string, number>>(new Map()); // auctionId -> version

  // Public computed signals
  readonly placingBid = computed(() => this.#placingBid());
  readonly lastError = this.#lastError.asReadonly();

  // Get bid history for an auction
  getBidHistory(auctionId: string, params: BidHistoryParams = {}): Observable<BidHistoryResponse> {
    let httpParams = new HttpParams();
    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.pageSize) httpParams = httpParams.set('pageSize', params.pageSize.toString());
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

    return this.http.get<ApiResponse<PaginatedResponse<Bid>>>(`${this.apiUrl}/auction/${auctionId}/history`, { params: httpParams }).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to fetch bid history');
        }
        return {
          items: response.data.items,
          totalCount: response.data.totalCount,
          page: response.data.page,
          pageSize: response.data.pageSize,
          totalPages: response.data.totalPages
        };
      }),
      tap(response => {
        this.#bidHistory.update(map => {
          const newMap = new Map(map);
          newMap.set(auctionId, response.items);
          return newMap;
        });
      }),
      catchError(err => {
        this.#lastError.set(err.error?.error?.message || err.message || 'Failed to load bid history');
        return throwError(() => err);
      })
    );
  }

  // Get current bid for an auction
  getCurrentBid(auctionId: string): Observable<CurrentBidResponse> {
    return this.http.get<ApiResponse<CurrentBidResponse>>(`${this.apiUrl}/auction/${auctionId}/current`).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to get current bid');
        }
        return response.data;
      }),
      tap(data => {
        this.#currentBidData.update(map => {
          const newMap = new Map(map);
          newMap.set(auctionId, data);
          return newMap;
        });
        // Cache the version for optimistic locking
        this.#versionCache.update(map => {
          const newMap = new Map(map);
          newMap.set(auctionId, data.version);
          return newMap;
        });
      }),
      catchError(err => {
        this.#lastError.set(err.error?.error?.message || err.message || 'Failed to get current bid');
        return throwError(() => err);
      })
    );
  }

  // Get cached current bid
  getCachedCurrentBid(auctionId: string): CurrentBidResponse | undefined {
    return this.#currentBidData().get(auctionId);
  }

  // Get cached version for optimistic locking
  getCachedVersion(auctionId: string): number {
    return this.#versionCache().get(auctionId) || 0;
  }

  // Place a bid with optimistic locking
  placeBid(request: PlaceBidRequest): Observable<PlaceBidResponse> {
    const auctionId = request.auctionId;
    this.#placingBid.update(set => new Set(set).add(auctionId));
    this.#lastError.set(null);

    return this.http.post<ApiResponse<PlaceBidResponse>>(`${this.apiUrl}/place`, request).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to place bid');
        }
        return response.data;
      }),
      tap(response => {
        this.#placingBid.update(set => {
          const newSet = new Set(set);
          newSet.delete(auctionId);
          return newSet;
        });

        if (response.success && response.bid) {
          // Update version cache
          this.#versionCache.update(map => {
            const newMap = new Map(map);
            newMap.set(auctionId, response.bid!.version);
            return newMap;
          });

          // Update current bid data
          this.#currentBidData.update(map => {
            const newMap = new Map(map);
            const existing = newMap.get(auctionId);
            if (existing) {
              newMap.set(auctionId, {
                ...existing,
                currentPrice: response.currentPrice || response.bid!.amount,
                currentBidderId: response.bid!.bidderId,
                bidCount: existing.bidCount + 1,
                version: response.bid!.version
              });
            }
            return newMap;
          });
        } else if (!response.success && response.requiredVersion) {
          // Version mismatch - update cache with server version
          this.#versionCache.update(map => {
            const newMap = new Map(map);
            newMap.set(auctionId, response.requiredVersion!);
            return newMap;
          });
        }
      }),
      catchError(err => {
        this.#placingBid.update(set => {
          const newSet = new Set(set);
          newSet.delete(auctionId);
          return newSet;
        });

        const errorCode = err.error?.error?.code;
        let errorMessage = err.error?.error?.message || err.message || 'Failed to place bid';

        // Handle specific error codes
        if (errorCode === ApiErrorCode.BidVersionMismatch || errorCode === ApiErrorCode.ConcurrencyConflict) {
          const details = err.error?.error?.details;
          if (details?.currentVersion && details?.currentPrice) {
            this.#versionCache.update(map => {
              const newMap = new Map(map);
              newMap.set(auctionId, details.currentVersion);
              return newMap;
            });

            this.#currentBidData.update(map => {
              const newMap = new Map(map);
              const existing = newMap.get(auctionId);
              if (existing) {
                newMap.set(auctionId, {
                  ...existing,
                  currentPrice: details.currentPrice,
                  version: details.currentVersion
                });
              }
              return newMap;
            });

            errorMessage = `Another bid was placed. Current price: ${MoneyUtils.format(details.currentPrice)}. Please try again.`;
          }
        } else if (errorCode === ApiErrorCode.BidTooLow) {
          errorMessage = 'Your bid is too low. Please enter a higher amount.';
        } else if (errorCode === ApiErrorCode.BidLockFailed) {
          errorMessage = 'System busy, please try again in a moment.';
        }

        this.#lastError.set(errorMessage);
        return throwError(() => err);
      })
    );
  }

  // Place bid with automatic retry on version mismatch
  async placeBidWithRetry(
    auctionId: string,
    amount: Money,
    maxRetries: number = 3
  ): Promise<PlaceBidResponse> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const version = this.getCachedVersion(auctionId);

      const request: PlaceBidRequest = {
        auctionId,
        amount: MoneyUtils.toInput(amount),
        version
      };

      try {
        const response = await this.placeBid(request).toPromise();
        if (response?.success) {
          return response;
        }

        // If version mismatch, retry with new version
        if (response?.requiredVersion && attempt < maxRetries - 1) {
          // Small delay before retry
          await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
          continue;
        }

        return response!;
      } catch (error) {
        if (attempt === maxRetries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
      }
    }

    throw new Error('Max retries exceeded');
  }

  // Validate bid before placing
  validateBid(auctionId: string, amount: Money): BidValidationResult {
    const auction = this.auctionService.selectedAuction();
    if (!auction || auction.id !== auctionId) {
      return {
        isValid: false,
        minimumAmount: MoneyUtils.zero(),
        errorMessage: 'Auction not loaded'
      };
    }

    const validation = this.auctionService.validateBidAmount(auction, amount);
    return {
      isValid: validation.valid,
      minimumAmount: validation.minimumAmount || MoneyUtils.zero(),
      errorMessage: validation.error
    };
  }

  // Get bid history from cache
  getCachedBidHistory(auctionId: string): Bid[] {
    return this.#bidHistory().get(auctionId) || [];
  }

  // Apply real-time bid update from SignalR
  applyBidUpdate(update: {
    auctionId: string;
    bid: Bid;
    currentPrice: Money;
    version: number;
    bidCount: number;
  }): void {
    // Update bid history cache
    this.#bidHistory.update(map => {
      const newMap = new Map(map);
      const history = newMap.get(update.auctionId) || [];
      // Add new bid at the beginning
      newMap.set(update.auctionId, [update.bid, ...history]);
      return newMap;
    });

    // Update current bid data
    this.#currentBidData.update(map => {
      const newMap = new Map(map);
      const existing = newMap.get(update.auctionId);
      newMap.set(update.auctionId, {
        auctionId: update.auctionId,
        currentPrice: update.currentPrice,
        currentBidderId: update.bid.bidderId,
        bidCount: update.bidCount,
        version: update.version,
        endsAt: existing?.endsAt || '',
        timeRemaining: existing?.timeRemaining || 0
      });
      return newMap;
    });

    // Update version cache
    this.#versionCache.update(map => {
      const newMap = new Map(map);
      newMap.set(update.auctionId, update.version);
      return newMap;
    });
  }

  // Check if currently placing bid for auction
  isPlacingBid(auctionId: string): boolean {
    return this.#placingBid().has(auctionId);
  }

  clearError(): void {
    this.#lastError.set(null);
  }

  clearCache(auctionId?: string): void {
    if (auctionId) {
      this.#bidHistory.update(map => {
        const newMap = new Map(map);
        newMap.delete(auctionId);
        return newMap;
      });
      this.#currentBidData.update(map => {
        const newMap = new Map(map);
        newMap.delete(auctionId);
        return newMap;
      });
      this.#versionCache.update(map => {
        const newMap = new Map(map);
        newMap.delete(auctionId);
        return newMap;
      });
    } else {
      this.#bidHistory.set(new Map());
      this.#currentBidData.set(new Map());
      this.#versionCache.set(new Map());
    }
  }
}