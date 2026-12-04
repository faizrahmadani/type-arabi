using TypeArabi.Api.Models;
using TypeArabi.Api.Services;

namespace TypeArabi.Api.Tests;

public sealed class FeedbackValidatorTests
{
    [Theory]
    [InlineData("Halo", null, null, "id", true)]
    [InlineData("  Halo  ", "a@b.co", 3, "en", true)]
    [InlineData("ab", null, null, "id", false)]
    [InlineData("Halo", "bad-email", null, "id", false)]
    [InlineData("Halo", null, 0, "id", false)]
    [InlineData("Halo", null, 6, "id", false)]
    [InlineData("Halo", null, null, "fr", false)]
    [InlineData("a\u0000b", null, null, "id", false)]
    [InlineData("Halo", "a\u0000b@example.com", null, "id", false)]
    public void Validates_feedback_fields(
        string message,
        string? email,
        int? rating,
        string locale,
        bool expected
    )
    {
        var errors = FeedbackValidator.Validate(
            new FeedbackRequest(message, email, rating, locale, null, null)
        );

        Assert.Equal(expected, errors.Count == 0);
    }

    [Fact]
    public void Detects_honeypot()
    {
        Assert.True(
            FeedbackValidator.IsHoneypotTriggered(
                new FeedbackRequest("Halo", null, null, "id", null, "https://spam.example")
            )
        );
        Assert.False(
            FeedbackValidator.IsHoneypotTriggered(
                new FeedbackRequest("Halo", null, null, "id", null, "   ")
            )
        );
    }

    [Fact]
    public void Rejects_null_characters_in_page()
    {
        var errors = FeedbackValidator.Validate(
            new FeedbackRequest("Halo", null, null, "id", "a\u0000b", null)
        );

        Assert.True(errors.ContainsKey("page"));
    }
}
