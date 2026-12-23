using Microsoft.EntityFrameworkCore;
using JobRecommendationApi.Models;

namespace JobRecommendationApi.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<JobPost> JobPosts { get; set; }
        public DbSet<CandidateProfile> CandidateProfiles { get; set; }
        public DbSet<WorkExperience> WorkExperiences { get; set; }
        public DbSet<CandidateDocument> CandidateDocuments { get; set; }
        public DbSet<EmployerProfile> EmployerProfiles { get; set; }
        public DbSet<EmployerFile> EmployerFiles { get; set; }
        public DbSet<JobCategory> JobCategories { get; set; }
        public DbSet<JobApplication> JobApplications { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
        public DbSet<Skill> Skills { get; set; }
        public DbSet<SavedJob> SavedJobs { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username).IsUnique();
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email).IsUnique();

            modelBuilder.Entity<CandidateProfile>()
                .HasIndex(p => p.UserId).IsUnique();
            modelBuilder.Entity<EmployerProfile>()
                .HasIndex(p => p.UserId).IsUnique();

            modelBuilder.Entity<EmployerProfile>()
                .HasMany(p => p.Files)
                .WithOne()
                .HasForeignKey(f => f.EmployerProfileId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<JobApplication>()
                .HasIndex(a => new { a.JobPostId, a.CandidateProfileId }).IsUnique();

            modelBuilder.Entity<CandidateProfile>()
                .Property(p => p.ExpectedSalary).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<JobPost>()
                .Property(p => p.OfferedSalary).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<JobPost>()
                .Property(p => p.IsActive).HasDefaultValue(true);

            modelBuilder.Entity<RefreshToken>()
                .HasIndex(r => r.Token).IsUnique();

            modelBuilder.Entity<Notification>()
                .HasIndex(n => n.UserId);

            modelBuilder.Entity<Skill>()
                .HasIndex(s => s.Name).IsUnique();

            modelBuilder.Entity<CandidateProfile>()
                .HasMany(p => p.Skills)
                .WithMany()
                .UsingEntity(j => j.ToTable("CandidateProfileSkills"));

            modelBuilder.Entity<CandidateProfile>()
                .HasMany(p => p.WorkExperiences)
                .WithOne()
                .HasForeignKey(w => w.CandidateProfileId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CandidateProfile>()
                .HasMany(p => p.Documents)
                .WithOne()
                .HasForeignKey(d => d.CandidateProfileId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<JobPost>()
                .HasMany(j => j.RequiredSkills)
                .WithMany()
                .UsingEntity(j => j.ToTable("JobPostSkills"));
            
            // Bookmark Job
             modelBuilder.Entity<SavedJob>()
                .HasIndex(s => new { s.UserId, s.JobPostId })
                .IsUnique();

            modelBuilder.Entity<SavedJob>()
                .HasOne<User>()
                .WithMany()
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SavedJob>()
                .HasOne<JobPost>()
                .WithMany()
                .HasForeignKey(s => s.JobPostId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}