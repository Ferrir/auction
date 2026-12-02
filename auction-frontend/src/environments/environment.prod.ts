export const environment = {
  production: true,
  apiUrl: 'https://api.auction.example.com/api',
  signalrUrl: 'https://api.auction.example.com',
  appName: 'Auction System',
  version: '1.0.0',
  features: {
    realTimeBidding: true,
    bidHistory: true,
    auctionCreation: true,
    userProfile: true
  },
  pagination: {
    defaultPageSize: 20,
    maxPageSize: 100
  },
  bid: {
    minIncrement: 0.01,
    maxRetries: 3,
    retryDelay: 100
  },
  cache: {
    auctionListTtl: 60000, // 1 minute
    bidHistoryTtl: 120000 // 2 minutes
  }
};