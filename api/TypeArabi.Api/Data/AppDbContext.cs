using Microsoft.EntityFrameworkCore;
using TypeArabi.Api.Models;

namespace TypeArabi.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Feedback> Feedback => Set<Feedback>();
    public DbSet<AppConfig> AppConfigs => Set<AppConfig>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Feedback>(entity =>
        {
            entity.ToTable(
                "feedback",
                table =>
                {
                    table.HasCheckConstraint(
                        "ck_feedback_message_length",
                        "char_length(message) between 3 and 2000"
                    );
                    table.HasCheckConstraint(
                        "ck_feedback_rating",
                        "rating is null or rating between 1 and 5"
                    );
                }
            );
            entity.HasKey(feedback => feedback.Id);
            entity.Property(feedback => feedback.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
            entity.Property(feedback => feedback.Message).HasColumnName("message").IsRequired();
            entity.Property(feedback => feedback.Email).HasColumnName("email");
            entity.Property(feedback => feedback.Rating).HasColumnName("rating");
            entity.Property(feedback => feedback.Locale).HasColumnName("locale").HasDefaultValue("id");
            entity.Property(feedback => feedback.Page).HasColumnName("page");
            entity
                .Property(feedback => feedback.CreatedAt)
                .HasColumnName("created_at")
                .HasDefaultValueSql("now()");
        });

        modelBuilder.Entity<AppConfig>(entity =>
        {
            entity.ToTable("app_config");
            entity.HasKey(config => config.Key);
            entity.Property(config => config.Key).HasColumnName("key");
            entity.Property(config => config.Value).HasColumnName("value").HasColumnType("jsonb").IsRequired();
            entity
                .Property(config => config.UpdatedAt)
                .HasColumnName("updated_at")
                .HasDefaultValueSql("now()");
        });
    }
}
