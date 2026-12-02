namespace Auction.Infrastructure.Data.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public class BidConfiguration : IEntityTypeConfiguration<Bid>
{
    public void Configure(EntityTypeBuilder<Bid> builder)
    {
        builder.ToTable("bids");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).HasConversion(
            id => id.Value,
            value => new BidId(value))
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(b => b.AuctionId).HasConversion(
            id => id.Value,
            value => new AuctionId(value))
            .IsRequired();
        builder.Property(b => b.BidderId).IsRequired();
        builder.Property(b => b.Amount).HasConversion(
            m => m.Amount,
            value => Money.Create(value))
            .HasColumnType("decimal(19,4)")
            .IsRequired();
        builder.Property(b => b.Status).HasConversion<string>().IsRequired().HasDefaultValue(BidStatus.Pending);
        builder.Property(b => b.AuctionVersion).IsRequired();
        builder.Property(b => b.PlacedAt).HasDefaultValueSql("NOW()");
        builder.Property(b => b.ConfirmedAt);
        builder.Property(b => b.RejectedReason).HasMaxLength(500);

        builder.HasOne<Auction>()
            .WithMany()
            .HasForeignKey(b => b.AuctionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(b => b.BidderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(b => new { b.AuctionId, b.PlacedAt }).IsDescending(true);
        builder.HasIndex(b => b.BidderId);
        builder.HasIndex(b => new { b.AuctionId, b.AuctionVersion });
        builder.HasIndex(b => new { b.AuctionId, b.BidderId, b.AuctionVersion }).IsUnique();
    }
}