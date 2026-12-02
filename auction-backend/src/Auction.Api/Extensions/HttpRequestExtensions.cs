namespace Auction.Api.Extensions;

using System.Security.Claims;
using Microsoft.AspNetCore.Http;

public static class HttpRequestExtensions
{
    public static Guid? GetUserId(this HttpRequest request)
    {
        var userIdClaim = request.HttpContext.User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim != null && Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return userId;
        }
        return null;
    }

    public static string? GetUserEmail(this HttpRequest request)
    {
        return request.HttpContext.User.FindFirst(ClaimTypes.Email)?.Value;
    }

    public static string? GetUserName(this HttpRequest request)
    {
        return request.HttpContext.User.FindFirst(ClaimTypes.Name)?.Value;
    }

    public static bool IsAuthenticated(this HttpRequest request)
    {
        return request.HttpContext.User.Identity?.IsAuthenticated ?? false;
    }

    public static string GetIdempotencyKey(this HttpRequest request)
    {
        return request.Headers["Idempotency-Key"].FirstOrDefault() ?? Guid.NewGuid().ToString();
    }
}