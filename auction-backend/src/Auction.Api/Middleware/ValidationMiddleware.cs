namespace Auction.Api.Middleware;

using Microsoft.AspNetCore.Http;
using System.Text.Json;
using FluentValidation;

public class ValidationMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ValidationMiddleware> _logger;

    public ValidationMiddleware(RequestDelegate next, ILogger<ValidationMiddleware> logger)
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
        catch (ValidationException ex)
        {
            _logger.LogWarning(ex, "Validation failed for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status400BadRequest, "Validation failed", ex.Errors);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Invalid argument for {Path}", context.Request.Path);
            await WriteErrorResponse(context, StatusCodes.Status400BadRequest, "Invalid request", new[] { new { PropertyName = "", ErrorMessage = ex.Message } });
        }
    }

    private static async Task WriteErrorResponse(HttpContext context, int statusCode, string title, IEnumerable<object> errors)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        var problem = new
        {
            type = "https://tools.ietf.org/html/rfc7231#section-6.5.1",
            title,
            status = statusCode,
            errors = errors.Select(e => new
            {
                field = GetPropertyName(e),
                message = GetErrorMessage(e)
            })
        };

        await context.Response.WriteAsJsonAsync(problem);
    }

    private static string GetPropertyName(object error)
    {
        var prop = error.GetType().GetProperty("PropertyName");
        return prop?.GetValue(error)?.ToString() ?? "";
    }

    private static string GetErrorMessage(object error)
    {
        var prop = error.GetType().GetProperty("ErrorMessage");
        return prop?.GetValue(error)?.ToString() ?? error.ToString() ?? "";
    }
}