using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.DTOs
{
    public class CandidateProfileCreateDto
    {
        [Required]
        [MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? Phone { get; set; }

        public DateTime? DateOfBirth { get; set; }

        [MaxLength(100)]
        public string? EducationLevel { get; set; }

        [MaxLength(1000)]
        public string? Bio { get; set; }

        public List<int> SkillIds { get; set; } = new List<int>();
        public decimal ExpectedSalary { get; set; }
        public int ExperienceYears { get; set; }
        public string? PreferredLocation { get; set; }

        // null = ไม่เปลี่ยนค่าเดิม
        public bool? IsSearchable { get; set; }
    }
}