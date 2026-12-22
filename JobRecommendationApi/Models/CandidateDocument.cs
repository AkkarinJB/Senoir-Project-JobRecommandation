using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.Models
{
    public static class CandidateDocumentType
    {
        public const string Resume = "Resume";
        public const string Cv = "CV";
        public const string Portfolio = "Portfolio";

        public static readonly string[] All = { Resume, Cv, Portfolio };
    }

    public class CandidateDocument
    {
        [Key]
        public int Id { get; set; }

        public int CandidateProfileId { get; set; }

        [Required]
        [MaxLength(30)]
        public string DocumentType { get; set; } = CandidateDocumentType.Resume;

        [Required]
        [MaxLength(255)]
        public string FileName { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string FileUrl { get; set; } = string.Empty;

        public long FileSizeBytes { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.Now;
    }
}