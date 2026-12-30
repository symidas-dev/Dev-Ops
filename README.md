# Applied DevOps — Hospital Management Web Application

> **Course:** Applied DevOps (Graduate Study — Software Engineering, 3rd Semester, Algebra Bernays)  
> **Repository:** [`symidas-dev/Dev-Ops`](https://github.com/symidas-dev/Dev-Ops)  
> **Project Board:** [Applied DevOps - Hospital Management](https://github.com/users/symidas-dev/projects/1)

This repository implements a **Hospital Management Web Application** as a practical foundation to demonstrate an automated, observable, and traceable **CI/CD DevOps pipeline** using **GitHub Issues**, **GitHub Projects**, **Pull Requests**, **GitHub Actions (Self-Hosted Runner)**, **Playwright**, **Docker**, **Prometheus + Grafana**, and **GitHub Container Registry (GHCR)**.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Node.js (Express.js) |
| **Database** | SQLite (`better-sqlite3` / `sqlite3`) |
| **Frontend** | Server-rendered HTML/EJS |
| **Authentication & Security** | Session-based auth, `bcrypt` password hashing, strict backend RBAC |
| **Containerization** | Docker + Docker Compose (`HEALTHCHECK`, `restart: unless-stopped`) |
| **CI/CD** | GitHub Actions (`self-hosted` runner) + GHCR (`ghcr.io/symidas-dev/dev-ops`) |
| **E2E Testing** | Playwright |
| **Observability** | Prometheus (`prom-client` `/metrics`) + Grafana |

---

## LO1 — Requirements Analysis & Task Decomposition (9 pts)

### Functional Requirements

1. **Authentication & Role-Based Access Control (RBAC)**
   - Mandatory login before accessing any protected route.
   - Three distinct roles with strict backend enforcement:
     - **Admin:** Manage doctors (create, view, edit, logical deactivation) and system users.
     - **Receptionist:** Manage patients and appointments; **cannot** modify doctors' medical notes.
     - **Doctor:** View assigned patients with appointments, record/view medical visit history, and export authorized data to **CSV**.
2. **Patient Management**
   - Register new patients (name, date of birth, contact details, address).
   - Search and view existing patient records.
   - Edit patient information.
   - Logical deactivation of inactive patients while preserving historical appointment records.
3. **Doctor Management**
   - Register doctors (name, contact details, medical specialization).
   - View, edit, and logically deactivate unavailable doctors.
   - Query doctor availability and specialization.
4. **Appointment Management**
   - Schedule appointments by selecting patient, doctor, date, time, and reason.
   - Track appointment status: `scheduled`, `completed`, `cancelled`.
   - **Business Rule:** Prevent a doctor from being assigned two appointments at the exact same date and time.
   - View, update, or cancel existing appointments.
5. **Medical Records & Reporting**
   - Doctors can access patients with scheduled/completed appointments with them.
   - Record visit details: visit date, diagnosis, and consultation notes.
   - Authorized medical staff can view previous consultation records.
   - Export authorized appointments/medical information to **CSV**.

### Non-Functional Requirements

| Category | Requirement | Verification |
| :--- | :--- | :--- |
| **Performance** | Normal application requests processed in **< 2 seconds** under demonstration workload. | Integration tests & Prometheus HTTP latency metrics. |
| **Availability & Self-Healing** | Automatic recovery from application or container failures. | Docker `HEALTHCHECK` + `restart: unless-stopped` policy. |
| **Security** | Passwords hashed (`bcrypt`, never plaintext); mandatory authentication; strict backend RBAC. | Unit/integration security tests & E2E role checks. |

### Task Decomposition

| Issue | Title | Labels | Scope |
| :---: | :--- | :--- | :--- |
| `#1` | `[LO1-LO9] Documentación técnica y análisis en README.md` | `documentation` | Full written analysis (LO1–LO9) |
| `#2` | `[App] Scaffold inicial: Express, SQLite, EJS y endpoint /health` | `feature` | Express app, SQLite schema, `/health` |
| `#3` | `[App] Autenticación segura y control de acceso por roles (RBAC)` | `security`, `feature` | Login, `bcrypt`, RBAC middleware |
| `#4` | `[App] Módulo de gestión de pacientes (CRUD + baja lógica)` | `feature` | Patients CRUD + soft delete |
| `#5` | `[App] Módulo de gestión de doctores y usuarios (Admin)` | `feature` | Doctors & users CRUD (Admin only) |
| `#6` | `[App] Módulo de gestión de citas y prevención de solapamientos` | `feature` | Appointments CRUD + double-booking prevention |
| `#7` | `[App] Historial médico y exportación a CSV (Doctor)` | `feature` | Medical notes + CSV export |
| `#8` | `[LO6/LO9] Containerización (Docker) y Observabilidad (Prometheus + Grafana)` | `devops`, `observability` | `Dockerfile`, `docker-compose.yml`, `/metrics` |
| `#9` | `[LO5] Pipeline CI en GitHub Actions con Self-Hosted Runner` | `devops` | `.github/workflows/ci.yml` on `self-hosted` |
| `#10` | `[LO8/LO6] Tests E2E con Playwright y Pipeline CD a GHCR` | `testing`, `devops` | Playwright E2E + GHCR SemVer publish |

---

## LO2 — Branching Strategy Comparison & Justification (10 pts)

### Comparison: GitFlow vs. Trunk-Based Development / GitHub Flow

| Criterion | GitFlow | Trunk-Based Development / GitHub Flow |
| :--- | :--- | :--- |
| **Branch Structure** | Long-lived `main` and `develop`, plus `feature/*`, `release/*`, `hotfix/*`. | Single long-lived `main` branch; short-lived `feature/*`, `fix/*`, `docs/*` branches. |
| **Integration Frequency** | Infrequent; features accumulate in `develop` before `release/*` merges. | Continuous; small, atomic PRs merged directly into `main` after CI passes. |
| **Merge Conflict Risk** | High, due to long-lived parallel branches. | Low, because branches are short-lived and rebased/merged frequently. |
| **CI/CD Alignment** | Complex; requires separate pipeline rules per branch type. | Native fit; every PR triggers CI, and every merge to `main` triggers CD. |
| **Pros** | Clear separation of release staging and hotfixes for scheduled releases. | Fast feedback, minimal overhead, always-deployable `main`, ideal for CI/CD. |
| **Cons** | Heavy ceremony, slower delivery, high merge-conflict overhead for small teams. | Requires strong automated testing and discipline to keep `main` green. |

### Chosen Strategy: Trunk-Based Development / GitHub Flow

For this project, **Trunk-Based Development / GitHub Flow** is the optimal choice:
- **Continuous Integration Alignment:** Every short-lived branch (`feature/*`, `fix/*`, `docs/*`, or `review/*`) is validated by GitHub Actions before merging into `main`.
- **Traceability:** Each branch maps 1:1 to a GitHub Issue and Pull Request (`Closes #<id>`), making the development history transparent in GitHub.
- **Velocity:** Eliminates the ceremony of `develop` and `release/*` branches, allowing rapid, safe iteration on a single-service web application.

---

## LO3 — Task Tracking & Definition of Done (9 pts)

All work is tracked transparently in **GitHub Projects**:
- **Board:** [Applied DevOps - Hospital Management](https://github.com/users/symidas-dev/projects/1)
- **Issues:** [symidas-dev/Dev-Ops/issues](https://github.com/symidas-dev/Dev-Ops/issues)

### Workflow

```text
Requirement → GitHub Issue (with DoD) → GitHub Project Task → Git Branch → Pull Request → Merge → CI/CD (Build → Test → Publish to GHCR)
```

### Definition of Done (DoD) Standard
Every GitHub Issue includes an explicit **Definition of Done (DoD)** checklist requiring:
1. Functional implementation matching the acceptance criteria.
2. Automated unit/integration/E2E tests passing locally and in CI.
3. Code reviewed and merged via a **Pull Request** linked to the Issue (`Closes #<id>`).
4. Relevant documentation updated if applicable.

---

## LO4 — Continuous Integration Report & Versioning Strategy (10 pts)

### Why Continuous Integration (CI) is Essential

1. **Streamlined Workflow:** Automating build, lint, and test execution on every Pull Request removes manual verification bottlenecks and provides immediate feedback to developers.
2. **Error Reduction:** Running automated unit, integration, and E2E tests before code reaches `main` catches regressions (such as RBAC bypasses or appointment double-booking bugs) early, when they are cheapest to fix.
3. **Team Collaboration:** A shared, automated quality gate ensures that all contributors adhere to the same standards, preventing "works on my machine" issues and keeping `main` in a permanently deployable state.

### Versioning Strategy: Semantic Versioning (SemVer)

This project follows **Semantic Versioning (`MAJOR.MINOR.PATCH`)**:
- **`MAJOR` (`X.0.0`):** Incompatible API, database schema, or breaking workflow changes.
- **`MINOR` (`0.X.0`):** Backward-compatible new features (e.g., adding a new module or CSV export).
- **`PATCH` (`0.0.X`):** Backward-compatible bug fixes and security patches.

Git tags (e.g., `v1.0.0`) and Docker image tags published to **GHCR** (`ghcr.io/symidas-dev/dev-ops:1.0.0`, `:latest`, and `:<short-sha>`) follow this scheme for full traceability between source code and deployed artifacts.

---

## LO5 — Continuous Integration Pipeline (Self-Hosted Runner) (9 pts)

The CI pipeline is defined in `.github/workflows/ci.yml` and executes on a **self-hosted GitHub Actions runner** (`runs-on: self-hosted`).

### Pipeline Stages
1. **Checkout & Setup:** Checks out the repository and configures Node.js.
2. **Install Dependencies:** Runs `npm ci` for reproducible dependency installation.
3. **Build & Lint:** Verifies syntax, static checks, and application startup.
4. **Automated Tests:** Executes unit/integration tests and Playwright E2E tests.
5. **Package:** Builds the Docker image to verify containerization readiness.

---

## LO6 — Continuous Delivery Pipeline & Prototype Deployment (10 pts)

The CD pipeline publishes the containerized application and build/test artifacts to **GitHub Container Registry (GHCR)** at `ghcr.io/symidas-dev/dev-ops`.

### Delivered Artifacts
- **Container Image:** `ghcr.io/symidas-dev/dev-ops:<semver-tag>` and `:latest`.
- **Pipeline Artifacts:** Playwright HTML test reports, screenshots/traces on failure, and CI/CD execution logs uploaded via `actions/upload-artifact`.

### Prototype Environment Deployment Steps

1. **Authenticate to GHCR** (if pulling a private package):
   ```bash
   echo "$GITHUB_TOKEN" | docker login ghcr.io -u <username> --password-stdin
   ```
2. **Start the Prototype Stack** (App + Prometheus + Grafana):
   ```bash
   docker compose up -d
   ```
3. **Verify Health & Self-Healing:**
   - Check `/health`: `curl -f http://localhost:3000/health`
   - Verify container status: `docker compose ps` (shows `healthy`).
   - Test auto-recovery: `docker kill <app-container>` — Docker's `restart: unless-stopped` policy automatically restarts the container.

---

## LO7 — E2E Automation Tool Comparison & Justification (10 pts)

### Comparison: Playwright vs. Selenium

| Criterion | Playwright | Selenium |
| :--- | :--- | :--- |
| **Architecture** | Direct WebSocket/CDP protocol communication with browser engines. | WebDriver HTTP JSON-wire protocol requiring separate browser drivers. |
| **Auto-Waiting** | Built-in smart auto-waiting for elements, network, and animations. | Manual explicit/implicit waits required; prone to flakiness. |
| **Speed & Reliability** | Fast, isolated browser contexts per test; low flakiness. | Slower session startup; higher maintenance for dynamic UIs. |
| **CI/CD & Debugging** | Native trace viewer, video, screenshots, and HTML reports out of the box. | Requires third-party plugins/frameworks for rich reporting and tracing. |
| **Multi-Browser** | Chromium, Firefox, WebKit from a single API. | Chrome, Firefox, Safari, Edge via separate drivers. |

### Chosen Tool: Playwright

**Playwright** is selected for this project because:
- **Reliability in CI:** Built-in auto-waiting eliminates flaky timing issues in headless GitHub Actions runners.
- **Rich Artifacts:** Automatically generates HTML reports, screenshots, and traces that can be uploaded directly as CD artifacts (LO6/LO8).
- **Developer Experience:** Native Node.js/TypeScript integration matches our Express backend stack.

---

## LO8 — E2E Testing Integration in GitHub Actions (10 pts)

Playwright E2E tests are integrated into the GitHub Actions workflow and run automatically on Pull Requests and merges to `main`.

### Covered User Flows
- Authentication & RBAC enforcement (`Admin`, `Doctor`, `Receptionist`).
- Patient registration, search, editing, and logical deactivation.
- Appointment scheduling and **double-booking prevention** for the same doctor/date/time.
- Medical visit recording and **CSV export** by an authorized Doctor.

> **CI Evidence:** Workflow run links and artifact screenshots will be linked here upon completion of Issue `#10`.

---

## LO9 — Observability & Monitoring Comparison & Implementation (9 pts)

### Comparison: Prometheus + Grafana vs. Application Insights vs. ELK Stack

| Criterion | Prometheus + Grafana | Azure Application Insights | ELK Stack (Elasticsearch, Logstash, Kibana) |
| :--- | :--- | :--- | :--- |
| **Primary Focus** | Time-series metrics & alerting/dashboards. | Cloud-native APM, traces, and telemetry. | Centralized log aggregation & full-text search. |
| **Deployment** | Lightweight, self-hosted via Docker Compose. | Managed SaaS (Azure-coupled). | Heavyweight (JVM/Elasticsearch resource footprint). |
| **Cost & Portability** | 100% open-source, vendor-neutral, runs anywhere. | Usage-based cloud pricing; vendor lock-in. | Open-source/elastic license; high RAM/CPU cost locally. |

### Chosen Solution: Prometheus + Grafana

**Prometheus + Grafana** is selected because it is lightweight, vendor-neutral, runs cleanly in Docker Compose alongside the prototype app, and provides real-time visibility into application health and performance (< 2s SLA).

### Implemented Metrics (`/metrics`)
- `http_requests_total`: Total HTTP requests partitioned by method, route, and status code.
- `http_request_duration_seconds`: Histogram of request latency to verify the **< 2s** non-functional requirement.
- Default Node.js process metrics (CPU, memory, event loop lag) via `prom-client`.
