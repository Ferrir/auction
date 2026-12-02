namespace Auction.Core.Tests.Entities;

using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using FluentAssertions;
using Xunit;

public class AuctionTests
{
    [Fact]
    public void Create_ValidAuction_ReturnsAuction()
    {
        // Arrange
        var sellerId = Guid.NewGuid();
        var startTime = DateTimeOffset.UtcNow.AddHours(1);
        var endTime = startTime.AddDays(7);

        // Act
        var auction = Auction.Create(
            "Test Auction",
            "Description",
            Money.Create(100),
            Money.Create(200),
            Money.Create(10),
            startTime,
            endTime,
            sellerId);

        // Assert
        auction.Should().NotBeNull();
        auction.Title.Should().Be("Test Auction");
        auction.StartingPrice.Should().Be(Money.Create(100));
        auction.CurrentPrice.Should().Be(Money.Create(100));
        auction.ReservePrice.Should().Be(Money.Create(200));
        auction.MinBidIncrement.Should().Be(Money.Create(10));
        auction.Status.Should().Be(AuctionStatus.Draft);
        auction.SellerId.Should().Be(sellerId);
        auction.Version.Should().Be(0);
    }

    [Fact]
    public void Create_InvalidStartingPrice_Throws()
    {
        var sellerId = Guid.NewGuid();
        var startTime = DateTimeOffset.UtcNow.AddHours(1);
        var endTime = startTime.AddDays(7);

        var act = () => Auction.Create(
            "Test",
            null,
            Money.Zero,
            null,
            Money.Create(10),
            startTime,
            endTime,
            sellerId);

        act.Should().Throw<ArgumentException>()
            .WithMessage("*Starting price must be greater than zero*");
    }

    [Fact]
    public void Create_EndTimeBeforeStartTime_Throws()
    {
        var sellerId = Guid.NewGuid();
        var startTime = DateTimeOffset.UtcNow.AddHours(1);
        var endTime = startTime.AddHours(-1);

        var act = () => Auction.Create(
            "Test",
            null,
            Money.Create(100),
            null,
            Money.Create(10),
            startTime,
            endTime,
            sellerId);

        act.Should().Throw<ArgumentException>()
            .WithMessage("*End time must be after start time*");
    }

    [Fact]
    public void Open_DraftAuction_ChangesStatusToOpen()
    {
        var auction = CreateValidAuction();
        auction.Open();

        auction.Status.Should().Be(AuctionStatus.Open);
        auction.Version.Should().Be(1);
    }

    [Fact]
    public void Open_NonDraftAuction_Throws()
    {
        var auction = CreateValidAuction();
        auction.Open();

        var act = () => auction.Open();

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*Cannot open auction with status Open*");
    }

    [Fact]
    public void Close_OpenAuction_ChangesStatusToClosed()
    {
        var auction = CreateValidAuction();
        auction.Open();
        auction.Close();

        auction.Status.Should().Be(AuctionStatus.Closed);
        auction.Version.Should().Be(2);
    }

    [Fact]
    public void TryPlaceBid_ValidBid_ReturnsTrue()
    {
        var auction = CreateValidAuction();
        auction.Open();
        var bidderId = Guid.NewGuid();

        var result = auction.TryPlaceBid(Money.Create(150), bidderId, 1, out var error);

        result.Should().BeTrue();
        error.Should().BeNull();
        auction.CurrentPrice.Should().Be(Money.Create(150));
        auction.Version.Should().Be(2);
    }

    [Fact]
    public void TryPlaceBid_BelowMinimum_ReturnsFalse()
    {
        var auction = CreateValidAuction();
        auction.Open();
        var bidderId = Guid.NewGuid();

        var result = auction.TryPlaceBid(Money.Create(105), bidderId, 1, out var error);

        result.Should().BeFalse();
        error.Should().Contain("at least");
    }

    [Fact]
    public void TryPlaceBid_WrongVersion_ReturnsFalse()
    {
        var auction = CreateValidAuction();
        auction.Open();
        var bidderId = Guid.NewGuid();

        var result = auction.TryPlaceBid(Money.Create(150), bidderId, 999, out var error);

        result.Should().BeFalse();
        error.Should().Contain("Version mismatch");
    }

    [Fact]
    public void TryPlaceBid_SellerCannotBid_ReturnsFalse()
    {
        var sellerId = Guid.NewGuid();
        var auction = CreateValidAuction(sellerId);
        auction.Open();

        var result = auction.TryPlaceBid(Money.Create(150), sellerId, 1, out var error);

        result.Should().BeFalse();
        error.Should().Contain("Seller cannot bid");
    }

    [Fact]
    public void HasReserveBeenMet_NoReserve_ReturnsTrue()
    {
        var auction = CreateValidAuction(reservePrice: null);
        auction.HasReserveBeenMet().Should().BeTrue();
    }

    [Fact]
    public void HasReserveBeenMet_ReserveMet_ReturnsTrue()
    {
        var auction = CreateValidAuction(reservePrice: Money.Create(200));
        auction.Open();
        auction.TryPlaceBid(Money.Create(250), Guid.NewGuid(), 1, out _);
        auction.HasReserveBeenMet().Should().BeTrue();
    }

    [Fact]
    public void HasReserveBeenMet_ReserveNotMet_ReturnsFalse()
    {
        var auction = CreateValidAuction(reservePrice: Money.Create(500));
        auction.Open();
        auction.TryPlaceBid(Money.Create(300), Guid.NewGuid(), 1, out _);
        auction.HasReserveBeenMet().Should().BeFalse();
    }

    private static Auction CreateValidAuction(
        Guid? sellerId = null,
        Money? reservePrice = Money.Create(200))
    {
        return Auction.Create(
            "Test Auction",
            "Description",
            Money.Create(100),
            reservePrice,
            Money.Create(10),
            DateTimeOffset.UtcNow.AddHours(1),
            DateTimeOffset.UtcNow.AddDays(7),
            sellerId ?? Guid.NewGuid());
    }
}