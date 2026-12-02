namespace Auction.Core.Interfaces;

public interface IOptimisticLock
{
    Task<bool> TryAcquireLockAsync(string resource, TimeSpan ttl, CancellationToken ct = default);
    Task ReleaseLockAsync(string resource, string lockValue, CancellationToken ct = default);
    Task<long?> GetVersionAsync(string resource, CancellationToken ct = default);
    Task<bool> SetVersionAsync(string resource, long version, TimeSpan ttl, CancellationToken ct = default);
}