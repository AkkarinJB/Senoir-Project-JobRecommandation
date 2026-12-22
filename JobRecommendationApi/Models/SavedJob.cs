using System.ComponentModel.DataAnnotations;

namespace JobRecommendationApi.Models
{
    public class SavedJob
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

        public int JobPostId { get; set; }

        public DateTime SavedAt { get; set; } = DateTime.Now;
    }
}