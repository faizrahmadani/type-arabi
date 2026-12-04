using Microsoft.EntityFrameworkCore;
using TypeArabi.Api.Data;
using TypeArabi.Api.Models;

namespace TypeArabi.Api.Services;

public interface IFeedbackStore
{
    Task<Feedback> AddAsync(Feedback feedback, CancellationToken cancellationToken = default);
}

public sealed class EfFeedbackStore(AppDbContext db) : IFeedbackStore
{
    public async Task<Feedback> AddAsync(
        Feedback feedback,
        CancellationToken cancellationToken = default
    )
    {
        db.Feedback.Add(feedback);
        await db.SaveChangesAsync(cancellationToken);
        return feedback;
    }
}
