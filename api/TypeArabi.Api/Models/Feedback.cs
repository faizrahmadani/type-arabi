namespace TypeArabi.Api.Models;

public sealed class Feedback
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Message { get; set; } = string.Empty;
    public string? Email { get; set; }
    public short? Rating { get; set; }
    public string Locale { get; set; } = "id";
    public string? Page { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
