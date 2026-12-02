import { Injectable, signal, computed, effect, NgZone } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { Auction, AuctionStatus, Bid, BidStatus, CurrentBidResponse } from '../models';
import { AuthService } from './auth.service';

export interface AuctionUpdate {
  auctionId: string;
  auction: Partial<Auction>;
}

export interface BidUpdate {
  auctionId: string;
  bid: Bid;
  currentPrice: { amount: number; currency: string };
  version: number;
  bidCount: number;
}

export interface AuctionStatusUpdate {
  auctionId: string;
  status: AuctionStatus;
  winnerId: string | null;
  finishedAt: string | null;
}

export interface ConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'failed';
  error?: string;
  lastConnected?: Date;
}

@Injectable({
  providedIn: 'root'
})
export class SignalRService {
  private hubConnection: signalR.HubConnection | null = null;
  private readonly zone: NgZone;

  // Connection state signals
  readonly connectionState = signal<ConnectionState>({
    status: 'disconnected'
  });

  readonly isConnected = computed(() => this.connectionState().status === 'connected');

  // Real-time data signals
  readonly auctionUpdates = signal<Map<string, AuctionUpdate>>(new Map());
  readonly bidUpdates = signal<Map<string, BidUpdate>>(new Map());
  readonly statusUpdates = signal<Map<string, AuctionStatusUpdate>>(new Map());
  readonly currentBidData = signal<Map<string, CurrentBidResponse>>(new Map());

  // Event callbacks
  readonly onAuctionUpdated = signal<AuctionUpdate | null>(null);
  readonly onBidPlaced = signal<BidUpdate | null>(null);
  readonly onAuctionStatusChanged = signal<AuctionStatusUpdate | null>(null);
  readonly onCurrentBidUpdated = signal<CurrentBidResponse | null>(null);
  readonly onError = signal<string | null>(null);
  readonly onConnected = signal<void>(null);
  readonly onDisconnected = signal<string | null>(null);

  // Subscribed auction IDs
  private subscribedAuctions = new Set<string>();

  constructor(
    private authService: AuthService,
    zone: NgZone
  ) {
    this.zone = zone;
  }

