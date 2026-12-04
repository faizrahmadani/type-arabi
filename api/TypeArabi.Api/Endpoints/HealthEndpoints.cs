using TypeArabi.Api.Data;

namespace TypeArabi.Api.Endpoints;

public static class HealthEndpoints
{
    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(
                "/health/live",
                () => Results.Ok(new { status = "ok", at = DateTimeOffset.UtcNow })
            )
            .WithName("HealthLive")
            .AllowAnonymous();

        app.MapGet(
                "/health/ready",
                async (AppDbContext db, CancellationToken cancellationToken) =>
                {
                    try
                    {
                        var canConnect = await db.Database.CanConnectAsync(cancellationToken);
                        var payload = new
                        {
                            status = canConnect ? "ready" : "unavailable",
                            database = canConnect ? "up" : "down",
                            at = DateTimeOffset.UtcNow,
                        };
                        return canConnect
                            ? Results.Ok(payload)
                            : Results.Json(payload, statusCode: StatusCodes.Status503ServiceUnavailable);
                    }
                    catch (Exception exception)
                    {
                        return Results.Json(
                            new
                            {
                                status = "unavailable",
                                database = "down",
                                detail = exception.GetType().Name,
                                at = DateTimeOffset.UtcNow,
                            },
                            statusCode: StatusCodes.Status503ServiceUnavailable
                        );
                    }
                }
            )
            .WithName("HealthReady")
            .AllowAnonymous();

        return app;
    }
}
