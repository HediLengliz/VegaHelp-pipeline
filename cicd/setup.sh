#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────
# VegaHelp CI/CD Bootstrap Script for Minikube
# ──────────────────────────────────────────────────────────────
# Prerequisites:
#   - minikube installed and running
#   - kubectl configured
#   - Docker Hub credentials ready
#
# Usage:
#   chmod +x cicd/setup.sh
#   ./cicd/setup.sh
# ──────────────────────────────────────────────────────────────
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "=== VegaHelp CI/CD Setup ==="
echo "Project root: $PROJECT_ROOT"

# ─── 1. Check prerequisites ─────────────────────────────────
echo ""
echo "--- Checking prerequisites ---"
for cmd in minikube kubectl docker; do
    if ! command -v "$cmd" &>/dev/null; then
        echo "ERROR: $cmd is not installed. Please install it first."
        exit 1
    fi
done

# Check minikube is running
if ! minikube status | grep -q "Running"; then
    echo "Starting Minikube with recommended resources..."
    minikube start \
        --cpus=4 \
        --memory=8192 \
        --disk-size=40g \
        --driver=docker \
        --addons=metrics-server,ingress
else
    echo "Minikube is already running."
fi

# Enable metrics-server addon for resource monitoring
minikube addons enable metrics-server 2>/dev/null || true

# ─── 2. Create namespaces ───────────────────────────────────
echo ""
echo "--- Creating namespaces ---"
kubectl apply -f "$SCRIPT_DIR/k8s/namespace.yaml"
kubectl apply -f "$PROJECT_ROOT/k8s/namespace.yaml"

# ─── 3. Create Grafana admin secret ─────────────────────────
echo ""
read -sp "Enter Grafana admin password (default: admin): " GRAFANA_PASS
GRAFANA_PASS="${GRAFANA_PASS:-admin}"
echo ""

kubectl create secret generic grafana-secret \
    --from-literal=admin-password="$GRAFANA_PASS" \
    -n cicd --dry-run=client -o yaml | kubectl apply -f -

# ─── 4. Deploy CI/CD stack ──────────────────────────────────
echo ""
echo "--- Deploying Jenkins ---"
kubectl apply -f "$SCRIPT_DIR/k8s/jenkins/"

echo "--- Deploying SonarQube ---"
kubectl apply -f "$SCRIPT_DIR/k8s/sonarqube/"

echo "--- Deploying Monitoring (Prometheus + Grafana + Alertmanager) ---"
kubectl apply -f "$SCRIPT_DIR/k8s/monitoring/"

# ─── 5. Wait for deployments ────────────────────────────────
echo ""
echo "--- Waiting for pods to be ready (this may take a few minutes) ---"
kubectl wait --for=condition=ready pod -l app=jenkins    -n cicd --timeout=300s || echo "Jenkins still starting..."
kubectl wait --for=condition=ready pod -l app=sonarqube  -n cicd --timeout=300s || echo "SonarQube still starting..."
kubectl wait --for=condition=ready pod -l app=prometheus -n cicd --timeout=120s || echo "Prometheus still starting..."
kubectl wait --for=condition=ready pod -l app=grafana    -n cicd --timeout=120s || echo "Grafana still starting..."

# ─── 6. Print access URLs ───────────────────────────────────
echo ""
echo "=== CI/CD Stack Deployed ==="
echo ""

MINIKUBE_IP=$(minikube ip)

echo "Access URLs:"
echo "  Jenkins:     http://${MINIKUBE_IP}:30080/jenkins"
echo "  SonarQube:   http://${MINIKUBE_IP}:30090"
echo "  Prometheus:  http://${MINIKUBE_IP}:30091"
echo "  Grafana:     http://${MINIKUBE_IP}:30030  (admin / ${GRAFANA_PASS})"
echo ""

# ─── 7. Jenkins initial admin password ──────────────────────
echo "--- Jenkins Setup ---"
echo "Get Jenkins initial admin password with:"
echo "  kubectl exec -n cicd \$(kubectl get pod -n cicd -l app=jenkins -o name) -- cat /var/jenkins_home/secrets/initialAdminPassword"
echo ""

# ─── 8. Post-setup instructions ─────────────────────────────
echo "=== Next Steps ==="
echo ""
echo "1. JENKINS SETUP:"
echo "   a. Open Jenkins at http://${MINIKUBE_IP}:30080/jenkins"
echo "   b. Install suggested plugins + these additional plugins:"
echo "      - Pipeline, Git, GitHub Integration, Docker Pipeline"
echo "      - SonarQube Scanner, JaCoCo, Kubernetes"
echo "      - Prometheus Metrics (for Prometheus scraping)"
echo "   c. Configure credentials:"
echo "      - ID: 'dockerhub-credentials' (Username/Password: your Docker Hub creds)"
echo "      - ID: 'dockerhub-repo' (Secret text: your Docker Hub username)"
echo "      - ID: 'github-webhook-secret' (Secret text: your webhook secret)"
echo "   d. Configure SonarQube server:"
echo "      - Name: vegahelp-sonarqube"
echo "      - URL: http://sonarqube.cicd.svc.cluster.local:9000"
echo "   e. Create a Pipeline job pointing to Jenkinsfile in your repo"
echo ""
echo "2. GITHUB WEBHOOK (for auto-trigger on push):"
echo "   a. Since Jenkins is in Minikube (local), use ngrok or smee.io:"
echo "      ngrok http ${MINIKUBE_IP}:30080"
echo "   b. In GitHub repo Settings > Webhooks, add:"
echo "      URL: https://<ngrok-url>/jenkins/github-webhook/"
echo "      Content-Type: application/json"
echo "      Events: Push events, Pull request events"
echo ""
echo "3. SONARQUBE SETUP:"
echo "   a. Open SonarQube at http://${MINIKUBE_IP}:30090"
echo "   b. Default login: admin / admin (change immediately)"
echo "   c. Create project 'vegahelp' and generate a token"
echo "   d. Add the token to Jenkins credentials"
echo ""
echo "4. DOCKER HUB:"
echo "   a. Create a Docker Hub account if you don't have one"
echo "   b. Add credentials to Jenkins (step 1c above)"
echo ""
echo "5. PROMETHEUS METRICS:"
echo "   a. Ensure all Spring Boot services have 'prometheus' in actuator endpoints:"
echo "      management.endpoints.web.exposure.include: health,info,metrics,prometheus"
echo "   b. Add micrometer-registry-prometheus dependency to services that don't have it"
echo ""
echo "Setup complete!"
