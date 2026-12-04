using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace TypeArabi.Api.Tests;

public sealed class FeedbackEndpointTests
{
    [Fact]
    public async Task Valid_feedback_is_stored_and_returns_201()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new
            {
                message = "  Latihan pertama sangat jelas.  ",
                email = "rina@example.com",
                rating = 5,
                locale = "id",
                page = "/lesson",
                website = "",
            }
        );

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.NotEqual(Guid.Empty, payload.GetProperty("id").GetGuid());
        var stored = Assert.Single(factory.Store.Items);
        Assert.Equal("Latihan pertama sangat jelas.", stored.Message);
        Assert.Equal("rina@example.com", stored.Email);
        Assert.Equal((short)5, stored.Rating);
        Assert.Equal("id", stored.Locale);
        Assert.Equal("/lesson", stored.Page);
    }

    [Fact]
    public async Task Missing_locale_defaults_to_indonesian()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new { message = "Halo", rating = (int?)null, email = (string?)null, locale = (string?)null }
        );

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("id", Assert.Single(factory.Store.Items).Locale);
    }

    [Theory]
    [InlineData("")]
    [InlineData("ab")]
    public async Task Short_message_is_rejected(string message)
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/v1/feedback", new { message });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(payload.GetProperty("errors").TryGetProperty("message", out _));
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Oversized_message_is_rejected()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new { message = new string('a', 2001) }
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Invalid_email_and_rating_are_rejected()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new
            {
                message = "Pesan yang cukup panjang",
                email = "not-an-email",
                rating = 9,
            }
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(payload.GetProperty("errors").TryGetProperty("email", out _));
        Assert.True(payload.GetProperty("errors").TryGetProperty("rating", out _));
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Honeypot_submissions_are_accepted_but_not_stored()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new { message = "Buy cheap things", website = "https://spam.example" }
        );

        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Feedback_is_disabled_by_configuration()
    {
        using var factory = new ApiFactory(feedbackEnabled: false);
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new { message = "Pesan yang valid" }
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Null_characters_are_rejected_before_reaching_postgres()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/feedback",
            new { message = "a\u0000b" }
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(factory.Store.Items);
    }

    [Fact]
    public async Task Rate_limit_rejects_the_sixth_request_in_a_minute()
    {
        using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        var statuses = new List<HttpStatusCode>();
        for (var index = 0; index < 6; index += 1)
        {
            var response = await client.PostAsJsonAsync(
                "/api/v1/feedback",
                new { message = $"Pesan nomor {index}" }
            );
            statuses.Add(response.StatusCode);
        }

        Assert.Equal(5, statuses.Count(status => status == HttpStatusCode.Created));
        Assert.Equal(HttpStatusCode.TooManyRequests, statuses[^1]);
        Assert.Equal(5, factory.Store.Items.Count);
    }
}
