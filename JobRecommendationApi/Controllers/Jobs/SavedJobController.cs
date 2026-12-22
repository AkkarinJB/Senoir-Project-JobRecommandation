using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using JobRecommendationApi.Data;
using JobRecommendationApi.DTOs;
using JobRecommendationApi.Models;

namespace JobRecommendationApi.Controllers.Jobs
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "JobSeeker")]
    public class SavedJobController : BaseApiController
    {
        public SavedJobController(AppDbContext context) : base(context)
        {
        }

        [HttpGet]
        public IActionResult GetMySavedJobs()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var savedJobs = (
                from s in _context.SavedJobs
                join j in _context.JobPosts on s.JobPostId equals j.Id
                where s.UserId == user.Id
                orderby s.SavedAt descending
                select new SavedJobResultDto
                {
                    SavedJobId = s.Id,
                    JobId = j.Id,
                    Title = j.Title,
                    CompanyName = j.CompanyName,
                    Location = j.Location,
                    OfferedSalary = j.OfferedSalary,
                    IsActive = j.IsActive,
                    RequiredSkills = j.RequiredSkills.Select(sk => sk.Name).ToList(),
                    SavedAt = s.SavedAt
                }
            ).ToList();

            return Ok(savedJobs);
        }

        [HttpGet("ids")]
        public IActionResult GetMySavedJobIds()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var ids = _context.SavedJobs
                .Where(s => s.UserId == user.Id)
                .Select(s => s.JobPostId)
                .ToList();

            return Ok(ids);
        }


        [HttpPost("{jobId}")]
        public IActionResult SaveJob(int jobId)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var job = _context.JobPosts.FirstOrDefault(j => j.Id == jobId && j.IsActive);
            if (job == null) return NotFound("ไม่พบประกาศงานนี้ หรือประกาศถูกปิดรับสมัครแล้ว");

            var exists = _context.SavedJobs.Any(s => s.UserId == user.Id && s.JobPostId == jobId);
            if (exists)
            {
                return Ok(new { message = "คุณได้บันทึกงานนี้ไว้แล้ว", saved = true });
            }

            _context.SavedJobs.Add(new SavedJob
            {
                UserId = user.Id,
                JobPostId = jobId
            });
            _context.SaveChanges();

            return Ok(new { message = "บันทึกงานที่สนใจสำเร็จ", saved = true });
        }

        [HttpDelete("{jobId}")]
        public IActionResult UnsaveJob(int jobId)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var savedJob = _context.SavedJobs.FirstOrDefault(s => s.UserId == user.Id && s.JobPostId == jobId);
            if (savedJob == null) return NotFound("ไม่พบงานนี้ในรายการที่บันทึกไว้");

            _context.SavedJobs.Remove(savedJob);
            _context.SaveChanges();

            return Ok(new { message = "ลบออกจากรายการที่บันทึกแล้ว", saved = false });
        }
    }
}