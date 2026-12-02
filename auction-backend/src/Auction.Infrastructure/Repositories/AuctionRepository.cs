namespace Auction.Infrastructure.Repositories;

using Microsoft.EntityFrameworkCore;
using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Core.Interfaces;
using Auction.Infrastructure.Data;

public class AuctionRepository : IAuctionRepository
{
    private readonly SupabaseDbContext _context;

    public AuctionRepository(SupabaseDbContext context)
    {
        _context = context;
    }

    public async Task<Auction?> GetByIdAsync(AuctionId id, CancellationToken ct = default)
    {
        return await _context.Auctions
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id, ct);
    }

    public async Task<Auction?> GetByIdWithBidsAsync(AuctionId id, CancellationToken ct = default)
    {
        return await _context.Auctions
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id, ct);
    }

    public async Task<IReadOnlyList<Auction>> GetAllAsync(
        AuctionStatus? status = null,
        DateTimeOffset? startAfter = null,
        DateTimeOffset? endBefore = null,
        Guid? sellerId = null,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default)
    {
        var query = _context.Auctions.AsNoTracking();

        if (status.HasValue)
            query = query.Where(a => a.Status == status.Value);

        if (startAfter.HasValue)
            query = query.Where(a => a.StartTime >= startAfter.Value);

        if (endBefore.HasValue)
            query = query.Where(a => a.EndTime <= endBefore.Value);

        if (sellerId.HasValue)
            query = query.Where(a => a.SellerId == sellerId.Value);

        return await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);
    }

    public async Task<int> CountAsync(
        AuctionStatus? status = null,
        DateTimeOffset? startAfter = null,
        DateTimeOffset? endBefore = null,
        Guid? sellerId = null,
        CancellationToken ct = default)
    {
        var query = _context.Auctions.AsNoTracking();

        if (status.HasValue)
            query = query.Where(a => a.Status == status.Value);

        if (startAfter.HasValue)
            query = query.Where(a => a.StartTime >= startAfter.Value);

        if (endBefore.HasValue)
            query = query.Where(a => a.EndTime <= endBefore.Value);

        if (sellerId.HasValue)
            query = query.Where(a => a.SellerId == sellerId.Value);

        return await query.CountAsync(ct);
    }

    public async Task AddAsync(Auction auction, CancellationToken ct = default)
    {
        await _context.Auctions.AddAsync(auction, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<bool> UpdateAsync(Auction auction, long expectedVersion, CancellationToken ct = default)
    {
        var existing = await _context.Auctions
            .FirstOrDefaultAsync(a => a.Id == auction.Id && a.Version == expectedVersion, ct);

        if (existing == null)
            return false;

        _context.Entry(existing).CurrentValues.SetValues(auction);
        existing.Version = expectedVersion + 1;
        existing.UpdatedAt = DateTimeOffset.UtcNow;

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

    public async Task<bool> DeleteAsync(AuctionId id, CancellationToken ct = default)
    {
        var auction = await _context.Auctions.FindAsync([id.Value], ct);
        if (auction == null) return false;

        _context.Auctions.Remove(auction);
        await _context.SaveChangesAsync(ct);
        return true;
    }

    public async Task<Auction?> GetCurrentWinnerAsync(AuctionId id, CancellationToken ct = default)
    {
        return await _context.Auctions
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id, ct);
    }
}