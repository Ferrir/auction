export interface Bid {
  id: string;
  auctionId: string;
  bidderId: string;
  amount: Money;
  status: BidStatus;
  placedAt: string; // ISO 8601
  version: number;
  errorMessage: string | null;
}

export enum BidStatus {
  Pending = 'Pending',
  Accepted = 'Accepted',
  Rejected = 'Rejected',
  Outbid = 'Outbid',
  Won = 'Won',
  Lost = 'Lost',
  Cancelled = 'Cancelled'
}

export interface BidStatusLabel {
  [key: string]: {
    label: string;
    class: string;
    description: string;
  };
}

export const BID_STATUS_LABELS: BidStatusLabel = {
  [BidStatus.Pending]: {
    label: 'Pendente',
    class: 'status-pending',
    description: 'Lance sendo processado'
  },
  [BidStatus.Accepted]: {
    label: 'Aceito',
    class: 'status-accepted',
    description: 'Lance aceito e válido'
  },
  [BidStatus.Rejected]: {
    label: 'Rejeitado',
    class: 'status-rejected',
    description: 'Lance rejeitado'
  },
  [BidStatus.Outbid]: {
    label: 'Superado',
    class: 'status-outbid',
    description: 'Outro lance superou este'
  },
  [BidStatus.Won]: {
    label: 'Vencedor',
    class: 'status-won',
    description: 'Lance vencedor do leilão'
  },
  [BidStatus.Lost]: {
    label: 'Perdido',
    class: 'status-lost',
    description: 'Lance não venceu o leilão'
  },
  [BidStatus.Cancelled]: {
    label: 'Cancelado',
    class: 'status-cancelled',
    description: 'Lance cancelado'
  }
};

export interface PlaceBidRequest {
  auctionId: string;
  amount: MoneyInput;
  version: number; // Optimistic locking version
}

export interface PlaceBidResponse {
  success: boolean;
  bid?: Bid;
  error?: string;
  requiredVersion?: number;
  currentPrice?: Money;
}

export interface BidHistoryParams {
  page?: number;
  pageSize?: number;
  sortBy?: 'placedAt' | 'amount';
  sortOrder?: 'asc' | 'desc';
}

export interface BidHistoryResponse {
  items: Bid[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CurrentBidResponse {
  auctionId: string;
  currentPrice: Money;
  currentBidderId: string | null;
  bidCount: number;
  version: number;
  endsAt: string;
  timeRemaining: number; // milliseconds
}

export interface BidValidationResult {
  isValid: boolean;
  minimumAmount: Money;
  errorMessage?: string;
}