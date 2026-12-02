namespace Auction.Core.Events;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public record AuctionCreatedEvent(
    AuctionId AuctionId,
    string Title,
    Money StartingPrice,
    Money? ReservePrice,
    Money MinBidIncrement,
    DateTimeOffset StartTime,
    DateTimeOffset EndTime,
    Guid SellerId,
    DateTimeOffset CreatedAt = default
)
{
    public DateTimeOffset CreatedAt { get; init; } = CreatedAt == default ? DateTimeOffset.UtcNow : CreatedAt;
    public string EventType => nameof(AuctionCreatedEvent);
}