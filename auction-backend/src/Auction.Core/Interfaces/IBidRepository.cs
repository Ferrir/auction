namespace Auction.Core.Interfaces;

using Auction.Core.Entities;
using Auction.Core.ValueObjects;

public interface IBidRepository
{
    Task<Bid?> GetByIdAsync(BidId id, CancellationToken ct = default);
    Task<IReadOnlyList<Bid>> GetByAuctionIdAsync(
        AuctionId auctionId,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default);
    Task<IReadOnlyList<Bid>> GetByBidderIdAsync(
        Guid bidderId,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default);
    Task<Bid?> GetCurrentWinningBidAsync(AuctionId auctionId, CancellationToken ct = default);
    Task<Bid?> GetBidByUserAndVersionAsync(AuctionId auctionId, Guid bidderId, long version, CancellationToken ct = default);
    Task AddAsync(Bid bid, CancellationToken ct = default);
    Task<bool> UpdateAsync(Bid bid, CancellationToken ct = default);
    Task<int> CountByAuctionAsync(AuctionId auctionId, CancellationToken ct = default);
}