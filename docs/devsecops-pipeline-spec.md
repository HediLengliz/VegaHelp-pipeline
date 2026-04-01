# DevSecOps Pipeline Integration Spec

**Semgrep SAST · Trivy SCA/Image/IaC · GitHub Actions CI**

## 1. Pipeline Architecture

All security and quality gates execute as parallel GitHub Actions jobs on every PR to main and dev. Semgrep SAST, Trivy FS/repo scanning, lint/format, and unit/integration tests run concurrently after checkout. Trivy container image scan depends on a successful build and test pass. Every job is a required status check on protected branches; a single failure blocks the merge.

## 2. Branch Naming & Lifecycle

| Branch | Purpose | Lifecycle Rule |
|--------|---------|----------------|
| `main` | Production environment. Strictly protected—no direct commits after initialization. | Code enters only via approved PR from staging or hotfix/*. |
| `backup` | Disaster recovery branch; exact source of last stable state. | No human commits. Auto-synced by GitHub Actions after successful main deployment. |
| `staging` | Pre-production mirror for final business validation and UAT. | Code merged here from dev before promotion to main. |
| `dev` | Core integration branch for full-stack integration testing and QA. | Complete, functional features merged here from feature/* branches. |
| `feature/*` | Active development branches (e.g., feature/add-login, feature/third-party-auth). | Auto-deleted after successful merge to dev. |
| `hotfix/*` | Emergency production bug fixes (e.g., hotfix/auth-crash). Branched from main. | Must merge into both main and dev/staging to prevent regression. |

## 3. Gate Failure Policy

| Gate | Blocking Threshold | Advisory / Non-Blocking |
|------|--------------------|------------------------|
| Semgrep SAST | ERROR severity findings | WARNING/INFO reported; recurring FPs suppressed via `.semgrepignore` after AppSec approval |
| Trivy FS/Repo | CRITICAL or HIGH CVE/misconfig | MEDIUM surfaced in SARIF; LOW/UNKNOWN advisory only |
| Trivy Image | Same as FS/Repo; ignore-unfixed: true | Unfixed CVEs monitored; exception requires `.trivyignore` + security sign-off |
| Tests/Coverage | Any failure or coverage < 80% | Flaky tests quarantined; coverage dips require tech-debt tickets |
| Lint/Format | Any violation | Rule changes via PR; temporary suppression requires justification |

## 4. Semgrep Configuration

Run via the official `semgrep/semgrep` container (not the deprecated semgrep-action wrapper). Use `semgrep ci --sarif` to feed findings into GitHub Code Scanning (inline on PR diffs + Security tab).

**Rulesets:** `p/default`, `p/owasp-top-ten`, `p/cwe-top-25`, `p/secrets`, `p/sql-injection`, plus repo-local `semgrep-rules/` for project-specific patterns.

ERROR blocks; WARNING/INFO advisory.

**False-positive management:** Custom rules tagged `appsec/owasp-*`. Use `.semgrepignore` for generated artifacts and vendored deps. Never ignore entire `src/` or `Backend/` trees. Every entry requires a tracking ticket and security approval.

## 5. Trivy Configuration

**Scan modes:** FS/repo scan (`scan-type: fs`) on every PR. Container image scan (`image-ref`) post-build. IaC config scan for Terraform, K8s manifests, Dockerfiles, and Helm charts.

**Severity policy:** CRITICAL/HIGH = exit-code 1 (blocks merge). MEDIUM = non-blocking, surfaced in SARIF. LOW/UNKNOWN = advisory.

**DB & ignore policy:** Trivy DB rebuilds ~every 6 hours. `.trivyignore` for formally accepted risks only—each entry requires justification, risk-record link, expiry date, and security owner. Only security engineering merges `.trivyignore` changes to main.

## 6. GitHub Actions Workflow

Single `backend-devsecops.yml` triggered on `pull_request` to main/dev and via `workflow_dispatch`. `semgrep-sast`, `trivy-fs`, `lint-and-format`, and `tests-and-coverage` run in parallel. `trivy-image` depends on tests (images scanned only after code compiles and passes). All SARIF outputs upload via `codeql-action/upload-sarif`.

**Secrets:** `GITHUB_TOKEN` (automatic), `SEMGREP_APP_TOKEN` (optional), private registry creds via `${{ secrets.* }}`.

**Caching:** Trivy's built-in DB cache; deps cached via `actions/cache` keyed on lockfiles.

## 7. PR Quality Gate Checklist

- Semgrep: zero unresolved ERROR-severity findings in backend code
- Trivy: zero CRITICAL/HIGH CVEs or misconfigs across FS, repo, and image scans
- Test coverage ≥ 80%; all unit/integration tests passing
- Lint and format checks green
- No hardcoded secrets (Semgrep `p/secrets` + Trivy secrets scanner)
- IaC scans passing where applicable; all required GitHub status checks green

## 8. Deployment Promotion

**Dev → Staging:** All CI jobs green on integration branch. Unit/integration tests consistently passing. At least one peer reviewer with domain knowledge approves and confirms checklist.

**Staging → Production:** E2E suite (Playwright/Cypress) passes against staging. No open CRITICAL/HIGH Trivy findings in release artifacts. Security reviewer signs off referencing SARIF runs. PR includes rollback plan (previous image tag, DB migration rollback).

## 9. Vulnerability Response Runbook

| Severity | Examples | SLA |
|----------|----------|-----|
| CRITICAL | RCE, auth bypass, critical misconfigured security group | 24 hours |
| HIGH | Privilege escalation, high-impact injection, major misconfig | 72 hours |
| MEDIUM | Input validation gaps, moderate misconfigurations | 14 days |
| LOW/INFO | Minor issues or improvements | Best-effort / sprint |

**Trivy CVE post-deployment:** Confirm severity against current DB. CRITICAL/HIGH: open incident, assign on-call, remediation ticket, rebuild with patched image/library. If no upstream fix, evaluate compensating controls and add documented `.trivyignore` with expiry. MEDIUM/LOW: backlog within SLA.

**Semgrep post-merge:** Validate rule against OWASP. If valid ERROR-equivalent, hotfix PR with all gates. Backport into custom rule. If FP, document and add targeted `nosemgrep` or minimal `.semgrepignore` with security approval.

**Ignore file change control:** `.trivyignore`/`.semgrepignore` changes require dedicated PR tagged `security-review`, FP/accepted-risk evidence, dual approval (senior engineer + security owner). CI scans these PRs to prevent masking.
