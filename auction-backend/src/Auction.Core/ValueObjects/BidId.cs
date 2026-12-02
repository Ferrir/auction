namespace Auction.Core.ValueObjects;

public readonly record struct BidId(Guid Value)
{
    public static BidId New() => new(Guid.NewGuid());
    public static BidId Parse(string value) => new(Guid.Parse(value));
    public static implicit operator Guid(BidId id) => id.Value;
    public static implicit operator BidId(Guid value) => new(value);
    public override string ToString() => Value.ToString();
}