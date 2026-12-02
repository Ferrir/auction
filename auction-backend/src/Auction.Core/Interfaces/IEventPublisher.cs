namespace Auction.Core.Interfaces;

using Auction.Core.Events;

public interface IEventPublisher
{
    Task PublishAsync(AuctionCreatedEvent @event, CancellationToken ct = default);
    Task PublishAsync(BidPlacedEvent @event, CancellationToken ct = default);
    Task PublishAsync(AuctionClosedEvent @event, CancellationToken ct = default);
    Task PublishAsync(AuctionFinishedEvent @event, CancellationToken ct = default);
}