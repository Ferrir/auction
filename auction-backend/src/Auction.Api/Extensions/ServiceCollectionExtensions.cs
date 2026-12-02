namespace Auction.Api.Extensions;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using StackExchange.Redis;
using Auction.Core.Interfaces;
using Auction.Core.Services;
using Auction.Infrastructure.Data;
using Auction.Infrastructure.Repositories;
using Auction.Infrastructure.EventPublisher;
using Auction.Infrastructure.Lock;
using Auction.Infrastructure.SignalR;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddAuctionServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<SupabaseDbContext>(options =>
        {
            var connectionString = configuration.GetConnectionString("Supabase")
                ?? configuration["SUPABASE_CONNECTION_STRING"]
                ?? throw new InvalidOperationException("Supabase connection string not configured");

            options.UseNpgsql(connectionString, npgsqlOptions =>
            {
                npgsqlOptions.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null);
                npgsqlOptions.CommandTimeout(30);
            });
        });

        services.AddSingleton<IConnectionMultiplexer>(sp =>
        {
            var redisConnection = configuration.GetConnectionString("Redis")
                ?? configuration["REDIS_CONNECTION"]
                ?? "localhost:6379";

            var config = ConfigurationOptions.Parse(redisConnection);
            config.AbortOnConnectFail = false;
            config.ConnectRetry = 3;
            config.ConnectTimeout = 5000;
            config.SyncTimeout = 5000;

            return ConnectionMultiplexer.Connect(config);
        });

        services.AddSignalR()
            .AddStackExchangeRedis(sp => sp.GetRequiredService<IConnectionMultiplexer>(), options =>
            {
                options.Configuration.AbortOnConnectFail = false;
            });

        services.AddScoped<IAuctionRepository, AuctionRepository>();
        services.AddScoped<IBidRepository, BidRepository>();
        services.AddScoped<IEventPublisher, RedisEventPublisher>();
        services.AddScoped<IEventPublisher, SignalREventPublisher>();
        services.AddScoped<IOptimisticLock, RedisOptimisticLock>();

        services.AddScoped<AuctionService>();
        services.AddScoped<BidService>();
        services.AddScoped<OptimisticLockService>();

        return services;
    }
}