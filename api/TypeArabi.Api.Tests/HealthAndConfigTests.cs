using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TypeArabi.Api.Tests;

public sealed class HealthAndConfigTests
{
    [Fact]
    public async Task Liveness_returns_ok_without_database()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/health/live");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("ok", payload.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Client_config_is_public_and_reports_flags()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/config");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(payload.GetProperty("feedbackEnabled").GetBoolean());
        Assert.False(payload.GetProperty("authEnabled").GetBoolean());
        Assert.Equal("test-1", payload.GetProperty("contentVersion").GetString());
        Assert.Equal(
            new[] { "id", "en" },
            payload.GetProperty("locales").EnumerateArray().Select(item => item.GetString()).ToArray()
        );
    }

    [Fact]
    public async Task Content_manifest_is_available()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/content/manifest");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("test-1", payload.GetProperty("version").GetString());
    }
}
