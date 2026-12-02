namespace Auction.Core.Enums;

public enum BidStatus
{
    Pending = 0,
    Accepted = 1,
    Rejected = 2,
    Outbid = 3,
    Withdrawn = 4
}

public static class BidStatusExtensions
{
    public static bool IsFinal(this BidStatus status)
        => status is BidStatus.Accepted or BidStatus.Rejected or BidStatus.Outbid or BidStatus.Withdrawn;

    public static bool CanTransitionTo(this BidStatus current, BidStatus target)
    {
        return (current, target) switch
        {
            (BidStatus.Pending, BidStatus.Accepted) => true,
            (BidStatus.Pending, BidStatus.Rejected) => true,
            (BidStatus.Accepted, BidStatus.Outbid) => true,
            (BidStatus.Pending, BidStatus.Withdrawn) => true,
            (BidStatus.Accepted, BidStatus.Withdrawn) => true,
            _ => false
        };
    }
}