# JobRecommendationApi

RESTful backend API for the **Udonthani.link / Udonthani.Job** job recommendation platform, built with **ASP.NET Core 8 Web API**, **Entity Framework Core**, and **MySQL**. It provides JWT authentication with refresh token rotation, role-based access control, skill-based job recommendations using **Jaccard Similarity**, application tracking, and notification delivery.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema & Entities](#database-schema--entities)
- [Authentication & Authorization](#authentication--authorization)
- [Recommendation Engine](#recommendation-engine)
- [Notifications & Email Service](#notifications--email-service)
- [API Endpoints](#api-endpoints)
- [Getting Started](#getting-started)

---

## Tech Stack

| Component | Package / Technology | Version |
|---|---|---|
| Runtime & Framework | .NET / ASP.NET Core Web API | `net8.0` |
| ORM | `Microsoft.EntityFrameworkCore`, `.Design`, `.Tools` | `8.0.*` |
| Database Driver | `Pomelo.EntityFrameworkCore.MySql` (MySQL / MariaDB) | `8.0.*` |
| Authentication | `Microsoft.AspNetCore.Authentication.JwtBearer` | `8.0.*` |
| Password Hashing | `BCrypt.Net-Next` | `4.2.0` |
| OpenAPI / Swagger | `Swashbuckle.AspNetCore` / `Microsoft.AspNetCore.OpenApi` | `6.6.2` / `8.0.22` |

---

## Project Structure

```text
JobRecommendationApi/
├── Controllers/
│   ├── BaseApiController.cs               # Shared base controller providing GetCurrentUser()
│   ├── Admin/
│   │   └── AdminController.cs             # User listing, employer verification, job moderation, category CRUD
│   ├── Auth/
│   │   └── AuthController.cs              # Register, login, refresh token rotation, logout
│   ├── Jobs/
│   │   ├── CandidateProfileController.cs  # Candidate profile CRUD
│   │   ├── CategoryController.cs          # Public category listing & get-or-create endpoint
│   │   ├── EmployerProfileController.cs   # Employer profile CRUD (resets verification on update)
│   │   ├── JobApplicationController.cs    # Job applications, applicant lists, status updates
│   │   ├── JobController.cs               # Job postings CRUD
│   │   └── SkillController.cs             # Skill master data search & get-or-create
│   ├── Notifications/
│   │   └── NotificationController.cs      # User notification retrieval and read-state updates
│   └── Recommendation/
│       ├── AlgorithmDemoController.cs     # Interactive Jaccard Similarity breakdown demo
│       └── RecommendationController.cs    # Ranked job recommendations for the current candidate
├── Data/
│   └── AppDbContext.cs                    # EF Core DbContext, indexes, and join-table configuration
├── DTOs/                                  # Request and response Data Transfer Objects
├── Migrations/                            # EF Core database migrations
├── Models/                                # Domain entity classes and status/type constants
├── Properties/
│   └── launchSettings.json                # Development profiles (http: 5244, https: 7275)
├── Services/
│   ├── IMatchingService.cs / MatchingService.cs          # Jaccard Similarity calculation
│   ├── ITokenService.cs / TokenService.cs                # JWT & refresh token generation
│   ├── IEmailService.cs / SmtpEmailService.cs            # SMTP email sender
│   └── INotificationService.cs / NotificationService.cs  # Notification persistence + email dispatch
├── appsettings.json                       # Connection string, JWT, CORS, AdminSeed, SMTP config
└── Program.cs                             # Service registration, middleware pipeline, admin seeding
```

---

## Database Schema & Entities

Configured in `AppDbContext` targeting MySQL (`JobRecommendationDB`):

| Entity / Table | Description | Constraints & Relationships |
|---|---|---|
| `Users` | Registered user accounts | `Username` (Unique, max 50), `Email` (Unique, max 100), `Role` (`JobSeeker`, `Employer`, `Admin`) |
| `CandidateProfiles` | Job seeker profiles | `UserId` (Unique 1:1), `ExpectedSalary` (`decimal(18,2)`), `ExperienceYears`, `PreferredLocation`, many-to-many with `Skills` via `CandidateProfileSkills` |
| `EmployerProfiles` | Company profiles | `UserId` (Unique 1:1), `IsVerified` (default `false`), `VerifiedAt` |
| `JobPosts` | Job postings | `OfferedSalary` (`decimal(18,2)`), `IsActive` (default `true`), `EmployerId`, `CategoryId`, many-to-many with `Skills` via `JobPostSkills` |
| `JobCategories` | Job categories | `Id` (Base64-encoded GUID string), `Name` |
| `Skills` | Standardized skill master data | `Name` (Unique), deduplicated case-insensitively on creation |
| `JobApplications` | Submitted applications | Unique composite index on `(JobPostId, CandidateProfileId)`, `Status` (`Applied`, `Reviewed`, `Accepted`, `Rejected`) |
| `Notifications` | In-app notifications | Indexed by `UserId`, `Type` (`NewApplication`, `ApplicationStatusChanged`, `EmployerVerified`), `IsRead` |
| `RefreshTokens` | Session refresh tokens | `Token` (Unique), `ExpiresAt`, `RevokedAt`, `ReplacedByToken`, computed `IsActive` |

---

## Authentication & Authorization

- **Password Security:** Passwords are hashed and verified using `BCrypt.Net.BCrypt`. Registration requires a minimum password length of 8 characters (`UserRegisterDto`).
- **JWT Access Tokens:** Signed with HMAC-SHA256 (`Jwt:Key`), embedding `ClaimTypes.Name`, `ClaimTypes.Email`, `ClaimTypes.Role`, and `uid` claims (default lifetime: `30` minutes via `Jwt:AccessTokenExpiryMinutes`).
- **Refresh Token Rotation:** Calling `POST /api/Auth/refresh` revokes the existing refresh token (`RevokedAt`), records `ReplacedByToken`, and issues a new 64-byte cryptographic random refresh token (default lifetime: `7` days via `Jwt:RefreshTokenExpiryDays`) alongside a fresh access token.
- **Role-Based Access Control (RBAC):**
  - `JobSeeker` & `Employer`: Self-registration allowed via `/api/Auth/register`.
  - `Admin`: Seeded automatically at application startup in `Program.cs` when no `Admin` user exists, using `AdminSeed` configuration values.

---

## Recommendation Engine

`MatchingService` implements **Content-based Filtering** with **Jaccard Similarity**:

1. Extracts the job posting's `RequiredSkills` as set $A$ and the candidate profile's `Skills` as set $B$.
2. Tokenizes skill strings by `,` and space delimiters, trims whitespace, normalizes to lowercase, and stores them in `HashSet<string>` collections.
3. Evaluates:
   $$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$
4. Computes `MatchPercentage = Math.Round(J(A, B) * 100, 2)` and sorts active job postings in descending order by match percentage.

`AlgorithmDemoController` exposes `POST /api/AlgorithmDemo/jaccard` to inspect `SetA`, `SetB`, `Intersection`, `Union`, counts, and `MatchPercentage` for arbitrary skill inputs.

---

## Notifications & Email Service

`NotificationService` triggers on three domain events:

1. **`NewApplication`** — Notifies the employer when a job seeker applies to their posting.
2. **`ApplicationStatusChanged`** — Notifies the job seeker when an employer updates their application status.
3. **`EmployerVerified`** — Notifies the employer when an admin verifies their company profile.

Each notification is saved to the `Notifications` table and dispatched via `SmtpEmailService` (`System.Net.Mail.SmtpClient` with SSL enabled). If `Smtp:Host` is left unconfigured, `SmtpEmailService` logs a warning and skips email delivery gracefully without failing the API request.

---

## API Endpoints

### Auth (`/api/Auth`)
| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/Auth/register` | Public | Register a `JobSeeker` or `Employer` account |
| `POST` | `/api/Auth/login` | Public | Authenticate and receive `token`, `refreshToken`, and `role` |
| `POST` | `/api/Auth/refresh` | Public | Rotate refresh token and issue a new access token |
| `POST` | `/api/Auth/logout` | Authenticated | Revoke the provided refresh token |
| `GET` | `/api/Auth/test` | Authenticated | Verify JWT authentication |

### Jobs (`/api/Job`)
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/Job` | Public | List all active job postings (`IsActive == true`) |
| `GET` | `/api/Job/{id}` | Public | Get details for a specific job posting |
| `GET` | `/api/Job/my-jobs` | `Employer` | List job postings created by the current employer |
| `POST` | `/api/Job` | `Employer` | Create a new job posting |
| `PUT` | `/api/Job/{id}` | `Employer` | Update an owned job posting |
| `DELETE` | `/api/Job/{id}` | `Employer` | Delete an owned job posting |

### Profiles (`/api/CandidateProfile`, `/api/EmployerProfile`)
| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/CandidateProfile` | Authenticated | Create candidate profile |
| `GET` | `/api/CandidateProfile/my-profile` | Authenticated | Get current candidate profile |
| `PUT` | `/api/CandidateProfile/my-profile` | Authenticated | Update current candidate profile |
| `DELETE` | `/api/CandidateProfile/my-profile` | Authenticated | Delete current candidate profile |
| `POST` | `/api/EmployerProfile` | `Employer` | Create company profile (pending verification) |
| `GET` | `/api/EmployerProfile/my-profile` | `Employer` | Get current company profile |
| `PUT` | `/api/EmployerProfile/my-profile` | `Employer` | Update company profile (resets `IsVerified` to `false`) |

### Applications (`/api/JobApplication`)
| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/JobApplication/{jobId}/apply` | `JobSeeker` | Apply to an active job (requires candidate profile; prevents duplicates) |
| `GET` | `/api/JobApplication/my-applications` | `JobSeeker` | List the candidate's submitted applications |
| `GET` | `/api/JobApplication/job/{jobId}` | `Employer` | List applicants for an owned job posting |
| `PUT` | `/api/JobApplication/{applicationId}/status` | `Employer` | Update status (`Applied`, `Reviewed`, `Accepted`, `Rejected`) |

### Master Data (`/api/Skill`, `/api/Category`)
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/Skill?search=` | Authenticated | Search or list standardized skills |
| `POST` | `/api/Skill` | Authenticated | Get-or-create a skill (case-insensitive) |
| `GET` | `/api/Category` | Public | List all job categories ordered by name |
| `POST` | `/api/Category` | Authenticated | Get-or-create a job category (case-insensitive) |

### Recommendation & Demo (`/api/Recommendation`, `/api/AlgorithmDemo`)
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/Recommendation/match-jobs` | Authenticated | Get active jobs ranked by Jaccard Similarity for the current candidate |
| `POST` | `/api/AlgorithmDemo/jaccard` | Public | Compute a detailed Jaccard Similarity breakdown |

### Notifications (`/api/Notification`)
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/Notification/my-notifications` | Authenticated | List notifications for the current user |
| `PUT` | `/api/Notification/{id}/read` | Authenticated | Mark a single notification as read |
| `PUT` | `/api/Notification/read-all` | Authenticated | Mark all unread notifications as read |

### Admin (`/api/Admin`)
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/Admin/users` | `Admin` | List all registered users |
| `GET` | `/api/Admin/employers/pending` | `Admin` | List employer profiles awaiting verification |
| `POST` | `/api/Admin/employers/{id}/verify` | `Admin` | Verify an employer profile and notify them |
| `POST` | `/api/Admin/employers/{id}/reject` | `Admin` | Reject/revoke employer verification |
| `GET` | `/api/Admin/jobs` | `Admin` | List all job postings (including inactive) for moderation |
| `DELETE` | `/api/Admin/jobs/{id}` | `Admin` | Remove any job posting |
| `GET` | `/api/Admin/categories` | Public | List all job categories |
| `POST` | `/api/Admin/categories` | `Admin` | Create a new job category |
| `PUT` | `/api/Admin/categories/{**id}` | `Admin` | Update an existing job category |
| `DELETE` | `/api/Admin/categories/{**id}` | `Admin` | Delete a job category |

---

## Getting Started

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- MySQL or MariaDB Server
- `dotnet-ef` CLI tool (`dotnet tool install --global dotnet-ef`)

### 1. Configuration (`appsettings.json`)
Review and update `appsettings.json` (use User Secrets or environment variables for sensitive production credentials):

- `ConnectionStrings:DefaultConnection` — MySQL connection string (`JobRecommendationDB`)
- `Jwt:Key` — Signing secret for JWT tokens
- `AllowedOrigins` — Allowed CORS frontend origins (defaults to `["http://localhost:4200"]`)
- `AdminSeed` — Default `Username`, `Email`, and `Password` seeded on startup if no admin exists
- `Smtp` — SMTP settings (`Host`, `Port`, `Username`, `Password`, `FromEmail`, `FromName`)

### 2. Apply Database Migrations
```bash
cd JobRecommendationApi
dotnet restore
dotnet ef database update
```

### 3. Run the API Server
```bash
dotnet run
```
- **HTTP:** `http://localhost:5244`
- **HTTPS (`https` profile):** `https://localhost:7275`
- **Swagger UI (Development):** `http://localhost:5244/swagger`
