namespace Auction.Core.Enums;

public enum AuctionStatus
{
    Draft = 0,
    Open = 1,
    Closed = 2,
    Finished = 3,
    Cancelled = 4
}

public static class AuctionStatusExtensions
{
    public static bool CanTransitionTo(this AuctionStatus current, AuctionStatus target)
    {
        return (current, target) switch
        {
            (AuctionStatus.Draft, AuctionStatus.Open) => true,
            (AuctionStatus.Draft, AuctionStatus.Cancelled) => true,
            (AuctionStatus.Open, AuctionStatus.Closed) => true,
            (AuctionStatus.Open, AuctionStatus.Cancelled) => true,
            (AuctionStatus.Closed, AuctionStatus.Finished) => true,
            _ => false
        };
    }

    public static bool IsTerminal(this AuctionStatus status)
        => status is AuctionStatus.Finished or AuctionStatus.Cancelled;

    public static bool IsActive(this AuctionStatus status)
        => status is AuctionStatus.Open;
}