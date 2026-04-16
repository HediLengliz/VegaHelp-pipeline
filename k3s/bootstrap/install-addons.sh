#!/usr/bin/env bash
# Install cert-manager, ingress-nginx, and monitoring stack on the k3d cluster.
# SonarQube runs as SonarCloud (hosted) — no in-cluster Sonar needed.
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
CONTEXT="${CONTEXT:-k3d-vegahelp}"
kubectl config use-context "$CONTEXT"

echo "==> Creating namespaces"
kubectl apply -f "$HERE/cluster/namespaces.yaml"

echo "==> Installing ingress-nginx"
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.11.3/deploy/static/provider/cloud/deploy.yaml
kubectl -n ingress-nginx wait --for=condition=available deployment/ingress-nginx-controller --timeout=300s

echo "==> Installing cert-manager"
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.16.2/cert-manager.yaml
kubectl -n cert-manager wait --for=condition=available deployment --all --timeout=300s

echo "==> Applying self-signed ClusterIssuer"
kubectl apply -f "$HERE/cluster/cluster-issuer.yaml"

echo "==> Deploying monitoring stack (Prometheus + Grafana + Alertmanager)"
kubectl apply -f "$HERE/monitoring/"

echo "==> Waiting for rollouts"
kubectl -n vegahelp-monitoring rollout status deploy/prometheus   --timeout=300s
kubectl -n vegahelp-monitoring rollout status deploy/grafana      --timeout=300s
kubectl -n vegahelp-monitoring rollout status deploy/alertmanager --timeout=300s

# Render ingress with 127.0.0.1 (k3d exposes :80/:443 on loopback)
HOST_IP="127.0.0.1"
DASHED="${HOST_IP//./-}"
echo "==> Applying monitoring ingresses (host: *.${DASHED}.nip.io)"
sed "s/NIP_IP/${DASHED}/g" "$HERE/monitoring/30-ingress.yaml" | kubectl apply -f -

echo ""
echo "===================================================================="
echo "Cluster addons deployed."
echo "  Grafana:      http://grafana.${DASHED}.nip.io      (admin / change-me)"
echo "  Prometheus:   http://prometheus.${DASHED}.nip.io"
echo "  Alertmanager: http://alerts.${DASHED}.nip.io"
echo ""
echo "SonarQube:  hosted — https://sonarcloud.io/project/overview?id=hedilengliz_vegaHelp"
echo "===================================================================="
