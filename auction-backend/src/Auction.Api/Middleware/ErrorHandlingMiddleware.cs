namespace Auction.Api.Middleware;

using Microsoft.AspNetCore.Http;
using System.Text.Json;
using Microsoft.Extensions.Logging;

public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("Version mismatch") || ex.Message.Contains("Concurrency conflict"))
        {
            _logger.LogWarning(ex, "Concurrency conflict for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status409Conflict, "Concurrency conflict", ex.Message);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("lock"))
        {
            _logger.LogWarning(ex, "Lock acquisition failed for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status409Conflict, "Resource busy", "Unable to acquire lock. Please retry.");
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Invalid operation for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status400BadRequest, "Invalid operation", ex.Message);
        }
        catch (KeyNotFoundException ex)
        {
            _logger.LogWarning(ex, "Resource not found for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status404NotFound, "Not found", ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex, "Unauthorized access for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status500InternalServerError, "Internal server error", "An unexpected error occurred");
        }
    }

    private static async Task WriteErrorResponse(HttpContext context, int statusCode, string title, string detail)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        var problem = new
        {
            type = "https://tools.ietf.org/html/rfc7231#section-6.5.1",
            title,
            status = statusCode,
            detail,
            instance = context.Request.Path
        };

        await context.Response.WriteAsJsonAsync(problem);
    }
}