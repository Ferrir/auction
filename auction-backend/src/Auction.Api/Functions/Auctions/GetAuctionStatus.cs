namespace Auction.Api.Functions.Auctions;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class GetAuctionStatus
{
    private readonly AuctionService _auctionService;
    private readonly ILogger<GetAuctionStatus> _logger;

    public GetAuctionStatus(AuctionService auctionService, ILogger<GetAuctionStatus> logger)
    {
        _auctionService = auctionService;
        _logger = logger;
    }

    [Function("GetAuctionStatus")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "auctions/{id}/status")] HttpRequestData req,
        string id)
    {
        if (!AuctionId.TryParse(id, out var auctionId))
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid auction ID");
        }

        var auction = await _auctionService.GetAuctionStatusAsync(auctionId);
        if (auction == null)
        {
            return await CreateErrorResponse(req, 404, "Not Found", "Auction not found");
        }

        var now = DateTimeOffset.UtcNow;
        var isActive = auction.IsActiveAt(now);
        var hasEnded = auction.HasEnded(now);
        var timeRemaining = auction.TimeRemaining(now);

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            auction.Id,
            auction.Title,
            auction.Status,
            CurrentPrice = auction.CurrentPrice.Amount,
            ReservePrice = auction.ReservePrice?.Amount,
            ReserveMet = auction.HasReserveBeenMet(),
            auction.StartTime,
            auction.EndTime,
            IsActive = isActive,
            HasEnded = hasEnded,
            TimeRemaining = timeRemaining > TimeSpan.Zero ? timeRemaining.TotalSeconds : 0,
            auction.Version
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