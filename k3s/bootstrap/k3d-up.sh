#!/usr/bin/env bash
# VegaHelp — spin up a local k3s cluster in Docker using k3d (no VMs).
#   1 server + 2 agents (labeled role=apps and role=monitoring)
#   Ports: 80/443 exposed on host via built-in traefik→nginx swap
set -euo pipefail

CLUSTER_NAME="${CLUSTER_NAME:-vegahelp}"
K3S_VERSION="${K3S_VERSION:-v1.31.4-k3s1}"

# ---- Deps ----
if ! command -v k3d >/dev/null 2>&1; then
  echo "Installing k3d..."
  curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash
fi
command -v kubectl >/dev/null 2>&1 || { echo "install kubectl: sudo snap install kubectl --classic"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "docker required"; exit 1; }

# ---- Cluster ----
if k3d cluster list | awk 'NR>1 {print $1}' | grep -qx "$CLUSTER_NAME"; then
  echo "==> Cluster '$CLUSTER_NAME' already exists"
else
  echo "==> Creating k3d cluster '$CLUSTER_NAME'"
  k3d cluster create "$CLUSTER_NAME" \
    --image "rancher/k3s:${K3S_VERSION}" \
    --servers 1 \
    --agents 2 \
    --port "80:80@loadbalancer" \
    --port "443:443@loadbalancer" \
    --k3s-arg "--disable=traefik@server:*" \
    --wait
fi

echo "==> Labeling agents"
NODES=($(kubectl get nodes -l '!node-role.kubernetes.io/control-plane' -o name))
[ "${#NODES[@]}" -ge 2 ] || { echo "expected 2 agents, found ${#NODES[@]}"; exit 1; }
kubectl label "${NODES[0]}" role=apps --overwrite
kubectl label "${NODES[1]}" role=monitoring --overwrite

echo ""
kubectl get nodes -o wide --show-labels | awk 'NR==1 || /role=/'
echo ""
echo "===================================================================="
echo "k3d cluster up. Kubeconfig merged into your default (~/.kube/config)."
echo "Context: k3d-$CLUSTER_NAME"
echo ""
echo "Next: ./install-addons.sh"
echo "Teardown: k3d cluster delete $CLUSTER_NAME"
echo "===================================================================="
