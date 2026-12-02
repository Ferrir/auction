namespace Auction.Infrastructure.Data.Configurations;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;

public class AuctionConfiguration : IEntityTypeConfiguration<Auction>
{
    public void Configure(EntityTypeBuilder<Auction> builder)
    {
        builder.ToTable("auctions");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasConversion(
            id => id.Value,
            value => new AuctionId(value))
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(a => a.Title).IsRequired().HasMaxLength(200);
        builder.Property(a => a.Description).HasColumnType("text");
        builder.Property(a => a.StartingPrice).HasConversion(
            m => m.Amount,
            value => Money.Create(value))
            .HasColumnType("decimal(19,4)")
            .IsRequired();
        builder.Property(a => a.CurrentPrice).HasConversion(
            m => m.Amount,
            value => Money.Create(value))
            .HasColumnType("decimal(19,4)")
            .IsRequired();
        builder.Property(a => a.ReservePrice).HasConversion(
            m => m != null ? (decimal?)m.Amount : null,
            value => value.HasValue ? Money.Create(value.Value) : null)
            .HasColumnType("decimal(19,4)");
        builder.Property(a => a.MinBidIncrement).HasConversion(
            m => m.Amount,
            value => Money.Create(value))
            .HasColumnType("decimal(19,4)")
            .IsRequired()
            .HasDefaultValueSql("1.00");
        builder.Property(a => a.Status).HasConversion<string>().IsRequired().HasDefaultValue(AuctionStatus.Draft);
        builder.Property(a => a.StartTime).IsRequired();
        builder.Property(a => a.EndTime).IsRequired();
        builder.Property(a => a.SellerId).IsRequired();
        builder.Property(a => a.WinnerId);
        builder.Property(a => a.Version).IsRequired().HasDefaultValue(0L).IsConcurrencyToken();
        builder.Property(a => a.CreatedAt).HasDefaultValueSql("NOW()");
        builder.Property(a => a.UpdatedAt).HasDefaultValueSql("NOW()");

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(a => a.SellerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(a => a.WinnerId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(a => a.Status);
        builder.HasIndex(a => a.SellerId);
        builder.HasIndex(a => new { a.StartTime, a.EndTime });
        builder.HasIndex(a => new { a.Status, a.EndTime });
    }
}