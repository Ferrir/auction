export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
  traceId?: string;
}

export interface ResponseMeta {
  timestamp: string;
  version: string;
  requestId?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export type ApiResult<T> = Promise<ApiResponse<T>>;

// HTTP Status Codes
export enum HttpStatus {
  OK = 200,
  Created = 201,
  NoContent = 204,
  BadRequest = 400,
  Unauthorized = 401,
  Forbidden = 403,
  NotFound = 404,
  Conflict = 409,
  UnprocessableEntity = 422,
  TooManyRequests = 429,
  InternalServerError = 500,
  ServiceUnavailable = 503
}

// Error Codes (matching backend)
export enum ApiErrorCode {
  // Auth
  InvalidCredentials = 'INVALID_CREDENTIALS',
  TokenExpired = 'TOKEN_EXPIRED',
  TokenInvalid = 'TOKEN_INVALID',
  Unauthorized = 'UNAUTHORIZED',
  Forbidden = 'FORBIDDEN',

  // Validation
  ValidationFailed = 'VALIDATION_FAILED',
  InvalidInput = 'INVALID_INPUT',

  // Auction
  AuctionNotFound = 'AUCTION_NOT_FOUND',
  AuctionNotOpen = 'AUCTION_NOT_OPEN',
  AuctionEnded = 'AUCTION_ENDED',
  AuctionCancelled = 'AUCTION_CANCELLED',
  ReserveNotMet = 'RESERVE_NOT_MET',

  // Bid
  BidTooLow = 'BID_TOO_LOW',
  BidVersionMismatch = 'BID_VERSION_MISMATCH',
  SellerCannotBid = 'SELLER_CANNOT_BID',
  BidLockFailed = 'BID_LOCK_FAILED',
  ConcurrencyConflict = 'CONCURRENCY_CONFLICT',

  // General
  NotFound = 'NOT_FOUND',
  InternalError = 'INTERNAL_ERROR',
  ServiceUnavailable = 'SERVICE_UNAVAILABLE',
  RateLimited = 'RATE_LIMITED'
}

// Optimistic Lock Error (specific handling)
export interface OptimisticLockError extends ApiError {
  code: ApiErrorCode.BidVersionMismatch | ApiErrorCode.ConcurrencyConflict;
  details: {
    currentVersion: number;
    currentPrice: Money;
    requiredVersion: number;
  };
}

export interface Money {
  amount: number;
  currency: string;
}