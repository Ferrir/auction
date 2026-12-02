namespace Auction.Core.Services;

using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Core.Interfaces;
using Auction.Core.Events;

public class AuctionService
{
    private readonly IAuctionRepository _auctionRepository;
    private readonly IEventPublisher _eventPublisher;

    public AuctionService(IAuctionRepository auctionRepository, IEventPublisher eventPublisher)
    {
        _auctionRepository = auctionRepository;
        _eventPublisher = eventPublisher;
    }

    public async Task<Auction> CreateAuctionAsync(
        string title,
        string? description,
        Money startingPrice,
        Money? reservePrice,
        Money minBidIncrement,
        DateTimeOffset startTime,
        DateTimeOffset endTime,
        Guid sellerId,
        CancellationToken ct = default)
    {
        var auction = Auction.Create(title, description, startingPrice, reservePrice, minBidIncrement, startTime, endTime, sellerId);
        await _auctionRepository.AddAsync(auction, ct);

        await _eventPublisher.PublishAsync(new AuctionCreatedEvent(
            auction.Id,
            auction.Title,
            auction.StartingPrice,
            auction.ReservePrice,
            auction.MinBidIncrement,
            auction.StartTime,
            auction.EndTime,
            auction.SellerId), ct);

        return auction;
    }

    public async Task<Auction?> GetAuctionAsync(AuctionId id, CancellationToken ct = default)
        => await _auctionRepository.GetByIdAsync(id, ct);

    public async Task<Auction?> GetAuctionWithBidsAsync(AuctionId id, CancellationToken ct = default)
        => await _auctionRepository.GetByIdWithBidsAsync(id, ct);

    public async Task<(IReadOnlyList<Auction> Items, int TotalCount)> GetAuctionsAsync(
        AuctionStatus? status = null,
        DateTimeOffset? startAfter = null,
        DateTimeOffset? endBefore = null,
        Guid? sellerId = null,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default)
    {
        var items = await _auctionRepository.GetAllAsync(status, startAfter, endBefore, sellerId, page, pageSize, ct);
        var totalCount = await _auctionRepository.CountAsync(status, startAfter, endBefore, sellerId, ct);
        return (items, totalCount);
    }

    public async Task<Auction?> OpenAuctionAsync(AuctionId id, CancellationToken ct = default)
    {
        var auction = await _auctionRepository.GetByIdAsync(id, ct);
        if (auction == null) return null;

        auction.Open();
        await _auctionRepository.UpdateAsync(auction, auction.Version - 1, ct);
        return auction;
    }

    public async Task<Auction?> CloseAuctionAsync(AuctionId id, CancellationToken ct = default)
    {
        var auction = await _auctionRepository.GetByIdWithBidsAsync(id, ct);
        if (auction == null) return null;

        auction.Close();
        await _auctionRepository.UpdateAsync(auction, auction.Version - 1, ct);

        var winner = await _auctionRepository.GetCurrentWinnerAsync(id, ct);
        await _eventPublisher.PublishAsync(new AuctionClosedEvent(
            auction.Id,
            auction.CurrentPrice,
            auction.HasReserveBeenMet(),
            winner?.BidderId), ct);

        return auction;
    }

    public async Task<Auction?> FinishAuctionAsync(AuctionId id, CancellationToken ct = default)
    {
        var auction = await _auctionRepository.GetByIdWithBidsAsync(id, ct);
        if (auction == null) return null;

        var winner = await _auctionRepository.GetCurrentWinnerAsync(id, ct);
        auction.Finish(winner?.BidderId);
        await _auctionRepository.UpdateAsync(auction, auction.Version - 1, ct);

        await _eventPublisher.PublishAsync(new AuctionFinishedEvent(
            auction.Id,
            auction.CurrentPrice,
            auction.HasReserveBeenMet(),
            winner?.BidderId), ct);

        return auction;
    }

    public async Task<Auction?> CancelAuctionAsync(AuctionId id, CancellationToken ct = default)
    {
        var auction = await _auctionRepository.GetByIdAsync(id, ct);
        if (auction == null) return null;

        auction.Cancel();
        await _auctionRepository.UpdateAsync(auction, auction.Version - 1, ct);
        return auction;
    }

    public async Task<Auction?> GetAuctionStatusAsync(AuctionId id, CancellationToken ct = default)
        => await _auctionRepository.GetByIdAsync(id, ct);
}