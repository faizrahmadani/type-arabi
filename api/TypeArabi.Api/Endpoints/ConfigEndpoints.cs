namespace TypeArabi.Api.Endpoints;

public sealed record ClientConfigResponse(
    bool FeedbackEnabled,
    bool AuthEnabled,
    string ContentVersion,
    string[] Locales
);

public static class ConfigEndpoints
{
    public static IEndpointRouteBuilder MapConfigEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(
                "/api/v1/config",
                (IConfiguration configuration) =>
                {
                    var response = new ClientConfigResponse(
                        FeedbackEnabled: configuration.GetValue("Features:FeedbackEnabled", true),
                        AuthEnabled: configuration.GetValue("Features:AuthEnabled", false),
                        ContentVersion: configuration["Content:Version"] ?? "dev",
                        Locales: ["id", "en"]
                    );
                    return TypedResults.Ok(response);
                }
            )
            .WithName("ClientConfig")
            .AllowAnonymous();

        app.MapGet(
                "/api/v1/content/manifest",
                (IConfiguration configuration) =>
                    TypedResults.Ok(
                        new
                        {
                            version = configuration["Content:Version"] ?? "dev",
                            updatedAt = DateTimeOffset.UtcNow,
                        }
                    )
            )
            .WithName("ContentManifest")
            .AllowAnonymous();

        return app;
    }
}
