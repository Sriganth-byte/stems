# Smart Task & Employee Management System

![Project banner](docs/assets/readme-banner.svg)

A full-stack Flask and React platform for managing employees, departments, projects, tasks, reports, automation, and role-scoped workspaces. The system is built as a production-style portfolio project with JWT authentication, role-based access control, audit logging, exports, Docker support, and an optional Ollama-powered AI assistant.

## Highlights

- Role-based workspaces for Admin, Department Head, Project Manager, Employee, Client, and Viewer users.
- Employee, department, project, and task lifecycle management with progress tracking and review workflows.
- Secure API boundaries with route guards, backend decorators, and service-level data scoping.
- Admin operations for users, departments, projects, tasks, audit logs, reports, settings, and automation jobs.
- CSV/XLSX report exports and filter-aware administrative exports.
- File attachment metadata for projects and tasks.
- Optional local AI assistant using Ollama and LangChain with role-aware context filtering.
- Docker Compose setup for backend, frontend, MySQL, and Redis.

## Screenshots And Diagrams

The repository includes lightweight SVG diagrams that render directly in GitHub and most Markdown viewers.

![System architecture](docs/assets/system-architecture.svg)

![Task workflow](docs/assets/task-workflow.svg)

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, Recharts, Tailwind CSS |
| Backend | Python, Flask, Flask-SQLAlchemy, Flask-Migrate, Marshmallow |
| Auth | JWT authentication, bcrypt password hashing, role-based access control |
| Database | MySQL with SQLAlchemy ORM and Alembic migrations |
| AI | Ollama, LangChain, role-aware context builders |
| Exports | CSV and XLSX report generation |
| DevOps | Docker, Docker Compose, Gunicorn, Redis |
| Tests | Pytest for backend API and service coverage |

## Core Modules

| Module | Capabilities |
| --- | --- |
| Authentication | Login, current user lookup, password changes, JWT protection |
| Admin | Users, departments, projects, tasks, reports, audit logs, settings |
| Department Head | Department dashboard, employees, projects, tasks, performance reports |
| Project Manager | Managed projects, task assignment, review queue, workload insights |
| Employee | Assigned tasks, progress updates, submissions, performance view |
| Client | Client-safe project visibility, feedback, approvals |
| Viewer | Read-only dashboards and reports |
| AI Assistant | Context-aware chat, summaries, risks, workload suggestions, report explanations |

## Role Matrix

| Role | Scope | Typical Actions |
| --- | --- | --- |
| `ADMIN` | Full system | Manage users, departments, projects, tasks, reports, settings, audit logs |
| `DEPARTMENT_HEAD` | Own department | Monitor department work, employees, delayed tasks, performance |
| `PROJECT_MANAGER` | Assigned projects | Create tasks, assign work, review submissions, inspect workload |
| `EMPLOYEE` | Assigned tasks | Update progress, submit work, report blockers, add notes |
| `CLIENT` | Own projects | Track delivery, provide feedback, view client-safe summaries |
| `VIEWER` | Read-only | Monitor dashboards and reports without write access |

## Project Structure

```text
smart-task-employee-management-system/
|-- backend/
|   |-- app/
|   |   |-- ai/              # Ollama/LangChain services and role-aware context
|   |   |-- models/          # SQLAlchemy ORM models
|   |   |-- routes/          # Flask API blueprints
|   |   |-- schemas/         # Marshmallow schemas
|   |   |-- services/        # Business logic layer
|   |   |-- utils/           # Decorators, permissions, responses, validators
|   |   `-- seed.py          # Seed data helper
|   |-- migrations/          # Alembic migrations
|   |-- tests/               # Pytest suite
|   |-- .env.example
|   |-- requirements.txt
|   `-- run.py
|-- frontend/
|   |-- src/
|   |   |-- api/             # Axios API clients
|   |   |-- auth/            # Auth context and route guards
|   |   |-- components/      # Shared UI and AI components
|   |   |-- pages/           # Role-specific pages
|   |   `-- utils/           # Constants, routes, permissions, formatting
|   |-- .env.example
|   |-- package.json
|   `-- vite.config.js
|-- docs/
|   `-- assets/              # README diagrams and visual assets
|-- docker-compose.yml
`-- README.md
```

## Prerequisites

- Python 3.8 or newer
- Node.js 16 or newer
- MySQL 8 or Docker
- Redis, required only when using the Docker stack or Redis-backed features
- Ollama, optional for local AI features

## Quick Start With Docker

Run the complete stack:

```bash
docker compose up --build
```

Services:

| Service | URL |
| --- | --- |
| Backend API | `http://localhost:5000` |
| Frontend | `http://localhost:4173` |
| MySQL | `localhost:3306` |
| Redis | `localhost:6379` |

The Docker stack uses database `stems` and configures the frontend to call `http://localhost:5000/api`.

## Local Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env
python run.py
```

For PowerShell users, `copy .env.example .env` works on Windows. On macOS/Linux, use `cp .env.example .env`.

### Backend Environment

| Variable | Purpose | Example |
| --- | --- | --- |
| `FLASK_ENV` | Flask runtime mode | `development` |
| `SECRET_KEY` | Flask secret key | `change-this-secret` |
| `JWT_SECRET_KEY` | JWT signing key | `change-this-jwt-secret` |
| `DATABASE_URL` | SQLAlchemy database URL | `mysql+pymysql://root:123456@localhost:3306/stems` |
| `CORS_ORIGINS` | Allowed frontend origins | `http://localhost:5173` |
| `AI_PROVIDER` | AI provider selection | `ollama` |
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Local model name | `llama3.1` |

