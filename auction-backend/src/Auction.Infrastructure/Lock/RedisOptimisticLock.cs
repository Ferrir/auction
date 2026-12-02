namespace Auction.Infrastructure.Lock;

using StackExchange.Redis;
using Auction.Core.Interfaces;

public class RedisOptimisticLock : IOptimisticLock
{
    private readonly IDatabase _database;
    private const string LockPrefix = "lock:";
    private const string VersionPrefix = "version:";

    public RedisOptimisticLock(IConnectionMultiplexer redis)
    {
        _database = redis.GetDatabase();
    }

    public async Task<bool> TryAcquireLockAsync(string resource, TimeSpan ttl, CancellationToken ct = default)
    {
        var lockKey = $"{LockPrefix}{resource}";
        var lockValue = Guid.NewGuid().ToString("N");

        var result = await _database.StringSetAsync(lockKey, lockValue, ttl, When.NotExists);
        return result;
    }

    public async Task ReleaseLockAsync(string resource, string lockValue, CancellationToken ct = default)
    {
        var lockKey = $"{LockPrefix}{resource}";
        var script = @"
            if redis.call('get', KEYS[1]) == ARGV[1] then
                return redis.call('del', KEYS[1])
            else
                return 0
            end";

        await _database.ScriptEvaluateAsync(script, new RedisKey[] { lockKey }, new RedisValue[] { lockValue });
    }

    public async Task<long?> GetVersionAsync(string resource, CancellationToken ct = default)
    {
        var versionKey = $"{VersionPrefix}{resource}";
        var value = await _database.StringGetAsync(versionKey);
        return value.HasValue ? (long?)long.Parse(value!) : null;
    }

    public async Task<bool> SetVersionAsync(string resource, long version, TimeSpan ttl, CancellationToken ct = default)
    {
        var versionKey = $"{VersionPrefix}{resource}";
        return await _database.StringSetAsync(versionKey, version.ToString(), ttl);
    }
}