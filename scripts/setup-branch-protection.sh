#!/usr/bin/env bash
# Setup branch protection rules for vegadev01/vegaHelp
# Run after authenticating: gh auth login
set -euo pipefail

REPO="vndevops1/VegaHelp"

echo "=== Setting branch protection: main ==="
gh api repos/$REPO/branches/main/protection \
  --method PUT \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Semgrep SAST",
      "Trivy FS & IaC Scan",
      "Lint & Format",
      "Tests & Coverage",
      "Trivy Image Scan"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF

echo "=== Setting branch protection: staging ==="
gh api repos/$REPO/branches/staging/protection \
  --method PUT \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Semgrep SAST",
      "Trivy FS & IaC Scan",
      "Lint & Format",
      "Tests & Coverage",
      "Trivy Image Scan"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1
  },
  "restrictions": null
}
EOF

echo "=== Setting branch protection: dev ==="
gh api repos/$REPO/branches/dev/protection \
  --method PUT \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Semgrep SAST",
      "Trivy FS & IaC Scan",
      "Lint & Format",
      "Tests & Coverage"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1
  },
  "restrictions": null
}
EOF

echo "=== Branch protection configured successfully ==="
