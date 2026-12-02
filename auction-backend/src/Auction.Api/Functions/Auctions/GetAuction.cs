namespace Auction.Api.Functions.Auctions;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class GetAuction
{
    private readonly AuctionService _auctionService;
    private readonly ILogger<GetAuction> _logger;

    public GetAuction(AuctionService auctionService, ILogger<GetAuction> logger)
    {
        _auctionService = auctionService;
        _logger = logger;
    }

    [Function("GetAuction")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "auctions/{id}")] HttpRequestData req,
        string id)
    {
        if (!AuctionId.TryParse(id, out var auctionId))
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid auction ID");
        }

        var auction = await _auctionService.GetAuctionAsync(auctionId);
        if (auction == null)
        {
            return await CreateErrorResponse(req, 404, "Not Found", "Auction not found");
        }

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            auction.Id,
            auction.Title,
            auction.Description,
            StartingPrice = auction.StartingPrice.Amount,
            CurrentPrice = auction.CurrentPrice.Amount,
            ReservePrice = auction.ReservePrice?.Amount,
            MinBidIncrement = auction.MinBidIncrement.Amount,
            auction.Status,
            auction.StartTime,
            auction.EndTime,
            auction.SellerId,
            auction.WinnerId,
            auction.Version,
            auction.CreatedAt,
            auction.UpdatedAt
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