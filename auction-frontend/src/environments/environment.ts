export const environment = {
  production: false,
  apiUrl: 'http://localhost:7071/api',
  signalrUrl: 'http://localhost:7071',
  appName: 'Auction System',
  version: '1.0.0',
  // Feature flags
  features: {
    realTimeBidding: true,
    bidHistory: true,
    auctionCreation: true,
    userProfile: true
  },
  // Pagination defaults
  pagination: {
    defaultPageSize: 20,
    maxPageSize: 100
  },
  // Bid settings
  bid: {
    minIncrement: 0.01,
    maxRetries: 3,
    retryDelay: 100
  },
  // Cache settings
  cache: {
    auctionListTtl: 30000, // 30 seconds
    bidHistoryTtl: 60000 // 1 minute
  }
};