using JobRecommendationApi.DTOs;

namespace JobRecommendationApi.Services
{
    public interface IMatchingService
    {
        double CalculateJaccardByIds(IEnumerable<int> requiredSkillIds, IEnumerable<int> candidateSkillIds);
        double CalculateJaccardSimilarity(string jobSkills, string candidateSkills);

        JaccardDemoResultDto GetJaccardBreakdown(string jobSkills, string candidateSkills);
    }
}
