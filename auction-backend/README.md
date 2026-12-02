# Auction Backend

Backend for real-time auction system built with .NET Core 10 Azure Functions (isolated process), Supabase (PostgreSQL), Redis, and SignalR.

## Architecture

- **Auction.Api** - Azure Functions HTTP triggers + SignalR Hub
- **Auction.Core** - Domain layer (Entities, Value Objects, Events, Interfaces, Services)
- **Auction.Infrastructure** - Data access, Repositories, Event Publishers, Redis Lock, SignalR
- **Auction.Tests** - Unit and integration tests

## Features

- Real-time bidding with SignalR
- Optimistic locking with version column + Redis distributed lock
- Event-driven architecture with Redis pub/sub
- JWT authentication with Supabase Auth
- Rate limiting and concurrency control

## Getting Started

### Prerequisites

- .NET 10 SDK
- Docker & Docker Compose
- Supabase account
- Redis (local or cloud)

### Local Development

```bash
# Start infrastructure
cd docker
docker-compose up -d

# Run the API
cd ../src/Auction.Api
dotnet run
```

The API will be available at `http://localhost:7071/api`

### Configuration

Copy `src/Auction.Api/local.settings.json` and update with your values:

```json
{
  "Values": {
    "SUPABASE_URL": "https://your-project.supabase.co",
    "SUPABASE_ANON_KEY": "your-anon-key",
    "SUPABASE_CONNECTION_STRING": "Host=localhost;Port=5432;Database=auction;Username=auction;Password=auction",
    "REDIS_CONNECTION": "localhost:6379",
    "JWT_ISSUER": "https://your-project.supabase.co/auth/v1",
    "JWT_AUDIENCE": "authenticated"
  }
}
```

## API Endpoints

### Auctions
- `POST /api/auctions` - Create auction
- `GET /api/auctions` - List auctions (with filters)
- `GET /api/auctions/{id}` - Get auction details
- `GET /api/auctions/{id}/status` - Get auction status
- `POST /api/auctions/{id}/close` - Close auction (seller only)

### Bids
- `POST /api/auctions/{id}/bids` - Place bid (with optimistic lock)
- `GET /api/auctions/{id}/bids` - Get bid history
- `GET /api/auctions/{id}/bids/current` - Get current winning bid

### SignalR
- `POST /api/signalr/negotiate` - Negotiate connection
- WebSocket: `/api/signalr` - SignalR hub

## Database Schema

Run migrations to create the schema:

```bash
dotnet ef migrations add InitialCreate -p src/Auction.Infrastructure -s src/Auction.Api -o Data/Migrations
dotnet ef database update -p src/Auction.Infrastructure -s src/Auction.Api
```

## Testing

```bash
dotnet test auction-backend/Auction.sln
```

## Deployment

The CI/CD pipeline automatically deploys to Azure Functions on push to main.

## SignalR Events

Client receives:
- `BidPlaced` - New bid received
- `AuctionStatusChanged` - Status change
- `AuctionClosed` - Auction closed
- `OutbidNotification` - User was outbid
- `AuctionFinished` - Auction completed
- `Error` - Validation/concurrency errors

## Optimistic Locking

1. Client reads auction with current version
2. Client sends bid with `expectedVersion`
3. Server validates version in DB (`WHERE version = @expected`)
4. On success: increment version, save bid, publish event
5. On failure: return 409 Conflict with current version

For same-millisecond bids: Redis distributed lock (TTL 100ms) + double-check