### Database Setup

```bash
cd backend
flask db upgrade
```

If you are initializing a brand-new migration history, run:

```bash
flask db init
flask db migrate -m "Initial migration"
flask db upgrade
```

### Seed Data

```bash
cd backend
flask shell
```

```python
from app.seed import seed_data
seed_data()
exit()
```

## Local Frontend Setup

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

The Vite development server runs at `http://localhost:5173`.

### Frontend Environment

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000/api` |

## Seeded Test Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin@123` |
| Department Head | `depthead@example.com` | `Dept@123` |
| Project Manager | `manager@example.com` | `Manager@123` |
| Employee | `employee@example.com` | `Employee@123` |
| Employee 2 | `employee2@example.com` | `Employee@123` |
| Client | `client@example.com` | `Client@123` |
| Viewer | `viewer@example.com` | `Viewer@123` |

## API Overview

All protected routes require a valid JWT token.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password` |
| Admin Users | `GET/POST /api/admin/users`, `GET/PUT/DELETE /api/admin/users/<id>` |
| Admin Departments | `GET/POST /api/admin/departments`, `PUT/DELETE /api/admin/departments/<id>` |
| Projects | `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/<id>` |
| Tasks | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/<id>` |
| Task Workflow | `PATCH /api/tasks/<id>/status`, `PATCH /api/tasks/<id>/progress`, `POST /api/tasks/<id>/submit`, `POST /api/tasks/<id>/approve`, `POST /api/tasks/<id>/reject` |
| Reports | `GET /api/reports/export?type=productivity&format=csv`, `GET /api/reports/export?type=productivity&format=xlsx` |
| Settings | `GET/PUT /api/settings` |
| Automation | `GET/POST /api/automation/jobs` |
| Health | `GET /api/health` |
| AI | `GET /api/ai/health`, `POST /api/ai/chat`, summaries, risk checks, workload suggestions, report explanations |

## Workflow Rules

### Task Statuses

Tasks can move through:

```text
PENDING -> ASSIGNED -> IN_PROGRESS -> SUBMITTED -> COMPLETED
```

Additional states include `REWORK_REQUIRED`, `DELAYED`, and `CANCELLED`. Employees submit completed work for manager review, while managers can approve, reject, request rework, reassign, or update tasks within their allowed project scope.

### Project Statuses

Projects use `PLANNING`, `ACTIVE`, `ON_HOLD`, `COMPLETED`, and `CANCELLED`. Project health is computed from status, priority, deadline, task progress, overdue state, delayed tasks, blocked work, and rework tasks.

## Exports

| Export | Endpoint |
| --- | --- |
| Admin users | `/api/admin/users/export` |
| Admin departments | `/api/admin/departments/export` |
| Admin projects | `/api/admin/projects/export` |
| Admin tasks | `/api/admin/tasks/export` |
| General reports | `/api/reports/export` |

CSV exports respect filters where supported and never include `password_hash`. XLSX export is available through the report export API. PDF export currently returns a clear `501` response until a renderer is selected.

## AI Assistant

The AI layer is optional and designed for local-first usage with Ollama. It uses the current authenticated user to scope project, task, department, report, and client data before prompts are built.

### Ollama Setup

```bash
ollama pull llama3.1
ollama serve
```

Configure `backend/.env`:

```env
AI_PROVIDER=ollama
AI_ENABLED=true
AI_FALLBACK_ENABLED=true
AI_MAX_CONTEXT_ITEMS=25
AI_CHAT_HISTORY_ENABLED=true
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1
OLLAMA_TIMEOUT_SECONDS=60
```

AI code lives in `backend/app/ai/` and includes route-facing orchestration, prompt templates, safe SQLAlchemy-backed data helpers, context builders, sensitive-field filtering, response parsing, and fallback handling. AI responses are preview-only and do not directly mutate database records.

## Testing

Backend tests:

```bash
cd backend
pytest
```

Run selected tests:

```bash
pytest tests/test_auth.py -v
pytest tests/test_users.py -v
pytest tests/test_tasks.py -v
pytest tests/test_ai_features.py -q
```

Frontend checks:

```bash
cd frontend
npm run build
npm run lint
```

## Security Notes

- Replace default `SECRET_KEY`, `JWT_SECRET_KEY`, database credentials, and AI provider keys before deployment.
- Keep `.env` files out of version control.
- Backend authorization is enforced server-side; frontend route guards are only a usability layer.
- Client and viewer routes intentionally expose reduced, read-only, or client-safe data.
- AI context builders filter sensitive fields before prompt construction.

## Roadmap

- Rate limiting for high-risk endpoints
- Email verification and password reset flow
- WebSocket-based notifications
- PDF report generation
- Calendar integration
- Dark mode support
- OAuth2 login
- CI/CD pipeline
- Expanded analytics dashboards

## License

This project is intended for educational, demonstration, and portfolio use.
