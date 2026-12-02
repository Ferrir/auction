namespace Auction.Api.Functions.Bids;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class GetBidHistory
{
    private readonly BidService _bidService;
    private readonly ILogger<GetBidHistory> _logger;

    public GetBidHistory(BidService bidService, ILogger<GetBidHistory> logger)
    {
        _bidService = bidService;
        _logger = logger;
    }

    [Function("GetBidHistory")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "auctions/{id}/bids")] HttpRequestData req,
        string id)
    {
        if (!AuctionId.TryParse(id, out var auctionId))
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid auction ID");
        }

        var query = System.Web.HttpUtility.ParseQueryString(req.Url.Query);
        var page = int.TryParse(query["page"], out var parsedPage) ? parsedPage : 1;
        var pageSize = int.TryParse(query["pageSize"], out var parsedPageSize) ? parsedPageSize : 50;

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var bids = await _bidService.GetBidHistoryAsync(auctionId, page, pageSize);
        var totalCount = await _bidService.GetBidCountAsync(auctionId);

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            items = bids.Select(b => new
            {
                b.Id,
                b.AuctionId,
                b.BidderId,
                Amount = b.Amount.Amount,
                b.Status,
                b.AuctionVersion,
                b.PlacedAt,
                b.ConfirmedAt,
                b.RejectedReason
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

    private static async Task<HttpResponseData> CreateErrorResponse(HttpRequestData req, int statusCode, string title, string detail)
    {
        var response = req.CreateResponse((System.Net.HttpStatusCode)statusCode);
        await response.WriteAsJsonAsync(new { title, status = statusCode, detail });
        return response;
    }
}