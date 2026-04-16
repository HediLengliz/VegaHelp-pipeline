# VegaHelp — Local k3d Cluster

Local Kubernetes cluster for deploying VegaOps images pushed by CI. Uses **k3d** (k3s in Docker) — no VMs, no hypervisor, starts in ~30 seconds.

## Topology

| Node         | Role                        | Where it runs     |
|--------------|-----------------------------|-------------------|
| `k3d-server` | control-plane               | Docker on host    |
| `k3d-agent-0`| worker (`role=apps`)        | Docker on host    |
| `k3d-agent-1`| worker (`role=monitoring`)  | Docker on host    |

Ports `80` and `443` are published to the host via the built-in load balancer.

## Prerequisites

```bash
sudo snap install kubectl --classic
# docker already installed
```

`k3d-up.sh` will auto-install k3d if missing.

## Bring it up

```bash
cd k3s/bootstrap
./k3d-up.sh               # creates cluster, labels nodes
./install-addons.sh       # cert-manager, ingress-nginx, Prometheus/Grafana/Alertmanager
./deploy-local.sh         # pulls Docker Hub images and deploys VegaOps services
```

URLs (k3d exposes on `127.0.0.1`):
- Grafana — `http://grafana.127-0-0-1.nip.io` (admin / `change-me`)
- Prometheus — `http://prometheus.127-0-0-1.nip.io`
- Alertmanager — `http://alerts.127-0-0-1.nip.io`

**SonarQube is not in the cluster** — it's hosted on **SonarCloud** (https://sonarcloud.io/project/overview?id=hedilengliz_vegaHelp) and used directly from the pipeline.

## Teardown

```bash
k3d cluster delete vegahelp
```

## Why k3d instead of 3 VMs?

- Zero hypervisor overhead — runs as Docker containers on your host
- 30s startup vs. 10min VM bootstrap
- Same kubectl/manifest workflow as real k3s
- Exposes ports directly on `127.0.0.1`, no nip.io LAN gymnastics

The 3-VM Multipass setup was the "textbook" version; k3d is the "actually use it every day" version.

## Runtime monitoring options

You have two independent paths:

1. **docker-compose** (default for dev) — `docker compose up prometheus grafana` adds monitoring to the regular stack. Grafana at `http://127.0.0.1:3001`, Prometheus at `http://127.0.0.1:9090`. See `monitoring/` at repo root.
2. **k3d cluster** (for k8s demos) — the manifests in `k3s/monitoring/` deploy the same stack inside the cluster. Used for thesis/demo scenarios.
