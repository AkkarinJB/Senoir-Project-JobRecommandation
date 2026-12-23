using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.Models
{
    public class CandidateProfile
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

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

        [MaxLength(500)]
        public string? ProfileImageUrl { get; set; }

        public ICollection<Skill> Skills { get; set; } = new List<Skill>();
        public ICollection<WorkExperience> WorkExperiences { get; set; } = new List<WorkExperience>();

        public ICollection<CandidateDocument> Documents { get; set; } = new List<CandidateDocument>();

        public decimal ExpectedSalary { get; set; }

        public int ExperienceYears { get; set; }

        [MaxLength(100)]
        public string? PreferredLocation { get; set; }

        // ผู้หางานยินยอมให้บริษัทที่ยืนยันตัวตนแล้วค้นหาโปรไฟล์ (ค่าเริ่มต้น: ปิด)
        public bool IsSearchable { get; set; }

        public DateTime? UpdatedAt { get; set; }
    }
}