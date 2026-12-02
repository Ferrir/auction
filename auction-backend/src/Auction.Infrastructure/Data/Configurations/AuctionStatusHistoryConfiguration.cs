namespace Auction.Infrastructure.Data.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Auction.Infrastructure.Data;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public class AuctionStatusHistoryConfiguration : IEntityTypeConfiguration<AuctionStatusHistory>
{
    public void Configure(EntityTypeBuilder<AuctionStatusHistory> builder)
    {
        builder.ToTable("auction_status_history");
        builder.HasKey(h => h.Id);
        builder.Property(h => h.Id).HasDefaultValueSql("gen_random_uuid()");
        builder.Property(h => h.AuctionId).HasConversion(
            id => id.Value,
            value => new AuctionId(value))
            .IsRequired();
        builder.Property(h => h.OldStatus).HasConversion<string>();
        builder.Property(h => h.NewStatus).HasConversion<string>().IsRequired();
        builder.Property(h => h.ChangedBy);
        builder.Property(h => h.ChangedAt).HasDefaultValueSql("NOW()");
        builder.Property(h => h.Reason).HasMaxLength(500);

        builder.HasOne<Auction>()
            .WithMany()
            .HasForeignKey(h => h.AuctionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(h => new { h.AuctionId, h.ChangedAt }).IsDescending(true);
    }
}