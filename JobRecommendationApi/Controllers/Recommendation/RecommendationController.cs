using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using JobRecommendationApi.Data;
using JobRecommendationApi.Models;
using JobRecommendationApi.DTOs;
using JobRecommendationApi.Services;

namespace JobRecommendationApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class RecommendationController : BaseApiController
    {
        private readonly IMatchingService _matchingService;

        public RecommendationController(AppDbContext context, IMatchingService matchingService) : base(context)
        {
            _matchingService = matchingService;
        }

        [HttpGet("match-jobs")]
        public IActionResult GetRecommendedJobs()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles
                .Include(p => p.Skills)
                .FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return BadRequest("กรุณาสร้างโปรไฟล์ก่อนใช้งานระบบแนะนำงาน");

            var activeJobs = _context.JobPosts.Include(j => j.RequiredSkills).Where(j => j.IsActive).ToList();

            var recommendations = activeJobs
                .Select(job => BuildRecommendation(job, profile.Skills))
                .OrderByDescending(r => r.MatchPercentage)
                .ToList();

            return Ok(recommendations);
        }

        // เทียบทักษะของงานหนึ่งใบกับโปรไฟล์ผู้สมัคร แล้วคืนผลลัพธ์พร้อมเปอร์เซ็นต์ความเหมาะสม
        private JobRecommendationResultDto BuildRecommendation(JobPost job, ICollection<Skill> candidateSkills)
        {
            double matchPercentage = _matchingService.CalculateJaccardByIds(
                job.RequiredSkills.Select(s => s.Id),
                candidateSkills.Select(s => s.Id));

            var candidateSkillIds = candidateSkills.Select(s => s.Id).ToHashSet();
            var matchedSkills = job.RequiredSkills
                .Where(s => candidateSkillIds.Contains(s.Id))
                .Select(s => s.Name)
                .ToList();

            return new JobRecommendationResultDto
            {
                JobId = job.Id,
                Title = job.Title,
                Location = job.Location,
                OfferedSalary = job.OfferedSalary,
                MatchPercentage = matchPercentage,
                MatchedSkills = matchedSkills
            };
        }
    }
}
