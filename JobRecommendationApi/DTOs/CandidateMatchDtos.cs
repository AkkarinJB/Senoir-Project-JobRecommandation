namespace JobRecommendationApi.DTOs
{
    // ข้อมูลในหน้ารายการ — ไม่มีเบอร์โทร อีเมล วันเกิด หรือเอกสารแนบ
    public class CandidateMatchResultDto
    {
        public int CandidateProfileId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? ProfileImageUrl { get; set; }
        public string? EducationLevel { get; set; }
        public int ExperienceYears { get; set; }
        public decimal ExpectedSalary { get; set; }
        public string? PreferredLocation { get; set; }
        public double MatchPercentage { get; set; }
        public int RequiredSkillCount { get; set; }
        public List<string> MatchedSkills { get; set; } = new();
        public List<string> MissingSkills { get; set; } = new();
    }

    public class CandidateDetailDto
    {
        public int CandidateProfileId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? ProfileImageUrl { get; set; }
        public string? EducationLevel { get; set; }
        public string? Bio { get; set; }
        public int ExperienceYears { get; set; }
        public decimal ExpectedSalary { get; set; }
        public string? PreferredLocation { get; set; }
        public List<string> Skills { get; set; } = new();
        public List<CandidateExperienceDto> WorkExperiences { get; set; } = new();

        // มีค่าเมื่อผู้สมัครเคยสมัครงานกับบริษัทนี้แล้วเท่านั้น
        public CandidateContactDto? Contact { get; set; }
    }

    public class CandidateExperienceDto
    {
        public string CompanyName { get; set; } = string.Empty;
        public string Position { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool IsCurrentJob { get; set; }
        public string? Description { get; set; }
    }

    public class CandidateContactDto
    {
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public List<CandidateContactDocumentDto> Documents { get; set; } = new();
    }

    public class CandidateContactDocumentDto
    {
        public string DocumentType { get; set; } = string.Empty;
        public string FileName { get; set; } = string.Empty;
        public string FileUrl { get; set; } = string.Empty;
    }
}
