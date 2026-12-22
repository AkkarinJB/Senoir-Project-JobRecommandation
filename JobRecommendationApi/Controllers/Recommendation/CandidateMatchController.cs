using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using JobRecommendationApi.Data;
using JobRecommendationApi.DTOs;
using JobRecommendationApi.Models;
using JobRecommendationApi.Services;

namespace JobRecommendationApi.Controllers
{
    // ฝั่งผู้ประกอบการ: ค้นหาผู้หางานที่ตรงกับทักษะที่ต้องการ
    [Route("api/Recommendation")]
    [ApiController]
    [Authorize(Roles = "Employer")]
    public class CandidateMatchController : BaseApiController
    {
        private const string NotVerifiedMessage = "บริษัทของคุณต้องผ่านการยืนยันตัวตนจากผู้ดูแลระบบก่อนค้นหาผู้สมัคร";

        private readonly IMatchingService _matchingService;

        public CandidateMatchController(AppDbContext context, IMatchingService matchingService) : base(context)
        {
            _matchingService = matchingService;
        }

        // GET /api/Recommendation/match-candidates?jobId=5
        // GET /api/Recommendation/match-candidates?skillIds=1&skillIds=3
        [HttpGet("match-candidates")]
        public IActionResult MatchCandidates([FromQuery] int? jobId, [FromQuery] List<int> skillIds)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();
            if (!IsVerifiedEmployer(user.Id)) return StatusCode(StatusCodes.Status403Forbidden, NotVerifiedMessage);

            List<Skill> required;
            if (jobId.HasValue)
            {
                var job = _context.JobPosts.Include(j => j.RequiredSkills).FirstOrDefault(j => j.Id == jobId.Value);
                if (job == null || job.EmployerId != user.Id) return NotFound("ไม่พบประกาศงานของคุณ");
                required = job.RequiredSkills.ToList();
            }
            else
            {
                required = _context.Skills.Where(s => skillIds.Contains(s.Id)).ToList();
            }

            if (required.Count == 0) return BadRequest("กรุณาเลือกทักษะอย่างน้อย 1 รายการ");

            var requiredIds = required.Select(s => s.Id).ToList();

            // ดึงเฉพาะคนที่เปิดให้ค้นหา และมีทักษะตรงอย่างน้อย 1 รายการ
            var candidates = _context.CandidateProfiles
                .AsNoTracking()
                .Include(p => p.Skills)
                .Where(p => p.IsSearchable && p.Skills.Any(s => requiredIds.Contains(s.Id)))
                .ToList();

            var results = candidates
                .Select(p =>
                {
                    var candidateIds = p.Skills.Select(s => s.Id).ToHashSet();
                    return new CandidateMatchResultDto
                    {
                        CandidateProfileId = p.Id,
                        FullName = p.FullName,
                        ProfileImageUrl = p.ProfileImageUrl,
                        EducationLevel = p.EducationLevel,
                        ExperienceYears = p.ExperienceYears,
                        ExpectedSalary = p.ExpectedSalary,
                        PreferredLocation = p.PreferredLocation,
                        MatchPercentage = _matchingService.CalculateJaccardByIds(requiredIds, candidateIds),
                        RequiredSkillCount = required.Count,
                        MatchedSkills = required.Where(s => candidateIds.Contains(s.Id)).Select(s => s.Name).ToList(),
                        MissingSkills = required.Where(s => !candidateIds.Contains(s.Id)).Select(s => s.Name).ToList()
                    };
                })
                .OrderByDescending(r => r.MatchPercentage)
                .ThenByDescending(r => r.MatchedSkills.Count)
                .ThenByDescending(r => r.ExperienceYears)
                .ToList();

            return Ok(results);
        }

        // GET /api/Recommendation/candidates/7
        [HttpGet("candidates/{id:int}")]
        public IActionResult GetCandidate(int id)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();
            if (!IsVerifiedEmployer(user.Id)) return StatusCode(StatusCodes.Status403Forbidden, NotVerifiedMessage);

            var profile = _context.CandidateProfiles
                .AsNoTracking()
                .Include(p => p.Skills)
                .Include(p => p.WorkExperiences)
                .Include(p => p.Documents)
                .AsSplitQuery()
                .FirstOrDefault(p => p.Id == id);
            if (profile == null) return NotFound("ไม่พบโปรไฟล์ผู้สมัคร");

            var hasApplied = (
                from a in _context.JobApplications
                join j in _context.JobPosts on a.JobPostId equals j.Id
                where a.CandidateProfileId == id && j.EmployerId == user.Id
                select a.Id
            ).Any();

            // โปรไฟล์ที่ปิดการค้นหา ดูได้เฉพาะบริษัทที่ผู้สมัครเคยสมัครงานด้วย
            if (!profile.IsSearchable && !hasApplied) return NotFound("ไม่พบโปรไฟล์ผู้สมัคร");

            CandidateContactDto? contact = null;
            if (hasApplied)
            {
                contact = new CandidateContactDto
                {
                    Email = _context.Users.Where(u => u.Id == profile.UserId).Select(u => u.Email).FirstOrDefault(),
                    Phone = profile.Phone,
                    Documents = profile.Documents
                        .OrderByDescending(d => d.UploadedAt)
                        .Select(d => new CandidateContactDocumentDto
                        {
                            DocumentType = d.DocumentType,
                            FileName = d.FileName,
                            FileUrl = d.FileUrl
                        })
                        .ToList()
                };
            }

            return Ok(new CandidateDetailDto
            {
                CandidateProfileId = profile.Id,
                FullName = profile.FullName,
                ProfileImageUrl = profile.ProfileImageUrl,
                EducationLevel = profile.EducationLevel,
                Bio = profile.Bio,
                ExperienceYears = profile.ExperienceYears,
                ExpectedSalary = profile.ExpectedSalary,
                PreferredLocation = profile.PreferredLocation,
                Skills = profile.Skills.Select(s => s.Name).OrderBy(n => n).ToList(),
                WorkExperiences = profile.WorkExperiences
                    .OrderByDescending(w => w.StartDate)
                    .Select(w => new CandidateExperienceDto
                    {
                        CompanyName = w.CompanyName,
                        Position = w.Position,
                        StartDate = w.StartDate,
                        EndDate = w.EndDate,
                        IsCurrentJob = w.IsCurrentJob,
                        Description = w.Description
                    })
                    .ToList(),
                Contact = contact
            });
        }

        private bool IsVerifiedEmployer(int userId) =>
            _context.EmployerProfiles.Any(p => p.UserId == userId && p.IsVerified);
    }
}
