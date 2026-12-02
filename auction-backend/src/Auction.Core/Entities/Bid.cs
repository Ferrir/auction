namespace Auction.Core.Entities;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public class Bid
{
    public BidId Id { get; init; } = BidId.New();
    public AuctionId AuctionId { get; init; }
    public Guid BidderId { get; init; }
    public Money Amount { get; init; }
    public BidStatus Status { get; private set; } = BidStatus.Pending;
    public long AuctionVersion { get; init; }
    public DateTimeOffset PlacedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ConfirmedAt { get; private set; }
    public string? RejectedReason { get; private set; }

    private Bid() { }

    public static Bid Create(AuctionId auctionId, Guid bidderId, Money amount, long auctionVersion)
    {
        if (amount <= Money.Zero)
            throw new ArgumentException("Bid amount must be greater than zero", nameof(amount));

        return new Bid
        {
            AuctionId = auctionId,
            BidderId = bidderId,
            Amount = amount,
            AuctionVersion = auctionVersion
        };
    }

    public void Accept()
    {
        if (Status != BidStatus.Pending)
            throw new InvalidOperationException($"Cannot accept bid with status {Status}");

        Status = BidStatus.Accepted;
        ConfirmedAt = DateTimeOffset.UtcNow;
    }

    public void Reject(string reason)
    {
        if (Status != BidStatus.Pending)
            throw new InvalidOperationException($"Cannot reject bid with status {Status}");

        Status = BidStatus.Rejected;
        RejectedReason = reason;
        ConfirmedAt = DateTimeOffset.UtcNow;
    }

    public void MarkAsOutbid()
    {
        if (Status != BidStatus.Accepted)
            throw new InvalidOperationException($"Cannot mark as outbid bid with status {Status}");

        Status = BidStatus.Outbid;
    }

    public void Withdraw()
    {
        if (!Status.CanTransitionTo(BidStatus.Withdrawn))
            throw new InvalidOperationException($"Cannot withdraw bid with status {Status}");

        Status = BidStatus.Withdrawn;
    }
}