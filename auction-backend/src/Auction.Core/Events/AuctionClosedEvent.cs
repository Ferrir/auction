namespace Auction.Core.Events;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public record AuctionClosedEvent(
    AuctionId AuctionId,
    Money FinalPrice,
    bool ReserveMet,
    Guid? WinnerId,
    DateTimeOffset ClosedAt = default
)
{
    public DateTimeOffset ClosedAt { get; init; } = ClosedAt == default ? DateTimeOffset.UtcNow : ClosedAt;
    public string EventType => nameof(AuctionClosedEvent);
}