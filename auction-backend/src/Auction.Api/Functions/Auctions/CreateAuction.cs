namespace Auction.Api.Functions.Auctions;

using System.ComponentModel.DataAnnotations;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Auction.Core.Services;
using Auction.Core.ValueObjects;
using Auction.Core.Enums;
using Auction.Api.Extensions;

public class CreateAuction
{
    private readonly AuctionService _auctionService;
    private readonly ILogger<CreateAuction> _logger;

    public CreateAuction(AuctionService auctionService, ILogger<CreateAuction> logger)
    {
        _auctionService = auctionService;
        _logger = logger;
    }

    [Function("CreateAuction")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.User, "post", Route = "auctions")] HttpRequestData req)
    {
        var userId = req.GetUserId();
        if (!userId.HasValue)
        {
            return await CreateErrorResponse(req, 401, "Unauthorized", "User not authenticated");
        }

        var request = await req.ReadFromJsonAsync<CreateAuctionRequest>();
        if (request == null)
        {
            return await CreateErrorResponse(req, 400, "Bad Request", "Invalid request body");
        }

        try
        {
            var auction = await _auctionService.CreateAuctionAsync(
                request.Title,
                request.Description,
                Money.Create(request.StartingPrice),
                request.ReservePrice.HasValue ? Money.Create(request.ReservePrice.Value) : null,
                Money.Create(request.MinBidIncrement),
                request.StartTime,
                request.EndTime,
                userId.Value);

            _logger.LogInformation("Auction created: {AuctionId} by user {UserId}", auction.Id, userId);

            var response = req.CreateResponse(System.Net.HttpStatusCode.Created);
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
                auction.Version,
                auction.CreatedAt
            });
            return response;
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

    public record CreateAuctionRequest(
        [Required] string Title,
        string? Description,
        [Required] decimal StartingPrice,
        decimal? ReservePrice,
        [Required] decimal MinBidIncrement,
        [Required] DateTimeOffset StartTime,
        [Required] DateTimeOffset EndTime
    );
}