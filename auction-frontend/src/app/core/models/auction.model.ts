export interface Auction {
  id: string;
  title: string;
  description: string | null;
  startingPrice: Money;
  currentPrice: Money;
  reservePrice: Money | null;
  minBidIncrement: Money;
  startTime: string; // ISO 8601
  endTime: string;   // ISO 8601
  status: AuctionStatus;
  sellerId: string;
  winnerId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export enum AuctionStatus {
  Draft = 'Draft',
  Scheduled = 'Scheduled',
  Open = 'Open',
  Closed = 'Closed',
  Cancelled = 'Cancelled',
  Finished = 'Finished'
}

export interface AuctionStatusLabel {
  [key: string]: {
    label: string;
    class: string;
    description: string;
  };
}

export const AUCTION_STATUS_LABELS: AuctionStatusLabel = {
  [AuctionStatus.Draft]: {
    label: 'Rascunho',
    class: 'status-draft',
    description: 'Leilão ainda não publicado'
  },
  [AuctionStatus.Scheduled]: {
    label: 'Agendado',
    class: 'status-scheduled',
    description: 'Leilão agendado para iniciar'
  },
  [AuctionStatus.Open]: {
    label: 'Aberto',
    class: 'status-open',
    description: 'Recebendo lances'
  },
  [AuctionStatus.Closed]: {
    label: 'Fechado',
    class: 'status-closed',
    description: 'Leilão encerrado, aguardando finalização'
  },
  [AuctionStatus.Cancelled]: {
    label: 'Cancelado',
    class: 'status-cancelled',
    description: 'Leilão cancelado pelo vendedor'
  },
  [AuctionStatus.Finished]: {
    label: 'Finalizado',
    class: 'status-finished',
    description: 'Leilão finalizado com vencedor'
  }
};

export interface CreateAuctionRequest {
  title: string;
  description: string | null;
  startingPrice: MoneyInput;
  reservePrice: MoneyInput | null;
  minBidIncrement: MoneyInput;
  startTime: string;
  endTime: string;
}

export interface AuctionListParams {
  page?: number;
  pageSize?: number;
  status?: AuctionStatus;
  search?: string;
  sortBy?: 'createdAt' | 'startTime' | 'endTime' | 'currentPrice';
  sortOrder?: 'asc' | 'desc';
}

export interface AuctionListResponse {
  items: Auction[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuctionFilters {
  status?: AuctionStatus[];
  priceRange?: { min: number; max: number };
  dateRange?: { start: string; end: string };
}