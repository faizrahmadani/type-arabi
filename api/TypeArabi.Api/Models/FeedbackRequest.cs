namespace TypeArabi.Api.Models;

public sealed record FeedbackRequest(
    string? Message,
    string? Email,
    int? Rating,
    string? Locale,
    string? Page,
    string? Website
);

public sealed record FeedbackResponse(Guid Id, DateTimeOffset CreatedAt);

public sealed record FeedbackValidationResult(string? Message, string? Email, short? Rating, string Locale, string? Page)
{
    public static FeedbackValidationResult From(FeedbackRequest request) =>
        new(
            request.Message?.Trim(),
            string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            request.Rating is null ? null : (short)request.Rating.Value,
            string.IsNullOrWhiteSpace(request.Locale) ? "id" : request.Locale.Trim().ToLowerInvariant(),
            string.IsNullOrWhiteSpace(request.Page) ? null : request.Page.Trim()
        );
}
