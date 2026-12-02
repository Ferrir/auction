namespace Auction.Core.Events;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public record AuctionFinishedEvent(
    AuctionId AuctionId,
    Money FinalPrice,
    bool ReserveMet,
    Guid? WinnerId,
    DateTimeOffset FinishedAt = default
)
{
    public DateTimeOffset FinishedAt { get; init; } = FinishedAt == default ? DateTimeOffset.UtcNow : FinishedAt;
    public string EventType => nameof(AuctionFinishedEvent);
}