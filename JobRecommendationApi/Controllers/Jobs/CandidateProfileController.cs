using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using JobRecommendationApi.Data;
using JobRecommendationApi.Models;
using JobRecommendationApi.DTOs;

namespace JobRecommendationApi.Controllers.Jobs
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class CandidateProfileController : BaseApiController
    {
        private static readonly string[] AllowedImageExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
        private static readonly string[] AllowedDocumentExtensions = { ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png" };
        private const long MaxAvatarSizeBytes = 2 * 1024 * 1024;
        private const long MaxDocumentSizeBytes = 5 * 1024 * 1024; 

        private readonly IWebHostEnvironment _env;

        public CandidateProfileController(AppDbContext context, IWebHostEnvironment env) : base(context)
        {
            _env = env;
        }

        [HttpPost]
        public IActionResult CreateProfile(CandidateProfileCreateDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized("ไม่พบผู้ใช้งานในระบบ");

            var existingProfile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (existingProfile != null)
            {
                return BadRequest("คุณได้สร้างโปรไฟล์ไว้เรียบร้อยแล้ว");
            }

            var skills = _context.Skills.Where(s => request.SkillIds.Contains(s.Id)).ToList();

            var newProfile = new CandidateProfile
            {
                UserId = user.Id,
                FullName = request.FullName.Trim(),
                Phone = request.Phone?.Trim(),
                DateOfBirth = request.DateOfBirth,
                EducationLevel = request.EducationLevel?.Trim(),
                Bio = request.Bio?.Trim(),
                Skills = skills,
                ExpectedSalary = request.ExpectedSalary,
                ExperienceYears = request.ExperienceYears,
                PreferredLocation = request.PreferredLocation?.Trim(),
                IsSearchable = request.IsSearchable ?? false
            };

            _context.CandidateProfiles.Add(newProfile);
            _context.SaveChanges();

            return Ok(new { message = "สร้างโปรไฟล์ผู้สมัครสำเร็จ!", profileId = newProfile.Id });
        }

        [HttpGet("my-profile")]
        public IActionResult GetMyProfile()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles
                .Include(p => p.Skills)
                .Include(p => p.WorkExperiences.OrderByDescending(w => w.StartDate))
                .Include(p => p.Documents.OrderByDescending(d => d.UploadedAt))
                .FirstOrDefault(p => p.UserId == user.Id);

            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            return Ok(profile);
        }

        [HttpPut("my-profile")]
        public IActionResult UpdateMyProfile(CandidateProfileCreateDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles
                .Include(p => p.Skills)
                .FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            var skills = _context.Skills.Where(s => request.SkillIds.Contains(s.Id)).ToList();

            profile.FullName = request.FullName.Trim();
            profile.Phone = request.Phone?.Trim();
            profile.DateOfBirth = request.DateOfBirth;
            profile.EducationLevel = request.EducationLevel?.Trim();
            profile.Bio = request.Bio?.Trim();
            profile.Skills = skills;
            profile.ExpectedSalary = request.ExpectedSalary;
            profile.ExperienceYears = request.ExperienceYears;
            profile.PreferredLocation = request.PreferredLocation?.Trim();
            profile.IsSearchable = request.IsSearchable ?? profile.IsSearchable;
            profile.UpdatedAt = DateTime.Now;

            _context.SaveChanges();

            return Ok(new { message = "อัปเดตโปรไฟล์สำเร็จ" });
        }

        [HttpDelete("my-profile")]
        public IActionResult DeleteMyProfile()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles
                .Include(p => p.Documents)
                .FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            DeletePhysicalFile(profile.ProfileImageUrl);
            foreach (var doc in profile.Documents)
            {
                DeletePhysicalFile(doc.FileUrl);
            }

            _context.CandidateProfiles.Remove(profile);
            _context.SaveChanges();

            return Ok(new { message = "ลบโปรไฟล์สำเร็จ" });
        }


        [HttpPost("work-experiences")]
        public IActionResult AddWorkExperience(WorkExperienceDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return BadRequest("กรุณาสร้างโปรไฟล์ก่อนเพิ่มประสบการณ์ทำงาน");

            if (!request.IsCurrentJob && request.EndDate.HasValue && request.EndDate < request.StartDate)
            {
                return BadRequest("วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มงาน");
            }

            var exp = new WorkExperience
            {
                CandidateProfileId = profile.Id,
                CompanyName = request.CompanyName.Trim(),
                Position = request.Position.Trim(),
                StartDate = request.StartDate,
                EndDate = request.IsCurrentJob ? null : request.EndDate,
                IsCurrentJob = request.IsCurrentJob,
                Description = request.Description?.Trim()
            };

            _context.WorkExperiences.Add(exp);
            _context.SaveChanges();

            return Ok(exp);
        }

        [HttpPut("work-experiences/{id}")]
        public IActionResult UpdateWorkExperience(int id, WorkExperienceDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            var exp = _context.WorkExperiences.FirstOrDefault(w => w.Id == id && w.CandidateProfileId == profile.Id);
            if (exp == null) return NotFound("ไม่พบข้อมูลประสบการณ์ทำงาน");

            if (!request.IsCurrentJob && request.EndDate.HasValue && request.EndDate < request.StartDate)
            {
                return BadRequest("วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มงาน");
            }

            exp.CompanyName = request.CompanyName.Trim();
            exp.Position = request.Position.Trim();
            exp.StartDate = request.StartDate;
            exp.EndDate = request.IsCurrentJob ? null : request.EndDate;
            exp.IsCurrentJob = request.IsCurrentJob;
            exp.Description = request.Description?.Trim();

            _context.SaveChanges();

            return Ok(exp);
        }

        [HttpDelete("work-experiences/{id}")]
        public IActionResult DeleteWorkExperience(int id)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            var exp = _context.WorkExperiences.FirstOrDefault(w => w.Id == id && w.CandidateProfileId == profile.Id);
            if (exp == null) return NotFound("ไม่พบข้อมูลประสบการณ์ทำงาน");

            _context.WorkExperiences.Remove(exp);
            _context.SaveChanges();

            return Ok(new { message = "ลบข้อมูลประสบการณ์ทำงานสำเร็จ" });
        }


        [HttpPost("my-profile/avatar")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadAvatar(IFormFile file)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return BadRequest("กรุณาสร้างโปรไฟล์ก่อนอัปโหลดรูปภาพ");

            if (file == null || file.Length == 0)
                return BadRequest("กรุณาเลือกไฟล์รูปภาพ");

            if (file.Length > MaxAvatarSizeBytes)
                return BadRequest("ไฟล์รูปภาพต้องมีขนาดไม่เกิน 2 MB");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedImageExtensions.Contains(ext))
                return BadRequest("รองรับเฉพาะไฟล์ .jpg, .jpeg, .png และ .webp เท่านั้น");

            DeletePhysicalFile(profile.ProfileImageUrl);

            var relativeUrl = await SaveFileAsync(file, Path.Combine("uploads", "profiles"), ext);
            profile.ProfileImageUrl = relativeUrl;
            profile.UpdatedAt = DateTime.Now;
            _context.SaveChanges();

            return Ok(new { profileImageUrl = relativeUrl });
        }

        [HttpDelete("my-profile/avatar")]
        public IActionResult DeleteAvatar()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            DeletePhysicalFile(profile.ProfileImageUrl);
            profile.ProfileImageUrl = null;
            profile.UpdatedAt = DateTime.Now;
            _context.SaveChanges();

            return Ok(new { message = "ลบรูปโปรไฟล์สำเร็จ" });
        }


        [HttpPost("my-profile/documents")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadDocument(IFormFile file, [FromForm] string documentType)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return BadRequest("กรุณาสร้างโปรไฟล์ก่อนอัปโหลดเอกสาร");

            if (!CandidateDocumentType.All.Contains(documentType))
                return BadRequest("ประเภทเอกสารต้องเป็น Resume, CV หรือ Portfolio เท่านั้น");

            if (file == null || file.Length == 0)
                return BadRequest("กรุณาเลือกไฟล์เอกสาร");

            if (file.Length > MaxDocumentSizeBytes)
                return BadRequest("ไฟล์เอกสารต้องมีขนาดไม่เกิน 5 MB");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedDocumentExtensions.Contains(ext))
                return BadRequest("รองรับเฉพาะไฟล์ .pdf, .doc, .docx, .jpg, .jpeg, .png เท่านั้น");

            var relativeUrl = await SaveFileAsync(file, Path.Combine("uploads", "documents"), ext);

            var document = new CandidateDocument
            {
                CandidateProfileId = profile.Id,
                DocumentType = documentType,
                FileName = Path.GetFileName(file.FileName),
                FileUrl = relativeUrl,
                FileSizeBytes = file.Length
            };

            _context.CandidateDocuments.Add(document);
            _context.SaveChanges();

            return Ok(document);
        }

        [HttpDelete("my-profile/documents/{id}")]
        public IActionResult DeleteDocument(int id)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.CandidateProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างโปรไฟล์");

            var doc = _context.CandidateDocuments.FirstOrDefault(d => d.Id == id && d.CandidateProfileId == profile.Id);
            if (doc == null) return NotFound("ไม่พบเอกสารแนบ");

            DeletePhysicalFile(doc.FileUrl);
            _context.CandidateDocuments.Remove(doc);
            _context.SaveChanges();

            return Ok(new { message = "ลบเอกสารแนบสำเร็จ" });
        }


        private string GetWebRootPath()
        {
            return _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
        }

        private async Task<string> SaveFileAsync(IFormFile file, string subFolder, string ext)
        {
            var targetFolder = Path.Combine(GetWebRootPath(), subFolder);
            Directory.CreateDirectory(targetFolder);

            var uniqueName = $"{Guid.NewGuid():N}{ext}";
            var fullPath = Path.Combine(targetFolder, uniqueName);

            await using var stream = new FileStream(fullPath, FileMode.Create);
            await file.CopyToAsync(stream);

            var urlPath = subFolder.Replace('\\', '/');
            return $"/{urlPath}/{uniqueName}";
        }

        private void DeletePhysicalFile(string? relativeUrl)
        {
            if (string.IsNullOrWhiteSpace(relativeUrl)) return;

            var trimmed = relativeUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
            var fullPath = Path.Combine(GetWebRootPath(), trimmed);
            if (System.IO.File.Exists(fullPath))
            {
                System.IO.File.Delete(fullPath);
            }
        }
    }
}