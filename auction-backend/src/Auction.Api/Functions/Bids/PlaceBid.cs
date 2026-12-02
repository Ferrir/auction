namespace Auction.Api.Functions.Bids;

using System.ComponentModel.DataAnnotations;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Api.Extensions;

public class PlaceBid
{
    private readonly BidService _bidService;
    private readonly ILogger<PlaceBid> _logger;

    public PlaceBid(BidService bidService, ILogger<PlaceBid> logger)
    {
        _bidService = bidService;
        _logger = logger;
    }

    [Function("PlaceBid")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.User, "post", Route = "auctions/{id}/bids")] HttpRequestData req,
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

        var request = await req.ReadFromJsonAsync<PlaceBidRequest>();
        if (request == null)
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid request body");
        }

        try
        {
            var result = await _bidService.PlaceBidAsync(
                auctionId,
                userId.Value,
                Money.Create(request.Amount),
                request.ExpectedVersion);

            if (result == null)
            {
                return await CreateErrorResponse(req, 409, "Conflict", "Failed to place bid");
            }

            var (bid, auction) = result.Value;

            _logger.LogInformation("Bid placed: {BidId} for auction {AuctionId} by user {UserId}", bid.Id, auctionId, userId);

            var response = req.CreateResponse(System.Net.HttpStatusCode.Created);
            await response.WriteAsJsonAsync(new
            {
                bid.Id,
                bid.AuctionId,
                bid.BidderId,
                Amount = bid.Amount.Amount,
                bid.Status,
                bid.AuctionVersion,
                bid.PlacedAt,
                Auction = new
                {
                    auction.Id,
                    auction.CurrentPrice,
                    auction.Version,
                    ReserveMet = auction.HasReserveBeenMet()
                }
            });
            return response;
        }
        catch (InvalidOperationException ex)
        {
            if (ex.Message.Contains("Version mismatch") || ex.Message.Contains("Concurrency conflict"))
            {
                return await CreateErrorResponse(req, 409, "Conflict", ex.Message);
            }
            if (ex.Message.Contains("lock"))
            {
                return await CreateErrorResponse(req, 409, "Conflict", "Resource busy, please retry");
            }
            return await CreateErrorResponse(req, 400, "Invalid Operation", ex.Message);
        }
        catch (ArgumentException ex)
        {
            return await CreateErrorResponse(req, 400, "Invalid Request", ex.Message);
        }
    }

    private static async Task<HttpResponseData> CreateErrorResponse(HttpRequestData req, int statusCode, string title, string detail)
    {
        var response = req.CreateResponse((System.Net.HttpStatusCode)statusCode);
        await response.WriteAsJsonAsync(new { title, status = statusCode, detail });
        return response;
    }

    public record PlaceBidRequest(
        [Required] decimal Amount,
        [Required] long ExpectedVersion
    );
}