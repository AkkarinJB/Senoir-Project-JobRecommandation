using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.Models
{
    public static class EmployerFileType
    {
        public const string Image = "Image";
        public const string BusinessRegistration = "BusinessRegistration";
        public const string VatRegistration = "VatRegistration";

        public static readonly string[] All = { Image, BusinessRegistration, VatRegistration };
    }

    // รูปภาพประกอบบริษัท (อยู่ใน wwwroot) และเอกสารรับรอง (อยู่นอก wwwroot)
    public class EmployerFile
    {
        [Key]
        public int Id { get; set; }

        public int EmployerProfileId { get; set; }

        [Required]
        [MaxLength(30)]
        public string FileType { get; set; } = EmployerFileType.Image;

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
