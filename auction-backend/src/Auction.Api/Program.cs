using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Identity.Web;
using Auction.Api.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults(worker =>
    {
        worker.UseMiddleware<Auction.Api.Middleware.ErrorHandlingMiddleware>();
        worker.UseMiddleware<Auction.Api.Middleware.ValidationMiddleware>();
        worker.UseWhen(
            context => context.FunctionDefinition.Name.StartsWith("PlaceBid") ||
                       context.FunctionDefinition.Name.StartsWith("CloseAuction"),
            app => app.Use(async (context, next) =>
            {
                var idempotencyKey = context.GetIdempotencyKey();
                context.Items["IdempotencyKey"] = idempotencyKey;
                await next(context);
            }));
    })
    .ConfigureServices((context, services) =>
    {
        services.AddAuctionServices(context.Configuration);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddMicrosoftIdentityWebApi(options =>
            {
                context.Configuration.Bind("AzureAd", options);
                options.TokenValidationParameters.ValidateIssuer = true;
                options.TokenValidationParameters.ValidIssuer = context.Configuration["JWT_ISSUER"];
                options.TokenValidationParameters.ValidateAudience = true;
                options.TokenValidationParameters.ValidAudience = context.Configuration["JWT_AUDIENCE"];
            }, options => { });

        services.AddAuthorization(options =>
        {
            options.AddPolicy("CanBid", policy => policy.RequireClaim("scope", "auctions.write"));
            options.AddPolicy("CanManageAuctions", policy => policy.RequireClaim("scope", "auctions.manage"));
        });

        services.AddCors(options =>
        {
            options.AddDefaultPolicy(policy =>
            {
                var allowedOrigins = context.Configuration["CORS_ALLOWED_ORIGINS"]?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    ?? ["http://localhost:4200"];

                policy.WithOrigins(allowedOrigins)
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            });
        });

        services.AddSignalR(options =>
        {
            options.EnableDetailedErrors = true;
            options.MaximumReceiveMessageSize = 32 * 1024;
        });
    })
    .Build();

host.Run();