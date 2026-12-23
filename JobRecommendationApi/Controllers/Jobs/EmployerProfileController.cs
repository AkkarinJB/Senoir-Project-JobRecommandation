using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using JobRecommendationApi.Data;
using JobRecommendationApi.Models;
using JobRecommendationApi.DTOs;
using JobRecommendationApi.Services;

namespace JobRecommendationApi.Controllers.Jobs
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Employer")]
    public class EmployerProfileController : BaseApiController
    {
        private static readonly string[] AllowedImageExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
        private static readonly string[] AllowedDocumentExtensions = { ".pdf", ".jpg", ".jpeg", ".png" };
        private const long MaxImageSizeBytes = 2 * 1024 * 1024;
        private const long MaxDocumentSizeBytes = 5 * 1024 * 1024;
        private const int MaxImages = 6;

        private readonly IWebHostEnvironment _env;

        public EmployerProfileController(AppDbContext context, IWebHostEnvironment env) : base(context)
        {
            _env = env;
        }

        [HttpPost]
        public IActionResult CreateProfile(EmployerProfileCreateDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized("ไม่พบผู้ใช้งานในระบบ");

            var existingProfile = _context.EmployerProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (existingProfile != null)
            {
                return BadRequest("คุณได้สร้างข้อมูลบริษัทไว้เรียบร้อยแล้ว");
            }

            var newProfile = new EmployerProfile
            {
                UserId = user.Id,
                CompanyName = request.CompanyName,
                CompanyDescription = request.CompanyDescription,
                Address = request.Address,
                Website = request.Website,
                Phone = request.Phone,
                Email = request.Email,
                BusinessType = request.BusinessType,
                IndustryType = request.IndustryType
            };

            _context.EmployerProfiles.Add(newProfile);
            _context.SaveChanges();

            return Ok(new { message = "สร้างข้อมูลบริษัทสำเร็จ รอการยืนยันตัวตนจากผู้ดูแลระบบ", profileId = newProfile.Id });
        }

        [HttpGet("my-profile")]
        public IActionResult GetMyProfile()
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.EmployerProfiles
                .Include(p => p.Files.OrderByDescending(f => f.UploadedAt))
                .FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างข้อมูลบริษัท");

            return Ok(profile);
        }

        [HttpPut("my-profile")]
        public IActionResult UpdateMyProfile(EmployerProfileCreateDto request)
        {
            var user = GetCurrentUser();
            if (user == null) return Unauthorized();

            var profile = _context.EmployerProfiles.FirstOrDefault(p => p.UserId == user.Id);
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างข้อมูลบริษัท");

            profile.CompanyName = request.CompanyName;
            profile.CompanyDescription = request.CompanyDescription;
            profile.Address = request.Address;
            profile.Website = request.Website;
            profile.Phone = request.Phone;
            profile.Email = request.Email;
            profile.BusinessType = request.BusinessType;
            profile.IndustryType = request.IndustryType;
            profile.UpdatedAt = DateTime.Now;

            profile.IsVerified = false;
            profile.VerifiedAt = null;

            _context.SaveChanges();

            return Ok(new { message = "อัปเดตข้อมูลบริษัทสำเร็จ ต้องรอการยืนยันตัวตนจากผู้ดูแลระบบอีกครั้ง" });
        }

        [HttpDelete("my-profile")]
        public IActionResult DeleteMyProfile()
        {
            var profile = FindMyProfile();
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างข้อมูลบริษัท");

            var paths = profile.Files
                .Select(f => (Root: RootFor(f.FileType), Url: (string?)f.FileUrl))
                .Append((Root: FileStorage.WebRoot(_env), Url: profile.LogoUrl))
                .ToList();

            _context.EmployerProfiles.Remove(profile);
            _context.SaveChanges();

            foreach (var (root, url) in paths) FileStorage.Delete(root, url);

            return Ok(new { message = "ลบข้อมูลบริษัทสำเร็จ" });
        }

        [HttpPost("my-profile/logo")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadLogo(IFormFile file)
        {
            var profile = FindMyProfile();
            if (profile == null) return BadRequest("กรุณาบันทึกข้อมูลบริษัทก่อนอัปโหลดโลโก้");

            var error = Validate(file, AllowedImageExtensions, MaxImageSizeBytes, out var ext);
            if (error != null) return BadRequest(error);

            var oldLogo = profile.LogoUrl;
            profile.LogoUrl = await FileStorage.SaveAsync(FileStorage.WebRoot(_env), Path.Combine("uploads", "employers"), file, ext);
            profile.UpdatedAt = DateTime.Now;
            _context.SaveChanges();
            FileStorage.Delete(FileStorage.WebRoot(_env), oldLogo);

            return Ok(new { logoUrl = profile.LogoUrl });
        }

        [HttpDelete("my-profile/logo")]
        public IActionResult DeleteLogo()
        {
            var profile = FindMyProfile();
            if (profile == null) return NotFound("คุณยังไม่ได้สร้างข้อมูลบริษัท");

            var oldLogo = profile.LogoUrl;
            profile.LogoUrl = null;
            profile.UpdatedAt = DateTime.Now;
            _context.SaveChanges();
            FileStorage.Delete(FileStorage.WebRoot(_env), oldLogo);

            return Ok(new { message = "ลบโลโก้สำเร็จ" });
        }

        // fileType: Image, BusinessRegistration (หนังสือรับรองนิติบุคคล), VatRegistration (ภ.พ.20)
        [HttpPost("my-profile/files")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadFile(IFormFile file, [FromForm] string fileType)
        {
            var profile = FindMyProfile();
            if (profile == null) return BadRequest("กรุณาบันทึกข้อมูลบริษัทก่อนอัปโหลดไฟล์");

            if (!EmployerFileType.All.Contains(fileType)) return BadRequest("ประเภทไฟล์ไม่ถูกต้อง");

            var isImage = fileType == EmployerFileType.Image;
            if (isImage && profile.Files.Count(f => f.FileType == EmployerFileType.Image) >= MaxImages)
                return BadRequest($"อัปโหลดรูปภาพประกอบได้ไม่เกิน {MaxImages} รูป");

            var error = isImage
                ? Validate(file, AllowedImageExtensions, MaxImageSizeBytes, out var ext)
                : Validate(file, AllowedDocumentExtensions, MaxDocumentSizeBytes, out ext);
            if (error != null) return BadRequest(error);

            var subFolder = isImage ? Path.Combine("uploads", "employers") : "employer-documents";
            var record = new EmployerFile
            {
                EmployerProfileId = profile.Id,
                FileType = fileType,
                FileName = Path.GetFileName(file.FileName),
                FileUrl = await FileStorage.SaveAsync(RootFor(fileType), subFolder, file, ext),
                FileSizeBytes = file.Length
            };
            _context.EmployerFiles.Add(record);

            // เอกสารรับรองเปลี่ยน ต้องให้ผู้ดูแลระบบตรวจใหม่
            if (!isImage) ResetVerification(profile);

            _context.SaveChanges();
            return Ok(record);
        }

        [HttpDelete("my-profile/files/{id}")]
        public IActionResult DeleteFile(int id)
        {
            var profile = FindMyProfile();
            var record = profile?.Files.FirstOrDefault(f => f.Id == id);
            if (profile == null || record == null) return NotFound("ไม่พบไฟล์");

            _context.EmployerFiles.Remove(record);
            if (record.FileType != EmployerFileType.Image) ResetVerification(profile);
            _context.SaveChanges();
            FileStorage.Delete(RootFor(record.FileType), record.FileUrl);

            return Ok(new { message = "ลบไฟล์สำเร็จ" });
        }

        [HttpGet("my-profile/files/{id}/download")]
        public IActionResult DownloadFile(int id)
        {
            var record = FindMyProfile()?.Files.FirstOrDefault(f => f.Id == id);
            if (record == null) return NotFound("ไม่พบไฟล์");

            var path = FileStorage.FullPath(RootFor(record.FileType), record.FileUrl);
            if (!System.IO.File.Exists(path)) return NotFound("ไม่พบไฟล์บนเซิร์ฟเวอร์");

            return PhysicalFile(path, "application/octet-stream", record.FileName);
        }

        private EmployerProfile? FindMyProfile()
        {
            var user = GetCurrentUser();
            return user == null
                ? null
                : _context.EmployerProfiles.Include(p => p.Files).FirstOrDefault(p => p.UserId == user.Id);
        }

        // รูปภาพเปิดได้ทั่วไป ส่วนเอกสารเก็บนอก wwwroot
        private string RootFor(string fileType) => fileType == EmployerFileType.Image
            ? FileStorage.WebRoot(_env)
            : Path.Combine(_env.ContentRootPath, "private-uploads");

        private static void ResetVerification(EmployerProfile profile)
        {
            profile.IsVerified = false;
            profile.VerifiedAt = null;
            profile.UpdatedAt = DateTime.Now;
        }

        private static string? Validate(IFormFile? file, string[] extensions, long maxBytes, out string ext)
        {
            ext = string.Empty;
            if (file == null || file.Length == 0) return "กรุณาเลือกไฟล์";
            if (file.Length > maxBytes) return $"ไฟล์ต้องมีขนาดไม่เกิน {maxBytes / (1024 * 1024)} MB";

            ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            return extensions.Contains(ext) ? null : "รองรับเฉพาะไฟล์ " + string.Join(", ", extensions);
        }
    }
}
