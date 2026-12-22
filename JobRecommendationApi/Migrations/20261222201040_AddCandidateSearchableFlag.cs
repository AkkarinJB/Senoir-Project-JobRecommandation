using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace JobRecommendationApi.Migrations
{
    /// <inheritdoc />
    public partial class AddCandidateSearchableFlag : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsSearchable",
                table: "CandidateProfiles",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsSearchable",
                table: "CandidateProfiles");
        }
    }
}
