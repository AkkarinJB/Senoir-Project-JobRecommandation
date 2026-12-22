namespace JobRecommendationApi.DTOs
{
    public class SavedJobResultDto
    {
        public int SavedJobId { get; set; }
        public int JobId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string CompanyName { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public decimal OfferedSalary { get; set; }
        public bool IsActive { get; set; }
        public List<string> RequiredSkills { get; set; } = new List<string>();
        public DateTime SavedAt { get; set; }
    }
}