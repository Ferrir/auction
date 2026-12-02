namespace Auction.Infrastructure.Repositories;

using Microsoft.EntityFrameworkCore;
using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Core.Interfaces;
using Auction.Infrastructure.Data;

public class BidRepository : IBidRepository
{
    private readonly SupabaseDbContext _context;

    public BidRepository(SupabaseDbContext context)
    {
        _context = context;
    }

    public async Task<Bid?> GetByIdAsync(BidId id, CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id, ct);
    }

    public async Task<IReadOnlyList<Bid>> GetByAuctionIdAsync(
        AuctionId auctionId,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .Where(b => b.AuctionId == auctionId)
            .OrderByDescending(b => b.PlacedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Bid>> GetByBidderIdAsync(
        Guid bidderId,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .Where(b => b.BidderId == bidderId)
            .OrderByDescending(b => b.PlacedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);
    }

    public async Task<Bid?> GetCurrentWinningBidAsync(AuctionId auctionId, CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .Where(b => b.AuctionId == auctionId && b.Status == BidStatus.Accepted)
            .OrderByDescending(b => b.Amount)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<Bid?> GetBidByUserAndVersionAsync(
        AuctionId auctionId,
        Guid bidderId,
        long version,
        CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .FirstOrDefaultAsync(b =>
                b.AuctionId == auctionId &&
                b.BidderId == bidderId &&
                b.AuctionVersion == version, ct);
    }

    public async Task AddAsync(Bid bid, CancellationToken ct = default)
    {
        await _context.Bids.AddAsync(bid, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<bool> UpdateAsync(Bid bid, CancellationToken ct = default)
    {
        _context.Bids.Update(bid);
        try
        {
            await _context.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }

    public async Task<int> CountByAuctionAsync(AuctionId auctionId, CancellationToken ct = default)
    {
        return await _context.Bids
            .AsNoTracking()
            .Where(b => b.AuctionId == auctionId)
            .CountAsync(ct);
    }
}