# Auction System - Project Summary

## Overview
Complete real-time auction system with .NET Core 10 backend (Azure Functions) and Angular 17+ frontend.

## Architecture
- **Backend**: Clean Architecture (Core, Infrastructure, API) with .NET 10
- **Frontend**: Angular 17+ Standalone Components with Signals
- **Database**: PostgreSQL (Supabase) with Row Level Security
- **Real-time**: SignalR with Redis backplane
- **Concurrency**: Optimistic locking + Redis distributed lock (TTL 100ms)
- **Event-driven**: Redis pub/sub for bid events

## Directory Structure
```
D:\Dev\auction\
├── auction-backend/          # .NET Core 10 Azure Functions
│   ├── src/
│   │   ├── Auction.Core/         # Domain layer
│   │   │   ├── Entities/         # User, Auction, Bid
│   │   │   ├── ValueObjects/     # Money, AuctionId, BidId
│   │   │   ├── Enums/            # AuctionStatus, BidStatus
│   │   │   ├── Events/           # Domain events
│   │   │   ├── Interfaces/       # Repository & service contracts
│   │   │   └── Services/         # AuctionService, BidService, OptimisticLockService
│   │   ├── Auction.Infrastructure/  # Data layer
│   │   │   ├── Data/             # EF Core DbContext, configurations
│   │   │   ├── Repositories/     # AuctionRepository, BidRepository
│   │   │   ├── EventPublisher/   # Redis + SignalR publishers
│   │   │   ├── Lock/             # RedisOptimisticLock
│   │   │   └── SignalR/          # AuctionHub
│   │   ├── Auction.Api/          # Azure Functions (10 endpoints)
│   │   │   ├── Functions/
│   │   │   │   ├── Auctions/     # Create, Get, List, Close, Status
│   │   │   │   ├── Bids/         # Place, History, Current
│   │   │   │   └── SignalR/      # Negotiate, Hub
│   │   │   ├── Middleware/       # Validation, ErrorHandling
│   │   │   └── Program.cs        # DI, Auth, CORS, SignalR
│   │   └── Auction.Tests/        # Unit tests
│   ├── docker/                   # Dockerfile, docker-compose, SQL init
│   ├── .github/workflows/        # CI/CD pipelines
│   ├── Auction.sln
│   ├── global.json               # .NET 10 SDK
│   └── Directory.Build.props
│
└── auction-frontend/           # Angular 17+
    ├── src/
    │   ├── app/
    │   │   ├── core/
    │   │   │   ├── models/       # Auction, Bid, Money, User, ApiResponse
    │   │   │   ├── services/     # Auth, Auction, Bid, SignalR
    │   │   │   ├── interceptors/ # Auth, Error
    │   │   │   └── guards/       # Auth, Guest, Seller, Admin
    │   │   ├── features/
    │   │   │   ├── auctions/     # List, Detail, Card, BidForm, Create
    │   │   │   ├── my-auctions/  # User's auctions
    │   │   │   ├── my-bids/      # User's bids
    │   │   │   ├── auth/         # Login, Register
    │   │   │   └── profile/      # Profile settings
    │   │   ├── shared/
    │   │   │   ├── components/   # LoadingSpinner, ErrorDisplay, EmptyState
    │   │   │   ├── pipes/        # Currency, TimeRemaining
    │   │   │   └── pages/        # Forbidden, NotFound
    │   │   ├── app.component.ts
    │   │   └── app.routes.ts
    │   ├── environments/
    │   └── styles.scss           # Design System (CSS custom properties)
    ├── Dockerfile                # Multi-stage (dev + prod)
    ├── docker-compose.yml
    ├── nginx.conf
    └── package.json
```

## Key Technical Features

### Backend
- **10 Azure Functions**: CreateAuction, GetAuction, GetAuctions, CloseAuction, GetAuctionStatus, PlaceBid, GetBidHistory, GetCurrentBid, Negotiate, AuctionHub
- **Optimistic Locking**: Version column + Redis SET NX EX 100ms + Lua script release
- **Event Sourcing**: Redis pub/sub channels (auction:{id}:bids, auction:{id}:status, auction:{id}:lock)
- **SignalR Groups**: auction-{id}, auction-{id}-bids, user-{id}
- **PostgreSQL**: Tables with indexes, triggers, RLS policies
- **Docker**: 5 services (api, redis, postgres, azurite)

### Frontend
- **Real-time**: SignalR service with auto-reconnection, group subscriptions
- **Optimistic Lock**: Version cache per auction, auto-retry on 409 (max 3 retries)
- **State Management**: Angular Signals throughout
- **Components**: AuctionCard, AuctionDetail, AuctionList, BidForm, CreateAuction
- **Pages**: Login, Register, Profile, MyAuctions, MyBids, Forbidden, NotFound
- **Design System**: CSS custom properties (colors, spacing, typography, shadows)

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auctions | Create auction |
| GET | /api/auctions | List auctions (paginated, filtered) |
| GET | /api/auctions/{id} | Get auction details |
| POST | /api/auctions/{id}/close | Close auction (seller) |
| GET | /api/auctions/{id}/status | Get auction status |
| POST | /api/bids/place | Place bid (with version) |
| GET | /api/bids/auction/{id}/history | Bid history |
| GET | /api/bids/auction/{id}/current | Current bid |
| GET | /api/negotiate | SignalR negotiation |
| - | /auctionHub | SignalR hub |

## Development Commands

### Backend
```bash
cd auction-backend
dotnet restore
dotnet build
dotnet test
docker-compose up -d
```

### Frontend
```bash
cd auction-frontend
npm install
npm start          # http://localhost:4200
npm run build
docker-compose up frontend
```

### Full Stack
```bash
# From root
docker-compose -f auction-backend/docker/docker-compose.yml up -d
# Then frontend separately or via its own compose
```

## Environment Variables

### Backend (local.settings.json / Azure)
- `ConnectionStrings:DefaultConnection` - PostgreSQL
- `Redis:ConnectionString` - Redis
- `Jwt:Key` - JWT signing key
- `Jwt:Issuer` / `Jwt:Audience` - JWT validation
- `SignalR:ConnectionString` - Azure SignalR (prod)

### Frontend (environment.ts)
- `apiUrl` - Backend API base
- `signalrUrl` - SignalR hub URL
- `features` - Feature flags
- `bid.maxRetries` - Retry attempts for optimistic lock

## Testing
- **Backend**: xUnit + FluentAssertions + Moq (Auction.Core.Tests)
- **Frontend**: Jasmine + Karma (configured)

## CI/CD
- **CI**: Build, test, SonarCloud, Docker build
- **CD**: Deploy to Azure Functions + Infrastructure (Bicep/Terraform)

## Next Steps
1. Run `dotnet restore` and `dotnet build` in auction-backend
2. Run `npm install` and `npm start` in auction-frontend
3. Start docker-compose for local PostgreSQL + Redis
4. Apply database schema (01-schema.sql)
5. Configure Supabase connection strings
6. Set up Azure SignalR for production