namespace Auction.Infrastructure.EventPublisher;

using StackExchange.Redis;
using System.Text.Json;
using Auction.Core.Interfaces;
using Auction.Core.Events;

public class RedisEventPublisher : IEventPublisher
{
    private readonly IConnectionMultiplexer _redis;
    private readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false
    };

    public RedisEventPublisher(IConnectionMultiplexer redis)
    {
        _redis = redis;
    }

    public async Task PublishAsync(AuctionCreatedEvent @event, CancellationToken ct = default)
    {
        var channel = $"auction:{@event.AuctionId}:events";
        var message = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(channel, message);
    }

    public async Task PublishAsync(BidPlacedEvent @event, CancellationToken ct = default)
    {
        var channel = $"auction:{@event.AuctionId}:bids";
        var message = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(channel, message);

        var eventChannel = $"auction:{@event.AuctionId}:events";
        var eventMessage = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(eventChannel, eventMessage);
    }

    public async Task PublishAsync(AuctionClosedEvent @event, CancellationToken ct = default)
    {
        var channel = $"auction:{@event.AuctionId}:status";
        var message = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(channel, message);

        var eventChannel = $"auction:{@event.AuctionId}:events";
        var eventMessage = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(eventChannel, eventMessage);
    }

    public async Task PublishAsync(AuctionFinishedEvent @event, CancellationToken ct = default)
    {
        var channel = $"auction:{@event.AuctionId}:status";
        var message = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(channel, message);

        var eventChannel = $"auction:{@event.AuctionId}:events";
        var eventMessage = JsonSerializer.Serialize(@event, _jsonOptions);
        await _redis.GetSubscriber().PublishAsync(eventChannel, eventMessage);
    }
}