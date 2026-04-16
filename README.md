# VegaHelp (VegaOps)

Secure internal MSP automation portal — accessible via VPN — for user management, security enforcement, asset tracking, ticketing, and IT support operations. Built as a Spring Boot microservices platform with a React frontend and a full DevSecOps CI/CD pipeline.

---

## Architecture

```
                   ┌────────────────────┐
                   │   React Frontend   │  vegaops-frontend/
                   │   (Vite + MSAL)    │
                   └──────────┬─────────┘
                              │ HTTPS
                   ┌──────────▼─────────┐
                   │   VegaOps-Gateway  │  reactive (WebFlux)
                   └──────────┬─────────┘
                              │
      ┌───────────────────────┼───────────────────────┐
      │                       │                       │
┌─────▼──────┐  ┌─────────────▼─────────────┐  ┌──────▼──────┐
│ Discovery  │  │  ConfigServer (git-backed)│  │   Keycloak  │
│  (Eureka)  │  └─────────────┬─────────────┘  │  (OAuth2)   │
└────────────┘                │                └─────────────┘
                              │
  ┌───────────┬───────────┬───┴───────┬───────────┬───────────┐
  │           │           │           │           │           │
┌─▼───────┐ ┌─▼───────┐ ┌─▼───────┐ ┌─▼───────┐ ┌─▼───────┐ ┌─▼───────┐
│Identity │ │Ticket   │ │Asset    │ │BitLocker│ │Audit    │ │User     │
│Service  │ │Service  │ │Service  │ │Service  │ │Service  │ │Service  │
└─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘
  ┌───────────┬───────────┐
  │           │           │
┌─▼───────┐ ┌─▼─────────────┐
│AI       │ │Notification   │
│Service  │ │Service        │
└─────────┘ └───────────────┘

Infra: PostgreSQL • Redis • Elasticsearch • Kafka • Keycloak
```

### Services (11 Spring Boot 3.4 microservices)

| Service                     | Purpose                                              |
|-----------------------------|------------------------------------------------------|
| `VegaOps-Discovery`         | Eureka service registry                              |
| `VegaOps-ConfigServer`      | Centralized config (git-backed)                      |
| `VegaOps-Gateway`           | Reactive edge gateway (routing, auth, rate-limit)    |
| `VegaOps-Identity-Service`  | Azure AD / Microsoft 365 user sync                   |
| `VegaOps-User-Service`      | User CRUD, roles, Keycloak integration               |
| `VegaOps-Ticket-Service`    | SuperOps ticket sync + local ticketing              |
| `VegaOps-Asset-Service`     | Asset inventory + SuperOps sync                      |
| `VegaOps-Bitlocker-Service` | BitLocker recovery key management                    |
| `VegaOps-Audit-Service`     | Kafka-driven audit log (Elasticsearch-indexed)       |
| `VegaOps-AI-Service`        | OpenRouter-backed AI assistance                      |
| `VegaOps-Notification-Service` | Kafka-driven notifications (email, in-app, SMS)   |

### Frontend
`vegaops-frontend/` — React 18, Vite 4, MSAL (Azure AD), Tailwind + Material Tailwind, Recharts/ApexCharts.

---

## Roles

Only **three** roles exist. There is **no** `USER` role — every account is at minimum IT support staff.

| Role          | Description                                                  |
|---------------|--------------------------------------------------------------|
| `SUPERADMIN`  | Unrestricted access to all features and tenants              |
| `ADMIN`       | Full tenant-scope admin                                      |
| `IT_SUPPORT`  | Default role — IT support operations (tickets, assets, etc.) |

New users default to `IT_SUPPORT`.

---

## DevSecOps Pipeline

Two GitHub Actions workflows — no Jenkins, no Jenkinsfile.

### `backend-devsecops.yml` — PR gates
Runs on every PR to `main` / `dev`:

1. **Semgrep SAST** — `p/default` + `p/owasp-top-ten` + `p/cwe-top-25` + `p/secrets` + `p/sql-injection` + custom rules in `semgrep-rules/`
2. **Trivy FS + IaC** — CRITICAL/HIGH blocks
3. **Lint & Format** — Checkstyle (Java), ESLint (with `eslint-plugin-security` + `eslint-plugin-no-secrets`), Prettier, `npm audit --audit-level=high`
4. **Tests & Coverage** — Maven `verify` + JaCoCo (**80% line + branch minimum, halt on failure**), Vitest (**80% thresholds**), **100% test pass rate required**
5. **Trivy Image Scan** — matrix over all 11 service images, SARIF uploaded to GitHub Security

