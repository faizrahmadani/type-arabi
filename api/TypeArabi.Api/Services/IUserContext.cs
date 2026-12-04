namespace TypeArabi.Api.Services;

public interface IUserContext
{
    Guid? UserId { get; }
    bool IsAuthenticated { get; }
}

/// <summary>MVP has no auth. Phase 2 will replace this with JWT/OIDC claims.</summary>
public sealed class AnonymousUserContext : IUserContext
{
    public Guid? UserId => null;
    public bool IsAuthenticated => false;
}