  async start(): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    if (this.hubConnection?.state === signalR.HubConnectionState.Connecting) {
      // Wait for existing connection attempt
      return new Promise((resolve, reject) => {
        const checkConnection = setInterval(() => {
          if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
            clearInterval(checkConnection);
            resolve();
          } else if (this.hubConnection?.state === signalR.HubConnectionState.Disconnected) {
            clearInterval(checkConnection);
            reject(new Error('Connection failed'));
          }
        }, 100);
      });
    }

    this.updateConnectionState({ status: 'connecting' });

    const token = this.authService.getAccessToken();

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/auctionHub`, {
        accessTokenFactory: () => token || '',
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          if (retryContext.previousRetryCount < 3) {
            return 1000 * Math.pow(2, retryContext.previousRetryCount); // 1s, 2s, 4s
          }
          return 10000; // 10s after that
        }
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.registerHandlers();
    this.setupConnectionEvents();

    try {
      await this.hubConnection.start();
      this.updateConnectionState({
        status: 'connected',
        lastConnected: new Date()
      });
      this.zone.run(() => this.onConnected.set(void 0));

      // Re-subscribe to previously subscribed auctions
      for (const auctionId of this.subscribedAuctions) {
        await this.joinAuctionGroup(auctionId);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Connection failed';
      this.updateConnectionState({
        status: 'failed',
        error: errorMsg
      });
      this.zone.run(() => this.onError.set(errorMsg));
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.subscribedAuctions.clear();
    if (this.hubConnection) {
      await this.hubConnection.stop();
      this.hubConnection = null;
    }
    this.updateConnectionState({ status: 'disconnected' });
    this.zone.run(() => this.onDisconnected.set('Disconnected'));
  }

  private registerHandlers(): void {
    if (!this.hubConnection) return;

    // Auction updates
    this.hubConnection.on('AuctionUpdated', (update: AuctionUpdate) => {
      this.zone.run(() => {
        this.auctionUpdates.update(map => {
          const newMap = new Map(map);
          newMap.set(update.auctionId, update);
          return newMap;
        });
        this.onAuctionUpdated.set(update);
      });
    });

    // New bid placed
    this.hubConnection.on('BidPlaced', (update: BidUpdate) => {
      this.zone.run(() => {
        this.bidUpdates.update(map => {
          const newMap = new Map(map);
          newMap.set(update.auctionId, update);
          return newMap;
        });
        this.onBidPlaced.set(update);
      });
    });

    // Auction status changed
    this.hubConnection.on('AuctionStatusChanged', (update: AuctionStatusUpdate) => {
      this.zone.run(() => {
        this.statusUpdates.update(map => {
          const newMap = new Map(map);
          newMap.set(update.auctionId, update);
          return newMap;
        });
        this.onAuctionStatusChanged.set(update);
      });
    });

    // Current bid updated (for real-time price updates)
    this.hubConnection.on('CurrentBidUpdated', (data: CurrentBidResponse) => {
      this.zone.run(() => {
        this.currentBidData.update(map => {
          const newMap = new Map(map);
          newMap.set(data.auctionId, data);
          return newMap;
        });
        this.onCurrentBidUpdated.set(data);
      });
    });

    // Error from server
    this.hubConnection.on('Error', (error: string) => {
      this.zone.run(() => this.onError.set(error));
    });

    // Optimistic lock conflict
    this.hubConnection.on('ConcurrencyConflict', (data: {
      auctionId: string;
      currentVersion: number;
      currentPrice: { amount: number; currency: string };
      message: string;
    }) => {
      this.zone.run(() => {
        this.onError.set(data.message);
        // Could emit a specific signal for this
      });
    });
  }

  private setupConnectionEvents(): void {
    if (!this.hubConnection) return;

    this.hubConnection.onreconnecting((error) => {
      this.updateConnectionState({
        status: 'reconnecting',
        error: error?.message
      });
    });

    this.hubConnection.onreconnected((connectionId) => {
      this.updateConnectionState({
        status: 'connected',
        lastConnected: new Date()
      });
      this.zone.run(() => this.onConnected.set(void 0));

      // Re-join groups after reconnect
      for (const auctionId of this.subscribedAuctions) {
        this.joinAuctionGroup(auctionId).catch(console.error);
      }
    });

    this.hubConnection.onclose((error) => {
      this.updateConnectionState({
        status: 'disconnected',
        error: error?.message
      });
      this.zone.run(() => this.onDisconnected.set(error?.message || 'Connection closed'));
    });
  }

  private updateConnectionState(partial: Partial<ConnectionState>): void {
    this.connectionState.update(current => ({ ...current, ...partial }));
  }

  // Group management
  async joinAuctionGroup(auctionId: string): Promise<void> {
    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      this.subscribedAuctions.add(auctionId);
      return;
    }

    try {
      await this.hubConnection.invoke('JoinAuctionGroup', auctionId);
      this.subscribedAuctions.add(auctionId);
    } catch (error) {
      console.error(`Failed to join auction group ${auctionId}:`, error);
      throw error;
    }
  }

  async leaveAuctionGroup(auctionId: string): Promise<void> {
    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      this.subscribedAuctions.delete(auctionId);
      return;
    }

    try {
      await this.hubConnection.invoke('LeaveAuctionGroup', auctionId);
      this.subscribedAuctions.delete(auctionId);
    } catch (error) {
      console.error(`Failed to leave auction group ${auctionId}:`, error);
    }
  }

  async joinUserGroup(userId: string): Promise<void> {
    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      await this.hubConnection.invoke('JoinUserGroup', userId);
    } catch (error) {
      console.error(`Failed to join user group ${userId}:`, error);
    }
  }

  // Getters for real-time data
  getAuctionUpdate(auctionId: string): AuctionUpdate | undefined {
    return this.auctionUpdates().get(auctionId);
  }

  getBidUpdate(auctionId: string): BidUpdate | undefined {
    return this.bidUpdates().get(auctionId);
  }

  getStatusUpdate(auctionId: string): AuctionStatusUpdate | undefined {
    return this.statusUpdates().get(auctionId);
  }

  getCurrentBid(auctionId: string): CurrentBidResponse | undefined {
    return this.currentBidData().get(auctionId);
  }

  // Clear update cache for an auction
  clearAuctionData(auctionId: string): void {
    this.auctionUpdates.update(map => {
      const newMap = new Map(map);
      newMap.delete(auctionId);
      return newMap;
    });
    this.bidUpdates.update(map => {
      const newMap = new Map(map);
      newMap.delete(auctionId);
      return newMap;
    });
    this.statusUpdates.update(map => {
      const newMap = new Map(map);
      newMap.delete(auctionId);
      return newMap;
    });
    this.currentBidData.update(map => {
      const newMap = new Map(map);
      newMap.delete(auctionId);
      return newMap;
    });
  }

  // Force reconnection
  async reconnect(): Promise<void> {
    await this.stop();
    await this.start();
  }
}