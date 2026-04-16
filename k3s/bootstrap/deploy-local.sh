#!/usr/bin/env bash
# Pull latest images from Docker Hub and deploy VegaOps services to the local k3d cluster.
# Run locally after CI pushes new images. Assumes k3d cluster is up.
set -euo pipefail

: "${DOCKERHUB_USERNAME:=hedilengliz}"
: "${TAG:=latest}"
CONTEXT="${CONTEXT:-k3d-vegahelp}"
NAMESPACE="${NAMESPACE:-vegahelp}"

kubectl config use-context "$CONTEXT"
kubectl apply -f k8s/namespace.yaml 2>/dev/null || kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

if [ -d k8s/infrastructure ]; then
  kubectl apply -f k8s/infrastructure/ -n "$NAMESPACE"
fi
if [ -d k8s/services ]; then
  kubectl apply -f k8s/services/ -n "$NAMESPACE"
fi
kubectl apply -f k8s/configmap.yaml -n "$NAMESPACE" 2>/dev/null || true

declare -A SERVICE_MAP=(
  [discovery]=vegahelp-discovery
  [config]=vegahelp-config
  [gateway]=vegahelp-gateway
  [identity-service]=vegahelp-identity
  [ticket-service]=vegahelp-ticket
  [audit-service]=vegahelp-audit
  [asset-service]=vegahelp-asset
  [bitlocker-service]=vegahelp-bitlocker
  [user-service]=vegahelp-user
  [ai-service]=vegahelp-ai
  [notification-service]=vegahelp-notification
)

for DEPLOY in "${!SERVICE_MAP[@]}"; do
  IMAGE="${DOCKERHUB_USERNAME}/vegahelp:${SERVICE_MAP[$DEPLOY]}-${TAG}"
  echo "  $DEPLOY -> $IMAGE"
  kubectl set image deployment/"$DEPLOY" \
    "$DEPLOY"="$IMAGE" \
    -n "$NAMESPACE" 2>/dev/null || echo "    (deployment/$DEPLOY not found, skipping)"
done

echo ""
kubectl rollout status deployment -n "$NAMESPACE" --timeout=300s || true
kubectl get pods -n "$NAMESPACE"
