namespace Auction.Core.Services;

using Auction.Core.Entities;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Core.Interfaces;
using Auction.Core.Events;

public class BidService
{
    private readonly IAuctionRepository _auctionRepository;
    private readonly IBidRepository _bidRepository;
    private readonly IEventPublisher _eventPublisher;
    private readonly IOptimisticLock _optimisticLock;

    public BidService(
        IAuctionRepository auctionRepository,
        IBidRepository bidRepository,
        IEventPublisher eventPublisher,
        IOptimisticLock optimisticLock)
    {
        _auctionRepository = auctionRepository;
        _bidRepository = bidRepository;
        _eventPublisher = eventPublisher;
        _optimisticLock = optimisticLock;
    }

    public async Task<(Bid Bid, Auction Auction)?> PlaceBidAsync(
        AuctionId auctionId,
        Guid bidderId,
        Money amount,
        long expectedVersion,
        CancellationToken ct = default)
    {
        var lockResource = $"auction:{auctionId}:bid";
        var lockAcquired = await _optimisticLock.TryAcquireLockAsync(lockResource, TimeSpan.FromMilliseconds(100), ct);
        if (!lockAcquired)
        {
            throw new InvalidOperationException("Could not acquire lock for bid placement. Please retry.");
        }

        try
        {
            var auction = await _auctionRepository.GetByIdAsync(auctionId, ct);
            if (auction == null)
                throw new InvalidOperationException("Auction not found");

            if (!auction.TryPlaceBid(amount, bidderId, expectedVersion, out var errorMessage))
            {
                throw new InvalidOperationException(errorMessage);
            }

            var bid = Bid.Create(auctionId, bidderId, amount, expectedVersion);
            await _bidRepository.AddAsync(bid, ct);

            var updateSuccess = await _auctionRepository.UpdateAsync(auction, expectedVersion, ct);
            if (!updateSuccess)
            {
                throw new InvalidOperationException("Concurrency conflict: auction was modified by another request. Please retry with the latest version.");
            }

            bid.Accept();
            await _bidRepository.UpdateAsync(bid, ct);

            await _eventPublisher.PublishAsync(new BidPlacedEvent(
                auction.Id,
                bid.Id,
                bid.BidderId,
                bid.Amount,
                auction.CurrentPrice,
                auction.Version,
                auction.HasReserveBeenMet()), ct);

            return (bid, auction);
        }
        finally
        {
            await _optimisticLock.ReleaseLockAsync(lockResource, string.Empty, ct);
        }
    }

    public async Task<IReadOnlyList<Bid>> GetBidHistoryAsync(
        AuctionId auctionId,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default)
        => await _bidRepository.GetByAuctionIdAsync(auctionId, page, pageSize, ct);

    public async Task<Bid?> GetCurrentBidAsync(AuctionId auctionId, CancellationToken ct = default)
        => await _bidRepository.GetCurrentWinningBidAsync(auctionId, ct);

    public async Task<IReadOnlyList<Bid>> GetUserBidsAsync(
        Guid bidderId,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default)
        => await _bidRepository.GetByBidderIdAsync(bidderId, page, pageSize, ct);

    public async Task<int> GetBidCountAsync(AuctionId auctionId, CancellationToken ct = default)
        => await _bidRepository.CountByAuctionAsync(auctionId, ct);
}