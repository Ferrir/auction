namespace Auction.Api.Functions.SignalR;

using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;
using Auction.Api.Extensions;

public class Negotiate
{
    private readonly ILogger<Negotiate> _logger;

    public Negotiate(ILogger<Negotiate> logger)
    {
        _logger = logger;
    }

    [Function("Negotiate")]
    public HttpResponseData Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "signalr/negotiate")] HttpRequestData req,
        [SignalRConnectionInfoInput(HubName = "auction", UserId = "{headers.x-ms-client-principal-id}")] string connectionInfo)
    {
        var userId = req.GetUserId();
        _logger.LogDebug("SignalR negotiate for user {UserId}", userId);

        var response = req.CreateResponse(System.Net.HttpStatusCode.OK);
        response.Headers.Add("Content-Type", "application/json");
        response.WriteString(connectionInfo);
        return response;
    }
}