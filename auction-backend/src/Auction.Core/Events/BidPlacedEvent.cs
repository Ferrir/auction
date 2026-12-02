namespace Auction.Core.Events;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public record BidPlacedEvent(
    AuctionId AuctionId,
    BidId BidId,
    Guid BidderId,
    Money Amount,
    Money NewCurrentPrice,
    long AuctionVersion,
    bool ReserveMet,
    DateTimeOffset PlacedAt = default
)
{
    public DateTimeOffset PlacedAt { get; init; } = PlacedAt == default ? DateTimeOffset.UtcNow : PlacedAt;
    public string EventType => nameof(BidPlacedEvent);
}