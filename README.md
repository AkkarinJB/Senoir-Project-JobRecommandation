# Job Recommendation Web Application (`Udonthani.link` / `Udonthani.Job`)

A full-stack job portal and recommendation platform designed to connect job seekers and employers using **Content-based Filtering** and **Jaccard Similarity** skill matching.

---

## Table of Contents

- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [System Architecture & Key Features](#system-architecture--key-features)
- [Job–Candidate Matching Algorithm](#jobcandidate-matching-algorithm)
- [Quick Start](#quick-start)
- [Subproject Documentation](#subproject-documentation)

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 19 (Standalone Components, Signals), Tailwind CSS v4, Angular Material |
| **Backend** | ASP.NET Core 8 Web API (`net8.0`), Entity Framework Core 8 |
| **Database** | MySQL / MariaDB (`Pomelo.EntityFrameworkCore.MySql`) |
| **Authentication** | JWT Bearer Access Tokens + Refresh Token Rotation, BCrypt Password Hashing |
| **Matching Engine** | Content-based Filtering with Jaccard Similarity |

---

## Repository Structure

```text
Senoir-Project-JobRecommandation/
├── JobRecommendationApi/     # ASP.NET Core 8 RESTful Web API & EF Core MySQL data layer
├── JobRecommendationApp/     # Angular 19 SPA (Portal, Employer, and Admin interfaces)
└── README.md                 # Project overview and matching algorithm documentation
```

---

## System Architecture & Key Features

- **Role-Based Access Control (RBAC):** Supports three user roles — `JobSeeker`, `Employer`, and `Admin` — enforced via JWT claims on the backend and Angular route guards on the frontend.
- **Job Seeker Portal:** Candidate profile management with standardized skill master data, personalized skill-based job recommendations ranked by match percentage, job search, one-click application, and application status tracking.
- **Employer Workspace:** Company profile management (with admin verification workflow), job posting CRUD with skill tagging and categories, and applicant management with status updates (`Applied`, `Reviewed`, `Accepted`, `Rejected`).
- **Admin Dashboard:** User overview, employer verification/rejection workflow, job post moderation, and job category management.
- **Notifications & Email:** In-app notification persistence (`Notifications` table) and optional SMTP email delivery for new applications, application status changes, and employer verification.

---

## Job–Candidate Matching Algorithm

**Technique:** Content-based Filtering + Jaccard Similarity  
**Database:** `JobRecommendationDB`

### Overview

The system matches job seekers and job postings using **Content-based Filtering**: it extracts the skill sets from both a job seeker's profile and a job posting, represents each as a discrete set, and measures their overlap using the **Jaccard Similarity** coefficient. The same computation applies symmetrically to both matching directions:

- **Job Seeker → Job Postings:** Recommend and rank active job postings that best match the job seeker's skill set.
- **Employer → Candidate Profiles:** Identify candidate profiles that best match a job posting's required skills.

Only the roles of "requirement set" and "candidate set" swap between directions — the underlying algorithm is identical.

### Flowchart

```mermaid
flowchart TD
    A([Start]) --> B["Load requester's skill set A<br/>(job seeker's skills, OR a job posting's required skills)"]
    B --> C["Load the candidate pool<br/>(active job postings, OR candidate profiles)"]
    C --> D{"Pool has an<br/>unprocessed item?"}
    D -->|Yes| E["Take the next item from the pool"]
    E --> F["Extract the item's skill set B"]
    F --> G["Step 1 - Count skills:<br/>|A| and |B|"]
    G --> H["Step 2 - Intersection:<br/>A ∩ B (skills present in both sets)"]
    H --> I["Step 3 - Union:<br/>A ∪ B (all unique skills combined)"]
    I --> J["Step 4 - Jaccard Similarity:<br/>J(A,B) = |A ∩ B| / |A ∪ B|"]
    J --> K["Step 5 - Match percentage:<br/>J(A,B) x 100"]
    K --> L["Attach the score to the item<br/>and add it to the results"]
    L --> D
    D -->|No| M["Sort all results by<br/>match percentage, descending"]
    M --> N["Return the ranked result list to the user"]
    N --> O([End])
```

### Step-by-Step Definition

The core of the algorithm (Steps 1–5 in the flowchart) is the Jaccard Similarity coefficient:

$$J(A,B) = \frac{|A \cap B|}{|A \cup B|}$$

where **$A \cap B$** is the set of skills common to both sides, and **$A \cup B$** is the set of all distinct skills from both sides combined. The resulting index ranges from `0` (no skills in common) to `1` (identical skill sets).

| Step | Description |
|---|---|
| 1 | Enumerate and count the normalized skills in set $A$ and set $B$. |
| 2 | Compute the intersection $A \cap B$ — skills present in both sets. |
| 3 | Compute the union $A \cup B$ — all distinct skills from both sets combined. |
| 4 | Compute the Jaccard index by dividing the intersection size by the union size. |
| 5 | Multiply the result by `100` (rounded to 2 decimal places) to express it as a match percentage. |

### Worked Example

Consider a sales job posting requiring 5 skills and a candidate profile listing 4 skills:

| Variable | Meaning | Skill Set | Count |
|---|---|---|---|
| $A$ | Skills required by the job posting | `{ Product presentation, Negotiation, Driving license, Basic bookkeeping, Microsoft Excel }` | 5 |
| $B$ | Skills possessed by the candidate | `{ Product presentation, Driving license, Customer service, English communication }` | 4 |
| $A \cap B$ | Matching skills | `{ Product presentation, Driving license }` | 2 |
| $A \cup B$ | All distinct skills combined | `{ Product presentation, Negotiation, Driving license, Basic bookkeeping, Microsoft Excel, Customer service, English communication }` | 7 |

Applying Steps 1–5:

1. $|A| = 5$, $|B| = 4$
2. $|A \cap B| = 2$
3. $|A \cup B| = 7$
4. $J(A, B) = \frac{2}{7} \approx 0.2857$
5. $0.2857 \times 100 = \mathbf{28.57\%}$

**Interpretation:** The candidate is a **28.57%** match for the sales position because several required skills (negotiation, bookkeeping, Excel) are missing, even though the candidate shares two matching skills and brings two additional skills not requested in the posting.

### Rationale

Both a job seeker's skill profile and a job posting's required qualifications can be modeled cleanly as discrete sets of normalized skills. Jaccard Similarity directly measures set overlap without requiring historical interaction data from other users (avoiding the cold-start limitation of Collaborative Filtering), and yields an intuitive percentage score for both job seekers and employers.

---

## Quick Start

### 1. Start the Backend API
```bash
cd JobRecommendationApi
dotnet restore
dotnet ef database update
dotnet run
```
The API runs at `http://localhost:5244` with Swagger UI available at `http://localhost:5244/swagger` in Development mode.

### 2. Start the Frontend App
```bash
cd JobRecommendationApp
npm install
npm start
```
Open `http://localhost:4200/` in your browser.

---

## Subproject Documentation

For detailed architecture, database schemas, API endpoints, routing, and configuration instructions, see:

- **Backend API Documentation:** [`JobRecommendationApi/README.md`](./JobRecommendationApi/README.md)
- **Frontend App Documentation:** [`JobRecommendationApp/README.md`](./JobRecommendationApp/README.md)
