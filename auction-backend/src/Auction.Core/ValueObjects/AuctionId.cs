namespace Auction.Core.ValueObjects;

public readonly record struct AuctionId(Guid Value)
{
    public static AuctionId New() => new(Guid.NewGuid());
    public static AuctionId Parse(string value) => new(Guid.Parse(value));
    public static implicit operator Guid(AuctionId id) => id.Value;
    public static implicit operator AuctionId(Guid value) => new(value);
    public override string ToString() => Value.ToString();
}