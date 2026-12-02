namespace Auction.Api.Functions.SignalR;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Auction.Infrastructure.SignalR;

public class AuctionHubFunction
{
    private readonly ILogger<AuctionHubFunction> _logger;

    public AuctionHubFunction(ILogger<AuctionHubFunction> logger)
    {
        _logger = logger;
    }

    [Function("AuctionHub")]
    public void Run([SignalRTrigger] InvocationContext context)
    {
        _logger.LogDebug("SignalR invocation: {Category} {Event}", context.Category, context.Event);
    }
}