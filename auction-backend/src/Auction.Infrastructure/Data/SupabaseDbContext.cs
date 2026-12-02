namespace Auction.Infrastructure.Data;

using Microsoft.EntityFrameworkCore;
using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Infrastructure.Data.Configurations;

public class SupabaseDbContext : DbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Auction> Auctions => Set<Auction>();
    public DbSet<Bid> Bids => Set<Bid>();
    public DbSet<AuctionStatusHistory> AuctionStatusHistories => Set<AuctionStatusHistory>();

    public SupabaseDbContext(DbContextOptions<SupabaseDbContext> options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfiguration(new UserConfiguration());
        modelBuilder.ApplyConfiguration(new AuctionConfiguration());
        modelBuilder.ApplyConfiguration(new BidConfiguration());
        modelBuilder.ApplyConfiguration(new AuctionStatusHistoryConfiguration());

        modelBuilder.HasPostgresEnum<AuctionStatus>();
        modelBuilder.HasPostgresEnum<BidStatus>();
    }

    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        var entries = ChangeTracker.Entries()
            .Where(e => e.Entity is User || e.Entity is Auction)
            .Select(e => e.Entity)
            .OfType<dynamic>();

        foreach (var entity in entries)
        {
            entity.UpdatedAt = DateTimeOffset.UtcNow;
        }

        return await base.SaveChangesAsync(ct);
    }
}

public class AuctionStatusHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public AuctionId AuctionId { get; set; }
    public AuctionStatus? OldStatus { get; set; }
    public AuctionStatus NewStatus { get; set; }
    public Guid? ChangedBy { get; set; }
    public DateTimeOffset ChangedAt { get; set; } = DateTimeOffset.UtcNow;
    public string? Reason { get; set; }
}