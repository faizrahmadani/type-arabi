using System.Net.Mail;
using System.Text.RegularExpressions;
using TypeArabi.Api.Models;

namespace TypeArabi.Api.Services;

public static partial class FeedbackValidator
{
    private static readonly string[] Locales = ["id", "en"];

    public static Dictionary<string, string[]> Validate(FeedbackRequest request)
    {
        var errors = new Dictionary<string, List<string>>();
        var value = FeedbackValidationResult.From(request);

        if (value.Message is null || value.Message.Length < 3)
        {
            Add(errors, "message", "Message must be at least 3 characters.");
        }
        else if (value.Message.Length > 2000)
        {
            Add(errors, "message", "Message must be at most 2000 characters.");
        }
        else if (HasNullCharacter(value.Message))
        {
            Add(errors, "message", "Message contains an invalid character.");
        }

        if (value.Email is not null)
        {
            if (value.Email.Length > 320 || !IsValidEmail(value.Email))
            {
                Add(errors, "email", "Email address is not valid.");
            }
            else if (HasNullCharacter(value.Email))
            {
                Add(errors, "email", "Email contains an invalid character.");
            }
        }

        if (request.Rating is < 1 or > 5)
        {
            Add(errors, "rating", "Rating must be between 1 and 5.");
        }

        if (!Locales.Contains(value.Locale))
        {
            Add(errors, "locale", "Locale must be 'id' or 'en'.");
        }

        if (value.Page is not null && value.Page.Length > 500)
        {
            Add(errors, "page", "Page must be at most 500 characters.");
        }
        else if (value.Page is not null && HasNullCharacter(value.Page))
        {
            Add(errors, "page", "Page contains an invalid character.");
        }

        return errors.ToDictionary(pair => pair.Key, pair => pair.Value.ToArray());
    }

    private static bool HasNullCharacter(string value) => value.Contains('\0');

    public static bool IsHoneypotTriggered(FeedbackRequest request) =>
        !string.IsNullOrWhiteSpace(request.Website);

    private static void Add(Dictionary<string, List<string>> errors, string key, string message)
    {
        if (!errors.TryGetValue(key, out var list))
        {
            list = [];
            errors[key] = list;
        }
        list.Add(message);
    }

    private static bool IsValidEmail(string email)
    {
        if (!EmailPattern().IsMatch(email)) return false;
        try
        {
            var address = new MailAddress(email);
            return address.Address == email;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailPattern();
}
