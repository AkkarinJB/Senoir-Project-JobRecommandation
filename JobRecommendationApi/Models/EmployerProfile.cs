using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.Models
{
    public class EmployerProfile
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

        [Required]
        [MaxLength(150)]
        public string CompanyName { get; set; } = string.Empty;

        public string? CompanyDescription { get; set; }

        [MaxLength(200)]
        public string? Address { get; set; }

        [MaxLength(100)]
        public string? Website { get; set; }

        [MaxLength(20)]
        public string? Phone { get; set; }

        [MaxLength(100)]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? BusinessType { get; set; }

        [MaxLength(100)]
        public string? IndustryType { get; set; }

        [MaxLength(500)]
        public string? LogoUrl { get; set; }

        public ICollection<EmployerFile> Files { get; set; } = new List<EmployerFile>();

        public bool IsVerified { get; set; } = false;

        public DateTime? VerifiedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public DateTime? UpdatedAt { get; set; }
    }
}
