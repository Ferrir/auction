namespace Auction.Api.Functions.Bids;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class GetCurrentBid
{
    private readonly BidService _bidService;
    private readonly ILogger<GetCurrentBid> _logger;

    public GetCurrentBid(BidService bidService, ILogger<GetCurrentBid> logger)
    {
        _bidService = bidService;
        _logger = logger;
    }

    [Function("GetCurrentBid")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "auctions/{id}/bids/current")] HttpRequestData req,
        string id)
    {
        if (!AuctionId.TryParse(id, out var auctionId))
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid auction ID");
        }

        var bid = await _bidService.GetCurrentBidAsync(auctionId);
        if (bid == null)
        {
            return await CreateErrorResponse(req, 404, "Not Found", "No current bid for this auction");
        }

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            bid.Id,
            bid.AuctionId,
            bid.BidderId,
            Amount = bid.Amount.Amount,
            bid.Status,
            bid.AuctionVersion,
            bid.PlacedAt,
            bid.ConfirmedAt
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