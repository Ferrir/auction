import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap, catchError, throwError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Auction,
  CreateAuctionRequest,
  AuctionListParams,
  AuctionListResponse,
  AuctionStatus,
  Money,
  MoneyInput,
  ApiResponse,
  PaginatedResponse
} from '../models';
import { AuthService } from './auth.service';
import { MoneyUtils } from '../models/money.model';

@Injectable({
  providedIn: 'root'
})
export class AuctionService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiUrl}/auctions`;

  // Local cache signals
  readonly #auctions = signal<Auction[]>([]);
  readonly #selectedAuction = signal<Auction | null>(null);
  readonly #loading = signal(false);
  readonly #error = signal<string | null>(null);
  readonly #pagination = signal<{
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  }>({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0
  });

  // Public computed signals
  readonly auctions = this.#auctions.asReadonly();
  readonly selectedAuction = this.#selectedAuction.asReadonly();
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();
  readonly pagination = this.#pagination.asReadonly();

  // Filtered auctions by status
  readonly openAuctions = computed(() =>
    this.#auctions().filter(a => a.status === AuctionStatus.Open)
  );

  readonly upcomingAuctions = computed(() =>
    this.#auctions().filter(a => a.status === AuctionStatus.Scheduled)
  );

  readonly myAuctions = computed(() => {
    const userId = this.authService.user()?.id;
    if (!userId) return [];
    return this.#auctions().filter(a => a.sellerId === userId);
  });

  readonly wonAuctions = computed(() => {
    const userId = this.authService.user()?.id;
    if (!userId) return [];
    return this.#auctions().filter(a => a.winnerId === userId && a.status === AuctionStatus.Finished);
  });

  // Get auctions with pagination and filters
  getAuctions(params: AuctionListParams = {}): Observable<AuctionListResponse> {
    this.#loading.set(true);
    this.#error.set(null);

    let httpParams = new HttpParams();
    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.pageSize) httpParams = httpParams.set('pageSize', params.pageSize.toString());
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

    return this.http.get<ApiResponse<PaginatedResponse<Auction>>>(this.apiUrl, { params: httpParams }).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to fetch auctions');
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
        this.#auctions.set(response.items);
        this.#pagination.set({
          page: response.page,
          pageSize: response.pageSize,
          totalCount: response.totalCount,
          totalPages: response.totalPages
        });
        this.#loading.set(false);
      }),
      catchError(err => {
        this.#loading.set(false);
        this.#error.set(err.error?.error?.message || err.message || 'Failed to load auctions');
        return throwError(() => err);
      })
    );
  }

  // Get single auction by ID
  getAuction(id: string): Observable<Auction> {
    this.#loading.set(true);
    this.#error.set(null);

    return this.http.get<ApiResponse<Auction>>(`${this.apiUrl}/${id}`).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Auction not found');
        }
        return response.data;
      }),
      tap(auction => {
        this.#selectedAuction.set(auction);
        this.#loading.set(false);
      }),
      catchError(err => {
        this.#loading.set(false);
        this.#error.set(err.error?.error?.message || err.message || 'Failed to load auction');
        return throwError(() => err);
      })
    );
  }

  // Create new auction
  createAuction(request: CreateAuctionRequest): Observable<Auction> {
    this.#loading.set(true);
    this.#error.set(null);

    return this.http.post<ApiResponse<Auction>>(this.apiUrl, request).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to create auction');
        }
        return response.data;
      }),
      tap(auction => {
        this.#auctions.update(auctions => [auction, ...auctions]);
        this.#loading.set(false);
      }),
      catchError(err => {
        this.#loading.set(false);
        this.#error.set(err.error?.error?.message || err.message || 'Failed to create auction');
        return throwError(() => err);
      })
    );
  }

  // Close auction (seller only)
  closeAuction(id: string): Observable<Auction> {
    this.#loading.set(true);
    this.#error.set(null);

    return this.http.post<ApiResponse<Auction>>(`${this.apiUrl}/${id}/close`, {}).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to close auction');
        }
        return response.data;
      }),
      tap(auction => {
        this.updateAuctionInCache(auction);
        this.#loading.set(false);
      }),
      catchError(err => {
        this.#loading.set(false);
        this.#error.set(err.error?.error?.message || err.message || 'Failed to close auction');
        return throwError(() => err);
      })
    );
  }

  // Get auction status
  getAuctionStatus(id: string): Observable<{
    status: AuctionStatus;
    winnerId: string | null;
    finishedAt: string | null;
    currentPrice: Money;
    bidCount: number;
    timeRemaining: number;
  }> {
    return this.http.get<ApiResponse<{
      status: AuctionStatus;
      winnerId: string | null;
      finishedAt: string | null;
      currentPrice: Money;
      bidCount: number;
      timeRemaining: number;
    }>>(`${this.apiUrl}/${id}/status`).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error(response.error?.message || 'Failed to get status');
        }
        return response.data;
      })
    );
  }

  // Update local cache with auction data
  updateAuctionInCache(auction: Auction): void {
    this.#auctions.update(auctions =>
      auctions.map(a => a.id === auction.id ? auction : a)
    );
    if (this.#selectedAuction()?.id === auction.id) {
      this.#selectedAuction.set(auction);
    }
  }

  // Apply real-time update from SignalR
  applyAuctionUpdate(update: { auctionId: string; auction: Partial<Auction> }): void {
    this.#auctions.update(auctions =>
      auctions.map(a => {
        if (a.id === update.auctionId) {
          return { ...a, ...update.auction };
        }
        return a;
      })
    );
    if (this.#selectedAuction()?.id === update.auctionId) {
      this.#selectedAuction.update(current => current ? { ...current, ...update.auction } : null);
    }
  }

  // Bid validation helper
  validateBidAmount(auction: Auction, amount: Money): { valid: boolean; error?: string; minimumAmount?: Money } {
    if (auction.status !== AuctionStatus.Open) {
      return { valid: false, error: 'Auction is not open for bidding' };
    }

    const now = new Date();
    const startTime = new Date(auction.startTime);
    const endTime = new Date(auction.endTime);

    if (now < startTime) {
      return { valid: false, error: 'Auction has not started yet' };
    }

    if (now > endTime) {
      return { valid: false, error: 'Auction has ended' };
    }

    const minimumAmount = MoneyUtils.add(auction.currentPrice, auction.minBidIncrement);
    if (MoneyUtils.isLessThan(amount, minimumAmount)) {
      return {
        valid: false,
        error: `Bid must be at least ${MoneyUtils.format(minimumAmount)}`,
        minimumAmount
      };
    }

    return { valid: true, minimumAmount };
  }

  // Calculate next minimum bid
  getNextMinimumBid(auction: Auction): Money {
    return MoneyUtils.add(auction.currentPrice, auction.minBidIncrement);
  }

  // Check if user can bid
  canUserBid(auction: Auction): { canBid: boolean; reason?: string } {
    const user = this.authService.user();
    if (!user) {
      return { canBid: false, reason: 'Please log in to place bids' };
    }

    if (auction.sellerId === user.id) {
      return { canBid: false, reason: 'Sellers cannot bid on their own auctions' };
    }

    if (auction.status !== AuctionStatus.Open) {
      return { canBid: false, reason: 'Auction is not open for bidding' };
    }

    const now = new Date();
    if (now < new Date(auction.startTime)) {
      return { canBid: false, reason: 'Auction has not started yet' };
    }

    if (now > new Date(auction.endTime)) {
      return { canBid: false, reason: 'Auction has ended' };
    }

    return { canBid: true };
  }

  clearError(): void {
    this.#error.set(null);
  }

  clearSelection(): void {
    this.#selectedAuction.set(null);
  }
}