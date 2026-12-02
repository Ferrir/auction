namespace Auction.Core.Interfaces;

using Auction.Core.Entities;
using Auction.Core.ValueObjects;

public interface IAuctionRepository
{
    Task<Auction?> GetByIdAsync(AuctionId id, CancellationToken ct = default);
    Task<Auction?> GetByIdWithBidsAsync(AuctionId id, CancellationToken ct = default);
    Task<IReadOnlyList<Auction>> GetAllAsync(
        AuctionStatus? status = null,
        DateTimeOffset? startAfter = null,
        DateTimeOffset? endBefore = null,
        Guid? sellerId = null,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default);
    Task<int> CountAsync(
        AuctionStatus? status = null,
        DateTimeOffset? startAfter = null,
        DateTimeOffset? endBefore = null,
        Guid? sellerId = null,
        CancellationToken ct = default);
    Task AddAsync(Auction auction, CancellationToken ct = default);
    Task<bool> UpdateAsync(Auction auction, long expectedVersion, CancellationToken ct = default);
    Task<bool> DeleteAsync(AuctionId id, CancellationToken ct = default);
    Task<Auction?> GetCurrentWinnerAsync(AuctionId id, CancellationToken ct = default);
}