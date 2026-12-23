namespace JobRecommendationApi.Services
{
    // บันทึก/ลบไฟล์อัปโหลด ใช้ร่วมกันระหว่างโปรไฟล์ผู้หางานและโปรไฟล์บริษัท
    public static class FileStorage
    {
        public static string WebRoot(IWebHostEnvironment env) =>
            env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");

        public static async Task<string> SaveAsync(string rootPath, string subFolder, IFormFile file, string ext)
        {
            var targetFolder = Path.Combine(rootPath, subFolder);
            Directory.CreateDirectory(targetFolder);

            var uniqueName = $"{Guid.NewGuid():N}{ext}";
            await using var stream = new FileStream(Path.Combine(targetFolder, uniqueName), FileMode.Create);
            await file.CopyToAsync(stream);

            return $"/{subFolder.Replace('\\', '/')}/{uniqueName}";
        }

        public static string FullPath(string rootPath, string relativeUrl) =>
            Path.Combine(rootPath, relativeUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));

        public static void Delete(string rootPath, string? relativeUrl)
        {
            if (string.IsNullOrWhiteSpace(relativeUrl)) return;

            var fullPath = FullPath(rootPath, relativeUrl);
            if (File.Exists(fullPath)) File.Delete(fullPath);
        }
    }
}
