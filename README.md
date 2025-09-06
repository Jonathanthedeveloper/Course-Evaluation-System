# Course Evaluation System

A course evaluation system built with a React + Vite frontend and a Convex backend.
Run the full stack locally using Docker for a production-like environment.

## Table of Contents

- [Getting Started](#getting-started)
  - [Clone repository](#clone-repository)
  - [Copy environment file](#copy-environment-file)
  - [Prerequisites](#prerequisites)
  - [Start the stack](#start-the-stack)
  - [Generate admin key](#generate-admin-key)
- [Usage](#usage)
- [Logs](#logs)
- [Environment variables](#environment-variables)
- [Stopping the stack](#stopping-the-stack)
- [Troubleshooting](#troubleshooting)


## Getting Started

### Clone repository

If you have not cloned the repository yet, run:

```bash
git clone <REPOSITORY_URL>
cd course-evaluation-system
```

Replace `<REPOSITORY_URL>` with the repository URL.

### Copy environment file

This project includes an example environment file named `.env.local.example` in the repository root. Copy it to `.env.local` before starting the stack and edit values as needed.

PowerShell:

```powershell
Copy-Item '.env.local.example' .env.local
```

Bash/macOS:

```bash
cp '.env.local.example' .env.local
```

Edit `.env.local` to supply any secrets or overrides (database URLs, SITE_URL, etc.). Do not commit production secrets.

### Prerequisites

- Docker and Docker Compose

On Windows, Docker Desktop is recommended.

### Start the stack

From the repository root:

```powershell
docker compose up --build -d
```

This starts the following services (default ports):

| Service     | Description                  | URL                                            |
| ----------- | ---------------------------- | ---------------------------------------------- |
| app         | Frontend (React + Vite)      | http://localhost:8000                          |
| backend     | Convex backend API           | http://localhost:3210                          |
| dashboard   | Convex dashboard             | http://localhost:6791                          |

### Generate admin key

After the stack is running, generate the self-hosted admin key for the Convex backend:

```powershell
docker compose exec backend ./generate_admin_key.sh
```

The command prints the admin key. Use it to log in to the Convex dashboard at http://localhost:6791.

## Usage

- Frontend: http://localhost:8000
- Convex dashboard: http://localhost:6791 (use the admin key generated above)

## Logs

View logs for all services:

```powershell
docker compose logs -f
```

View logs for a single service, for example backend:

```powershell
docker compose logs -f backend
```

## Environment variables

The compose file accepts overrides from a `.env` file in the repository root or from your shell environment.

Common variables:

- `PORT` (Convex backend port, default: 3210)
- `DASHBOARD_PORT` (Convex dashboard port, default: 6791)
- `SITE_PROXY_PORT` (site proxy port, default: 3211)
- `SITE_URL` (frontend URL, default: http://localhost:8000)

Do not commit secrets (JWT keys, database credentials, S3 credentials, etc.). Use environment management or Docker secrets for production.

Example `.env`:

```text
PORT=3210
DASHBOARD_PORT=6791
SITE_PROXY_PORT=3211
SITE_URL=http://localhost:8000
```

## Stopping the stack

Stop and remove containers:

```powershell
docker compose down
```

Stop and remove containers and volumes (deletes Convex data):

```powershell
docker compose down -v
```

## Troubleshooting

- Backend remains unhealthy: check `docker compose logs backend` and ensure required database or storage environment variables are set (`POSTGRES_URL`, `MYSQL_URL`, S3 settings, etc.).
- Port conflicts: override defaults in a `.env` file before starting the stack.
- Frontend development only: run `npm run dev` or `bunx vite`, and set `VITE_CONVEX_URL` so the frontend can reach the backend.

If you want, I can add a `.env.example` (without secrets) or a small PowerShell script to start the stack and stream logs.


