namespace Auction.Infrastructure.EventPublisher;

using Microsoft.AspNetCore.SignalR;
using Auction.Core.Interfaces;
using Auction.Core.Events;
using Auction.Infrastructure.SignalR;

public class SignalREventPublisher : IEventPublisher
{
    private readonly IHubContext<AuctionHub> _hubContext;

    public SignalREventPublisher(IHubContext<AuctionHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task PublishAsync(AuctionCreatedEvent @event, CancellationToken ct = default)
    {
        await _hubContext.Clients.Group($"auction-{@event.AuctionId}")
            .SendAsync("AuctionCreated", @event, ct);
    }

    public async Task PublishAsync(BidPlacedEvent @event, CancellationToken ct = default)
    {
        await _hubContext.Clients.Group($"auction-{@event.AuctionId}")
            .SendAsync("BidPlaced", @event, ct);

        await _hubContext.Clients.Group($"auction-{@event.AuctionId}-bids")
            .SendAsync("BidPlaced", @event, ct);

        await _hubContext.Clients.User(@event.BidderId.ToString())
            .SendAsync("BidConfirmed", @event, ct);
    }

    public async Task PublishAsync(AuctionClosedEvent @event, CancellationToken ct = default)
    {
        await _hubContext.Clients.Group($"auction-{@event.AuctionId}")
            .SendAsync("AuctionClosed", @event, ct);
    }

    public async Task PublishAsync(AuctionFinishedEvent @event, CancellationToken ct = default)
    {
        await _hubContext.Clients.Group($"auction-{@event.AuctionId}")
            .SendAsync("AuctionFinished", @event, ct);

        if (@event.WinnerId.HasValue)
        {
            await _hubContext.Clients.User(@event.WinnerId.Value.ToString())
                .SendAsync("AuctionWon", @event, ct);
        }
    }
}