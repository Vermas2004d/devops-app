# DevFlow — CI/CD Task Manager

A full-stack application with React frontend, Express backend, Docker containerization, and a complete Jenkins CI/CD pipeline.

```
devops-app/
├── Jenkinsfile                  # Declarative CI/CD pipeline
├── docker-compose.yml           # Production compose
├── docker-compose.dev.yml       # Development compose (hot reload)
├── backend/
│   ├── Dockerfile               # Multi-stage Express build
│   ├── src/
│   │   ├── app.js               # Express app (middleware, routes)
│   │   ├── server.js            # Entry point
│   │   └── routes/              # health, tasks, stats
│   └── tests/
│       └── api.test.js          # Jest + Supertest API tests
└── frontend/
    ├── Dockerfile               # Multi-stage React + Nginx build
    ├── nginx.conf               # SPA routing + API reverse proxy
    └── src/
        ├── pages/               # Dashboard, Tasks, Pipeline
        └── components/          # Navbar, shared UI
```

---

## 🚀 Quick Start (Local Dev)

```bash
# Clone your repo
git clone https://github.com/YOUR_USERNAME/devops-app.git
cd devops-app

# Start with hot reload
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build

# App runs at:
#   Frontend: http://localhost:3000
#   Backend:  http://localhost:5000/api/health
```

### Without Docker (bare metal dev)
```bash
# Terminal 1 — Backend
cd backend && npm install && npm run dev

# Terminal 2 — Frontend
cd frontend && npm install && npm start
```

---

## 🏗️ Production Build

```bash
# Build and run production containers
DOCKER_USERNAME=yourdockerhub IMAGE_TAG=latest docker-compose up --build -d

# App at http://localhost (port 80, nginx serves React + proxies API)
```

---

## 🔧 Jenkins Setup

### 1. Install Jenkins Plugins
- **Pipeline** (built-in)
- **Docker Pipeline**
- **GitHub Integration** (or GitLab)
- **AnsiColor** (for colored console output)
- **Credentials Binding**

### 2. Add Docker Hub Credentials
```
Jenkins → Manage Jenkins → Manage Credentials
→ Add Credential:
    Kind: Username with password
    ID:   docker-hub-credentials
    Username: your Docker Hub username
    Password: your Docker Hub access token
```

### 3. Create Pipeline Job
```
Jenkins → New Item → Pipeline
→ Pipeline Definition: Pipeline script from SCM
→ SCM: Git
→ Repository URL: https://github.com/YOUR_USERNAME/devops-app
→ Branch: */main
→ Script Path: Jenkinsfile
```

### 4. Configure GitHub Webhook
```
GitHub Repo → Settings → Webhooks → Add webhook
Payload URL: http://YOUR_JENKINS_URL/github-webhook/
Content type: application/json
Events: ✓ Push, ✓ Pull requests
```

Now every `git push` to `main` or `develop` automatically:
1. Checks out the code
2. Installs dependencies (parallel)
3. Runs linting (parallel)
4. Runs tests with coverage (parallel)
5. Builds Docker images (multi-stage)
6. Scans images for vulnerabilities
7. Pushes to Docker Hub
8. Deploys with `docker-compose`
9. Verifies health checks

---

## 📡 API Reference

| Method | Endpoint          | Description             |
|--------|-------------------|-------------------------|
| GET    | /api/health       | Service health check    |
| GET    | /api/tasks        | List all tasks          |
| GET    | /api/tasks/:id    | Get single task         |
| POST   | /api/tasks        | Create task             |
| PUT    | /api/tasks/:id    | Update task             |
| DELETE | /api/tasks/:id    | Delete task             |
| GET    | /api/stats        | Pipeline statistics     |

---

## 🧪 Running Tests

```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm test

# With coverage
cd backend && npm run test:ci
```

---

## 🐳 Docker Images

Images are tagged as `BUILD_NUMBER-GIT_COMMIT`:
- `yourdockerhub/devflow-backend:42-a3f9b2c`
- `yourdockerhub/devflow-frontend:42-a3f9b2c`

Also tagged `latest` and `stable` (main branch only).

---

## 🔑 Environment Variables

### Backend
| Variable       | Default       | Description           |
|---------------|---------------|-----------------------|
| PORT          | 5000          | Server port           |
| NODE_ENV      | development   | Environment mode      |
| FRONTEND_URL  | *             | CORS allowed origin   |

### Jenkins Pipeline
| Variable             | Required | Description              |
|---------------------|----------|--------------------------|
| docker-hub-credentials | Yes   | Jenkins credential ID    |
| DEPLOY_ENV          | staging  | staging or production    |
