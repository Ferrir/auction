namespace Auction.Api.Functions.Auctions;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.Enums;
using Auction.Api.Extensions;

public class GetAuctions
{
    private readonly AuctionService _auctionService;
    private readonly ILogger<GetAuctions> _logger;

    public GetAuctions(AuctionService auctionService, ILogger<GetAuctions> logger)
    {
        _auctionService = auctionService;
        _logger = logger;
    }

    [Function("GetAuctions")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "auctions")] HttpRequestData req)
    {
        var query = System.Web.HttpUtility.ParseQueryString(req.Url.Query);

        AuctionStatus? status = null;
        if (Enum.TryParse<AuctionStatus>(query["status"], true, out var parsedStatus))
            status = parsedStatus;

        DateTimeOffset? startAfter = null;
        if (DateTimeOffset.TryParse(query["startAfter"], out var parsedStart))
            startAfter = parsedStart;

        DateTimeOffset? endBefore = null;
        if (DateTimeOffset.TryParse(query["endBefore"], out var parsedEnd))
            endBefore = parsedEnd;

        Guid? sellerId = null;
        if (Guid.TryParse(query["sellerId"], out var parsedSellerId))
            sellerId = parsedSellerId;

        var page = int.TryParse(query["page"], out var parsedPage) ? parsedPage : 1;
        var pageSize = int.TryParse(query["pageSize"], out var parsedPageSize) ? parsedPageSize : 20;

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var (items, totalCount) = await _auctionService.GetAuctionsAsync(status, startAfter, endBefore, sellerId, page, pageSize);

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            items = items.Select(a => new
            {
                a.Id,
                a.Title,
                a.Description,
                StartingPrice = a.StartingPrice.Amount,
                CurrentPrice = a.CurrentPrice.Amount,
                ReservePrice = a.ReservePrice?.Amount,
                MinBidIncrement = a.MinBidIncrement.Amount,
                a.Status,
                a.StartTime,
                a.EndTime,
                a.SellerId,
                a.Version,
                a.CreatedAt
            }),
            pagination = new
            {
                page,
                pageSize,
                totalCount,
                totalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            }
        });
        return response;
    }
}