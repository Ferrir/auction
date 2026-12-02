# Auction Frontend

Angular 17+ frontend for the Real-time Auction System.

## Features

- **Real-time Bidding**: SignalR integration for live bid updates
- **Optimistic Locking**: Client-side version handling for concurrent bids
- **Responsive Design**: Mobile-first design system with CSS custom properties
- **Reactive State**: Angular Signals for efficient state management
- **Type Safety**: Full TypeScript with strict mode

## Tech Stack

- **Framework**: Angular 17+ (Standalone Components)
- **Language**: TypeScript 5.4+
- **State Management**: Angular Signals
- **Real-time**: @microsoft/signalr
- **Styling**: CSS Custom Properties (Design System)
- **Build**: Angular CLI / Vite
- **Testing**: Jasmine + Karma

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── models/           # TypeScript interfaces
│   │   ├── services/         # Business logic services
│   │   ├── interceptors/     # HTTP interceptors
│   │   └── guards/           # Route guards
│   ├── features/
│   │   ├── auctions/         # Auction feature module
│   │   │   ├── components/   # Reusable components
│   │   │   ├── my-auctions/  # User's auctions page
│   │   │   └── my-bids/      # User's bids page
│   │   ├── auth/             # Authentication pages
│   │   └── profile/          # User profile page
│   ├── shared/
│   │   ├── components/       # Shared UI components
│   │   ├── pipes/            # Custom pipes
│   │   └── pages/            # Shared pages (404, 403)
│   ├── app.component.ts
│   ├── app.routes.ts
│   └── main.ts
├── environments/             # Environment configs
├── styles.scss              # Global styles & design system
└── index.html
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Installation

```bash
npm install
```

### Development

```bash
npm start
```

Navigate to `http://localhost:4200`

### Build

```bash
npm run build
```

Output in `dist/auction-frontend`

### Testing

```bash
npm test
```

### Linting

```bash
npm run lint
```

### Format

```bash
npm run format
```

## Docker

### Development

```bash
docker-compose up frontend
```

### Production

```bash
docker-compose up frontend-prod
```

## Environment Configuration

| File | Description |
|------|-------------|
| `environment.ts` | Development |
| `environment.prod.ts` | Production |

Key settings:
- `apiUrl`: Backend API base URL
- `signalrUrl`: SignalR hub URL
- `features`: Feature flags
- `pagination`: Default page sizes
- `bid`: Bid retry settings

## Design System

The app uses a CSS custom properties-based design system defined in `styles.scss`:

- **Colors**: Semantic color tokens (primary, success, warning, error, neutral)
- **Spacing**: Consistent spacing scale (--space-1 to --space-16)
- **Typography**: Inter font family, fluid type scale
- **Border Radius**: Consistent radius tokens
- **Shadows**: Layered shadow system
- **Transitions**: Standardized timing functions

## Real-time Architecture

```
Backend (Azure Functions + SignalR)
    │
    ├── AuctionUpdated → AuctionDetailComponent
    ├── BidPlaced → BidFormComponent + AuctionDetailComponent
    ├── AuctionStatusChanged → AuctionListComponent + AuctionDetailComponent
    ├── CurrentBidUpdated → BidFormComponent (price updates)
    └── ConcurrencyConflict → BidFormComponent (version mismatch)
```

SignalR connection managed by `SignalRService` with automatic reconnection.

## Optimistic Locking

Client maintains version cache per auction:
1. Fetch current version on auction load
2. Include version in bid request
3. On version mismatch (409), update cache and retry
4. Max 3 retries with exponential backoff

## Components

### AuctionCard
Display auction in list/grid view with status, price, time remaining.

### AuctionDetail
Full auction view with bid form, history, real-time updates.

### BidForm
Bid input with validation, quick bid buttons, optimistic lock handling.

### AuctionList
Paginated, filterable, sortable auction list.

### CreateAuction
Multi-section form with validation, image upload, schedule picker.

## Services

### AuthService
JWT authentication with automatic token refresh.

### AuctionService
Auction CRUD, listing, caching, real-time updates.

### BidService
Bid placement with retry logic, history, validation.

### SignalRService
Connection management, event handlers, group subscriptions.

## Route Guards

- `authGuard`: Requires authentication
- `guestGuard`: Redirects authenticated users
- `sellerGuard`: Requires Seller/Admin role
- `adminGuard`: Requires Admin role

## Testing

```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

## Performance

- OnPush change detection everywhere
- Lazy-loaded routes
- Signal-based reactivity
- Optimized bundle sizes
- Image lazy loading

## Accessibility

- Semantic HTML
- ARIA labels and roles
- Keyboard navigation
- Focus management
- Color contrast compliance
- Screen reader support

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

MIT