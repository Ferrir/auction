namespace Auction.Core.Entities;

using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public class Auction
{
    public AuctionId Id { get; init; } = AuctionId.New();
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public Money StartingPrice { get; set; }
    public Money CurrentPrice { get; private set; }
    public Money? ReservePrice { get; set; }
    public Money MinBidIncrement { get; set; } = Money.Create(1.00m);
    public AuctionStatus Status { get; private set; } = AuctionStatus.Draft;
    public DateTimeOffset StartTime { get; set; }
    public DateTimeOffset EndTime { get; set; }
    public Guid SellerId { get; set; }
    public Guid? WinnerId { get; private set; }
    public long Version { get; private set; } = 0;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; private set; } = DateTimeOffset.UtcNow;

    private Auction() { }

    public static Auction Create(
        string title,
        string? description,
        Money startingPrice,
        Money? reservePrice,
        Money minBidIncrement,
        DateTimeOffset startTime,
        DateTimeOffset endTime,
        Guid sellerId)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required", nameof(title));
        if (startingPrice <= Money.Zero)
            throw new ArgumentException("Starting price must be greater than zero", nameof(startingPrice));
        if (reservePrice.HasValue && reservePrice.Value < startingPrice)
            throw new ArgumentException("Reserve price cannot be less than starting price", nameof(reservePrice));
        if (minBidIncrement <= Money.Zero)
            throw new ArgumentException("Min bid increment must be greater than zero", nameof(minBidIncrement));
        if (endTime <= startTime)
            throw new ArgumentException("End time must be after start time", nameof(endTime));

        return new Auction
        {
            Title = title.Trim(),
            Description = description?.Trim(),
            StartingPrice = startingPrice,
            CurrentPrice = startingPrice,
            ReservePrice = reservePrice,
            MinBidIncrement = minBidIncrement,
            StartTime = startTime,
            EndTime = endTime,
            SellerId = sellerId,
            Status = AuctionStatus.Draft
        };
    }

    public void Open()
    {
        if (Status != AuctionStatus.Draft)
            throw new InvalidOperationException($"Cannot open auction with status {Status}");

        Status = AuctionStatus.Open;
        UpdatedAt = DateTimeOffset.UtcNow;
        IncrementVersion();
    }

    public void Close()
    {
        if (Status != AuctionStatus.Open)
            throw new InvalidOperationException($"Cannot close auction with status {Status}");

        Status = AuctionStatus.Closed;
        UpdatedAt = DateTimeOffset.UtcNow;
        IncrementVersion();
    }

    public void Finish(Guid? winnerId = null)
    {
        if (Status != AuctionStatus.Closed)
            throw new InvalidOperationException($"Cannot finish auction with status {Status}");

        Status = AuctionStatus.Finished;
        WinnerId = winnerId;
        UpdatedAt = DateTimeOffset.UtcNow;
        IncrementVersion();
    }

    public void Cancel()
    {
        if (Status.IsTerminal())
            throw new InvalidOperationException($"Cannot cancel auction with terminal status {Status}");

        Status = AuctionStatus.Cancelled;
        UpdatedAt = DateTimeOffset.UtcNow;
        IncrementVersion();
    }

    public bool TryPlaceBid(Money bidAmount, Guid bidderId, long expectedVersion, out string? errorMessage)
    {
        errorMessage = null;

        if (Status != AuctionStatus.Open)
        {
            errorMessage = $"Auction is not open (current status: {Status})";
            return false;
        }

        if (Version != expectedVersion)
        {
            errorMessage = $"Version mismatch. Expected {expectedVersion}, current is {Version}";
            return false;
        }

        var minBid = CurrentPrice.Add(MinBidIncrement);
        if (bidAmount < minBid)
        {
            errorMessage = $"Bid must be at least {minBid} (current: {CurrentPrice} + increment: {MinBidIncrement})";
            return false;
        }

        if (ReservePrice.HasValue && bidAmount < ReservePrice.Value)
        {
            // Reserve not met - still accept bid but don't reveal reserve
        }

        if (bidderId == SellerId)
        {
            errorMessage = "Seller cannot bid on their own auction";
            return false;
        }

        CurrentPrice = bidAmount;
        UpdatedAt = DateTimeOffset.UtcNow;
        IncrementVersion();
        return true;
    }

    public bool HasReserveBeenMet() => !ReservePrice.HasValue || CurrentPrice >= ReservePrice.Value;

    public bool IsActiveAt(DateTimeOffset at) => Status == AuctionStatus.Open && at >= StartTime && at <= EndTime;

    public bool HasEnded(DateTimeOffset at) => at > EndTime;

    public TimeSpan TimeRemaining(DateTimeOffset at) => EndTime - at;

    private void IncrementVersion() => Version = Interlocked.Increment(ref Version);
}