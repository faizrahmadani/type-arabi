using TypeArabi.Api.Models;
using TypeArabi.Api.Services;

namespace TypeArabi.Api.Endpoints;

public static class FeedbackEndpoints
{
    public static IEndpointRouteBuilder MapFeedbackEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost(
                "/api/v1/feedback",
                async (
                    FeedbackRequest request,
                    IFeedbackStore store,
                    IConfiguration configuration,
                    ILoggerFactory loggerFactory,
                    CancellationToken cancellationToken
                ) =>
                {
                    if (!configuration.GetValue("Features:FeedbackEnabled", true))
                    {
                        return Results.NotFound();
                    }

                    if (FeedbackValidator.IsHoneypotTriggered(request))
                    {
                        loggerFactory
                            .CreateLogger("Feedback")
                            .LogInformation("Feedback honeypot triggered; payload discarded.");
                        return Results.Accepted();
                    }

                    var errors = FeedbackValidator.Validate(request);
                    if (errors.Count > 0)
                    {
                        return Results.ValidationProblem(errors);
                    }

                    var value = FeedbackValidationResult.From(request);
                    var feedback = new Feedback
                    {
                        Message = value.Message!,
                        Email = value.Email,
                        Rating = value.Rating,
                        Locale = value.Locale,
                        Page = value.Page,
                        CreatedAt = DateTimeOffset.UtcNow,
                    };

                    await store.AddAsync(feedback, cancellationToken);
                    return Results.Json(
                        new FeedbackResponse(feedback.Id, feedback.CreatedAt),
                        statusCode: StatusCodes.Status201Created
                    );
                }
            )
            .WithName("SubmitFeedback")
            .RequireRateLimiting("feedback")
            .AllowAnonymous();

        return app;
    }
}