All SARIF results land in the **Security** tab. Upload permissions: `security-events: write` + `actions: read`.

### `ci-cd-pipeline.yml` — push-to-branch delivery
Runs on push to `main` / `dev`:

```
Maven build → Tests+Coverage → SonarCloud + Quality Gate
           → Trivy FS/IaC → Semgrep SAST
           → Docker build & push (Docker Hub) + Trivy image scan
           → Pipeline summary
```

Local K8s deploy is explicit (not in CI) — run `k3s/bootstrap/deploy-local.sh` after a successful run to pull images from Docker Hub into the local k3d cluster. GitHub-hosted runners can't reach a local cluster, so deployment is user-initiated.

### Thresholds (strict)
| Check                      | Threshold         | On failure   |
|----------------------------|-------------------|--------------|
| JaCoCo line coverage       | ≥ 80%             | fail build   |
| JaCoCo branch coverage     | ≥ 80%             | fail build   |
| Vitest (lines/func/br/st)  | ≥ 80%             | fail build   |
| Test pass rate             | 100%              | fail build   |
| Trivy CRITICAL/HIGH        | 0                 | fail build   |
| Semgrep ERROR              | 0                 | fail build   |
| SonarQube Quality Gate     | OK                | fail build   |
| `npm audit` (prod deps)    | 0 high+ vulns     | fail build   |

### Supply-chain hygiene
`.github/dependabot.yml` opens weekly PRs for:
- GitHub Actions
- Docker base images
- npm (`vegaops-frontend`)
- Maven (parent pom + all 11 services)

---

## Local Kubernetes (k3d)

Cluster infra under `k3s/`. Runs k3s inside Docker — no VMs. See `k3s/README.md`.

```bash
cd k3s/bootstrap
./k3d-up.sh          # 1 server + 2 agents (role=apps, role=monitoring) — ~30s
./install-addons.sh  # cert-manager, ingress-nginx, Prometheus/Grafana/Alertmanager
./deploy-local.sh    # pulls Docker Hub images, deploys VegaOps services
```

URLs: Grafana `http://grafana.127-0-0-1.nip.io`, Prometheus `http://prometheus.127-0-0-1.nip.io`.

**SonarQube** = SonarCloud (hosted). **Monitoring** options: docker-compose (default dev) or k3d cluster.

---

## Local Development (docker-compose)

Day-to-day dev without the k3d cluster:

```bash
docker compose up -d          # infra + monitoring (Postgres, Redis, ES, Kafka, Keycloak, Prometheus, Grafana)
./mvnw spring-boot:run -pl VegaOps-Discovery
cd vegaops-frontend && npm install --legacy-peer-deps && npm run dev
```

| Service    | URL                          |
|------------|------------------------------|
| Frontend   | http://localhost:3000        |
| Gateway    | http://localhost:8080        |
| Grafana    | http://127.0.0.1:3001 (admin/admin) |
| Prometheus | http://127.0.0.1:9090        |
| Keycloak   | http://localhost:8180        |
| Kibana     | http://localhost:5601        |

---

## Tech Stack

- **Backend**: Java 17, Spring Boot 3.4, Spring Cloud 2024.0, Spring Cloud Gateway (reactive), Spring Data JPA, Spring Kafka, Spring Data Elasticsearch, Flyway
- **Frontend**: React 18, Vite 4, Tailwind + Material Tailwind, MSAL (Azure AD), Axios, Recharts
- **Infra**: PostgreSQL 16, Redis 7, Elasticsearch 8, Kafka 3.x, Keycloak 24
- **Identity**: Azure AD / Microsoft 365 + Keycloak OAuth2
- **Integrations**: SuperOps MSP GraphQL, Microsoft Graph (BitLocker), OpenRouter (AI)
- **CI/CD**: GitHub Actions, Docker Hub, k3d (local), SonarCloud, Semgrep, Trivy
- **Monitoring**: Prometheus, Grafana, Alertmanager, Spring Boot Actuator

---

## Contributing

1. Branch from `dev`: `git checkout -b feature/<ticket-id>-<short-desc>`
2. Commit (Conventional Commits): `feat: …`, `fix: …`, `chore: …`
3. Open PR to `dev`. CI must pass all 5 jobs before merge.
4. Dependabot PRs auto-assigned reviewers per `.github/CODEOWNERS`.

---

## License

Proprietary — internal MSP tooling.
