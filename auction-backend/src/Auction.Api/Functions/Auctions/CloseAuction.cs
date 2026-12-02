namespace Auction.Api.Functions.Auctions;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class CloseAuction
{
    private readonly AuctionService _auctionService;
    private readonly ILogger<CloseAuction> _logger;

    public CloseAuction(AuctionService auctionService, ILogger<CloseAuction> logger)
    {
        _auctionService = auctionService;
        _logger = logger;
    }

    [Function("CloseAuction")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.User, "post", Route = "auctions/{id}/close")] HttpRequestData req,
        string id)
    {
        var userId = req.GetUserId();
        if (!userId.HasValue)
        {
            return await CreateErrorResponse(req, 401, "Unauthorized", "User not authenticated");
        }

        if (!AuctionId.TryParse(id, out var auctionId))
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid auction ID");
        }

        var auction = await _auctionService.GetAuctionAsync(auctionId);
        if (auction == null)
        {
            return await CreateErrorResponse(req, 404, "Not Found", "Auction not found");
        }

        if (auction.SellerId != userId.Value)
        {
            return await CreateErrorResponse(req, 403, "Forbidden", "Only the seller can close this auction");
        }

        var closedAuction = await _auctionService.CloseAuctionAsync(auctionId);
        if (closedAuction == null)
        {
            return await CreateErrorResponse(req, 400, "Invalid Operation", "Auction cannot be closed in its current state");
        }

        _logger.LogInformation("Auction closed: {AuctionId} by user {UserId}", auctionId, userId);

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new
        {
            closedAuction.Id,
            closedAuction.Title,
            closedAuction.Status,
            FinalPrice = closedAuction.CurrentPrice.Amount,
            ReserveMet = closedAuction.HasReserveBeenMet(),
            closedAuction.Version,
            closedAuction.UpdatedAt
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