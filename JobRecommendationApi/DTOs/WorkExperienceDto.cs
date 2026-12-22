using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.DTOs
{
    public class WorkExperienceDto
    {
        [Required]
        [MaxLength(150)]
        public string CompanyName { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Position { get; set; } = string.Empty;

        [Required]
        public DateTime StartDate { get; set; }

        public DateTime? EndDate { get; set; }

        public bool IsCurrentJob { get; set; }

        [MaxLength(1000)]
        public string? Description { get; set; }
    }
}