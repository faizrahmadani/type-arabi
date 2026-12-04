using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TypeArabi.Api.Models;
using TypeArabi.Api.Services;

namespace TypeArabi.Api.Tests;

public sealed class RecordingFeedbackStore : IFeedbackStore
{
    private readonly List<Feedback> _items = [];

    public IReadOnlyList<Feedback> Items
    {
        get
        {
            lock (_items)
            {
                return _items.ToList();
            }
        }
    }

    public Task<Feedback> AddAsync(Feedback feedback, CancellationToken cancellationToken = default)
    {
        lock (_items)
        {
            _items.Add(feedback);
        }
        return Task.FromResult(feedback);
    }
}

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private readonly bool _feedbackEnabled;

    public ApiFactory(bool feedbackEnabled = true)
    {
        _feedbackEnabled = feedbackEnabled;
    }

    public RecordingFeedbackStore Store { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration(
            (_, configuration) =>
            {
                configuration.AddInMemoryCollection(
                    new Dictionary<string, string?>
                    {
                        ["ConnectionStrings:Neon"] =
                            "Host=localhost;Port=5432;Database=typearabi_test;Username=test;Password=test",
                        ["Cors:AllowedOrigins:0"] = "http://localhost:5173",
                        ["Features:FeedbackEnabled"] = _feedbackEnabled ? "true" : "false",
                        ["Content:Version"] = "test-1",
                    }
                );
            }
        );
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IFeedbackStore>();
            services.AddSingleton<IFeedbackStore>(Store);
        });
    }
}
