using Microsoft.EntityFrameworkCore;
using TypeArabi.Api.Data;
using TypeArabi.Api.Models;
using TypeArabi.Api.Services;

namespace TypeArabi.Api.Tests;

public sealed class FeedbackStoreIntegrationTests
{
    /// <summary>
    /// Runs only when a real PostgreSQL database is available (CI service or local
    /// docker compose). The playbook forbids replacing the data layer with mocks,
    /// so the HTTP contract tests above use a recording boundary while this test
    /// attacks the real Npgsql wiring if TEST_DATABASE_URL is present.
    /// </summary>
    [Fact]
    [Trait("Category", "Integration")]
    public async Task Ef_store_persists_feedback_to_postgres()
    {
        var connectionString = Environment.GetEnvironmentVariable("TEST_DATABASE_URL");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return;
        }

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(connectionString)
            .Options;

        await using var db = new AppDbContext(options);
        await db.Database.MigrateAsync();
        var store = new EfFeedbackStore(db);
        var feedback = new Feedback
        {
            Message = $"integration-{Guid.NewGuid():N}",
            Locale = "id",
            Rating = 4,
        };

        await store.AddAsync(feedback);

        var stored = await db.Feedback.SingleAsync(item => item.Id == feedback.Id);
        Assert.Equal(feedback.Message, stored.Message);
        Assert.Equal((short)4, stored.Rating);
        Assert.True(stored.CreatedAt > DateTimeOffset.MinValue);

        db.Feedback.Remove(stored);
        await db.SaveChangesAsync();
    }
}
