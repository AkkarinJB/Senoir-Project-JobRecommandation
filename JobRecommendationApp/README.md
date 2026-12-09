# JobRecommendationApp

Single-page web application for the **Udonthani.Job** job portal and recommendation platform, built with **Angular 19**, **Standalone Components**, **Angular Signals**, **Tailwind CSS v4**, and **Angular Material**. It integrates with `JobRecommendationApi` to deliver role-based experiences for job seekers, employers, and administrators.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Authentication, Interceptor & Guards](#authentication-interceptor--guards)
- [Routes & Features by Role](#routes--features-by-role)
- [Shared Components & Base Classes](#shared-components--base-classes)
- [Environment Configuration](#environment-configuration)
- [Getting Started](#getting-started)

---

## Tech Stack

| Component | Package / Technology | Version |
|---|---|---|
| Framework | Angular (Standalone Components & Signals) | `^19.2.0` |
| Language | TypeScript | `~5.7.2` |
| State & Async | Angular Signals & RxJS | `~7.8.0` |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`) + Custom Brand Palette | `^4.3.2` |
| UI Components | Angular Material (`azure-blue` theme) & Angular CDK | `^19.2.19` |
| Build & Testing | Angular CLI, Karma, Jasmine | `^19.2.23` |

---

## Project Structure

```text
JobRecommendationApp/
├── public/                                # Static assets (favicon.ico, robots.txt)
├── src/
│   ├── environments/
│   │   ├── environment.ts                 # Development API URL (http://localhost:5244/api)
│   │   └── environment.production.ts      # Production API URL (https://api.udonthani.link/api)
│   ├── styles.css                         # Tailwind v4 @theme tokens (--color-brand-*) & shared classes
│   └── app/
│       ├── app.config.ts                  # Router, HttpClient + authInterceptor, AnimationsAsync
│       ├── app.routes.ts                  # Lazy-loaded top-level routes (/admin, /employer, '')
│       ├── core/
│       │   ├── auth/
│       │   │   ├── auth.service.ts        # Signal-based session state, localStorage, refresh lock
│       │   │   ├── auth.interceptor.ts    # Attaches Bearer JWT & handles transparent 401 refresh
│       │   │   ├── jwt.util.ts            # Decodes JWT payload claims & checks expiration
│       │   │   ├── role.guard.ts          # Enforces role access and preserves returnUrl
│       │   │   ├── guest.guard.ts         # Redirects authenticated users away from login/register
│       │   │   └── admin.guard.ts         # Admin route guard
│       │   ├── errors/                    # Centralized error constants & ErrorMessageService
│       │   ├── models/                    # TypeScript interfaces aligned with API DTOs
│       │   ├── services/                  # Typed HTTP services (Job, Profile, Application, Skill, Admin, etc.)
│       │   └── utils/
│       │       └── http-error.util.ts     # Extracts messages from ASP.NET ValidationProblemDetails & HTTP errors
│       ├── shared/
│       │   ├── base/
│       │   │   ├── list-page-base.ts      # Base class for list views (isLoading, errorMessage)
│       │   │   └── form-page-base.ts      # Base class for form views (isSubmitting, error/success messages)
│       │   └── skill-chip-select/         # Reusable autocomplete skill chip picker with inline creation
│       └── features/
│           ├── portal/                    # Public pages & JobSeeker workspace
│           ├── employer/                  # Employer dashboard, company profile, job & applicant management
│           └── admin/                     # Admin dashboard, employer verification, moderation, categories
├── angular.json
└── package.json
```

---

## Authentication, Interceptor & Guards

- **Session Management (`AuthService`):** Persists `jr_access_token` and `jr_refresh_token` in `localStorage`. Decodes JWT claims (`username`, `email`, `role`, `uid`) via `jwt.util.ts` and exposes reactive read-only signals (`currentUser`, `role`, `isAuthenticated`).
- **Automatic Token Refresh (`authInterceptor`):**
  - Attaches `Authorization: Bearer <token>` to all outgoing requests targeting `environment.apiUrl` (excluding `/Auth/login`, `/Auth/register`, and `/Auth/refresh`).
  - On HTTP `401`, invokes `AuthService.refreshAccessToken()` (deduplicating concurrent refresh calls via `refreshInFlight$` and `shareReplay(1)`) and replays the failed request with the new token. If refresh fails, clears the session and navigates to `/login`.
- **Route Guards:**
  - `roleGuard(allowedRoles)`: Redirects unauthenticated visitors to `/login?returnUrl=...` and redirects users with mismatched roles to their role's home route (`/`, `/employer`, or `/admin`).
  - `guestGuard`: Prevents already-authenticated users from accessing `/login` or `/register`.

---

## Routes & Features by Role

### 1. Public & Job Seeker Portal (`/`)
Rendered inside `PortalLayoutComponent` with `PortalNavbarComponent`:

| Route | Access | Component | Capabilities |
|---|---|---|---|
| `/` | Public | `HomeComponent` | Landing page and quick navigation to job search |
| `/jobs` | Public / `JobSeeker` | `JobListComponent` | Search jobs by title or company name. When signed in as a `JobSeeker` with a profile, automatically switches to **Recommendation Mode** (`RecommendationService.getRecommendedJobs()`) to display `matchPercentage` and `matchedSkills` |
| `/jobs/:id` | Public / `JobSeeker` | `JobDetailComponent` | View job description, salary, location, required skills, and submit an application |
| `/login` | Guest only | `LoginComponent` | Sign in and redirect to `returnUrl` or role home page |
| `/register` | Guest only | `RegisterComponent` | Register a new `JobSeeker` or `Employer` account |
| `/my-profile` | `JobSeeker` | `MyProfileComponent` | Create, update, or delete candidate profile with `SkillChipSelectComponent` |
| `/my-applications` | `JobSeeker` | `MyApplicationsComponent` | Track application statuses (`Applied`, `Reviewed`, `Accepted`, `Rejected`) |

> Note: `AlgorithmDemoComponent` and `AlgorithmDemoService` are included in the codebase for demonstrating Jaccard Similarity step-by-step (their route and navbar link are currently commented out in `portal.routes.ts`).

### 2. Employer Workspace (`/employer` — `roleGuard(['Employer'])`)
Rendered inside `EmployerLayoutComponent` with `EmployerSidebarComponent`:

| Route | Component | Capabilities |
|---|---|---|
| `/employer/dashboard` | `EmployerDashboardComponent` | Overview of total jobs, active jobs, and company verification status |
| `/employer/company-profile` | `EmployerCompanyProfileComponent` | Create and update company profile; displays admin verification status |
| `/employer/jobs` | `EmployerJobListComponent` | List and delete the employer's job postings, with links to edit or view applicants |
| `/employer/jobs/create` | `EmployerJobFormComponent` | Create a job posting using `SkillChipSelectComponent` and inline category creation |
| `/employer/jobs/:id/edit` | `EmployerJobFormComponent` | Edit an existing job posting |
| `/employer/jobs/:jobId/applicants` | `EmployerApplicantsComponent` | Review applicants' skills and experience, and update application statuses |

### 3. Admin Workspace (`/admin` — `roleGuard(['Admin'])`)
Rendered inside `AdminLayoutComponent` with `AdminSidebarComponent`:

| Route | Component | Capabilities |
|---|---|---|
| `/admin/dashboard` | `DashboardComponent` | Summary metrics: total users, total job postings, and pending employer verifications |
| `/admin/employers` | `AdminEmployersComponent` | Review pending employer profiles and approve (`verify`) or reject (`reject`) them |
| `/admin/manage-jobs` | `AdminManageJobsComponent` | Moderate all job postings across the platform and remove inappropriate posts |
| `/admin/categories` | `AdminCategoriesComponent` | Full CRUD for job categories using Angular Material (`MatTable`, `MatDialog`, `MatSnackBar`) |

---

## Shared Components & Base Classes

- **`SkillChipSelectComponent` (`app-skill-chip-select`):** Searchable autocomplete chip selector backed by `SkillService`. Supports selecting existing skills or creating new master-data skills on the fly via Enter or button click.
- **`ListPageBase` & `FormPageBase`:** Abstract base classes standardizing `isLoading`, `isSubmitting`, `errorMessage`, and `successMessage` signals alongside `extractErrorMessage` error parsing.
- **Design System (`src/styles.css`):** Defines a custom Tailwind CSS v4 `@theme` color palette (`--color-brand-50` through `--color-brand-950`) and reusable component utility classes (`.btn-primary`, `.btn-outline`, `.form-input`, `.card`, `.sidebar-link`).

---

## Environment Configuration

| File | `production` | `apiUrl` |
|---|---|---|
| `src/environments/environment.ts` | `false` | `http://localhost:5244/api` |
| `src/environments/environment.production.ts` | `true` | `https://api.udonthani.link/api` |

---

## Getting Started

### Prerequisites
- Node.js (LTS v20+ recommended) and npm
- Running `JobRecommendationApi` instance at `http://localhost:5244` (or update `apiUrl` in `src/environments/environment.ts`)

### Development Server
```bash
cd JobRecommendationApp
npm install
npm start
```
Navigate to `http://localhost:4200/`. The application reloads automatically on source file changes.

### Build & Test
```bash
# Production build (outputs to dist/job-recommendation-app)
npm run build

# Run unit tests with Karma & Jasmine
npm test
```
