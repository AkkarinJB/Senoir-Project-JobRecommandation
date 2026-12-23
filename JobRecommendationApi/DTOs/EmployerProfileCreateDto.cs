using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.DTOs
{
    public class EmployerProfileCreateDto
    {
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

        [EmailAddress(ErrorMessage = "รูปแบบอีเมลไม่ถูกต้อง")]
        [MaxLength(100)]
        public string? Email { get; set; }

        [MaxLength(100)]
        public string? BusinessType { get; set; }

        [MaxLength(100)]
        public string? IndustryType { get; set; }
    }
}
