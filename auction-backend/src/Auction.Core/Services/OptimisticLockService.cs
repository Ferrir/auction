namespace Auction.Core.Services;

using Auction.Core.Interfaces;

public class OptimisticLockService : IOptimisticLock
{
    private readonly IDatabase _database;

    public OptimisticLockService(IDatabase database)
    {
        _database = database;
    }

    public async Task<bool> TryAcquireLockAsync(string resource, TimeSpan ttl, CancellationToken ct = default)
    {
        var lockKey = $"lock:{resource}";
        var lockValue = Guid.NewGuid().ToString("N");

        var result = await _database.StringSetAsync(lockKey, lockValue, ttl, When.NotExists);
        return result;
    }

    public async Task ReleaseLockAsync(string resource, string lockValue, CancellationToken ct = default)
    {
        var lockKey = $"lock:{resource}";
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
        var versionKey = $"version:{resource}";
        var value = await _database.StringGetAsync(versionKey);
        return value.HasValue ? (long?)long.Parse(value!) : null;
    }

    public async Task<bool> SetVersionAsync(string resource, long version, TimeSpan ttl, CancellationToken ct = default)
    {
        var versionKey = $"version:{resource}";
        return await _database.StringSetAsync(versionKey, version.ToString(), ttl);
    }
}

public interface IDatabase
{
    Task<bool> StringSetAsync(string key, string value, TimeSpan? expiry = null, When when = When.Always);
    Task<RedisValue> StringGetAsync(string key);
    Task<RedisResult> ScriptEvaluateAsync(string script, RedisKey[] keys, RedisValue[] values);
}