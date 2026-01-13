# VegaOps Kubernetes Development Guide

This guide explains how to run VegaOps in Kubernetes with **hot-reload** capabilities for rapid development.

## Prerequisites

1. **Docker** - Container runtime
2. **kubectl** - Kubernetes CLI
3. **Minikube** (recommended) or **Kind** or **Docker Desktop with Kubernetes**
4. **Skaffold** or **Tilt** - For hot-reload development

### Install Prerequisites on Fedora

```bash
# Docker (already installed)
sudo systemctl start docker

# kubectl
sudo dnf install -y kubectl

# Minikube
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Skaffold (for hot-reload)
curl -Lo skaffold https://storage.googleapis.com/skaffold/releases/latest/skaffold-linux-amd64
sudo install skaffold /usr/local/bin/

# Tilt (alternative for hot-reload - RECOMMENDED)
curl -fsSL https://raw.githubusercontent.com/tilt-dev/tilt/master/scripts/install.sh | bash
```

## Quick Start

### Option 1: Using the Helper Script (Easiest)

```bash
# Start Minikube
./k8s-dev.sh start

# Build all services
./k8s-dev.sh build

# Deploy everything
./k8s-dev.sh deploy

# Check status
./k8s-dev.sh status

# Port forward all services
./k8s-dev.sh forward all
```

### Option 2: Using Tilt (Best for Hot-Reload)

Tilt provides the best hot-reload experience with a nice web UI:

```bash
# Start Minikube first
minikube start --cpus=4 --memory=8192

# Point Docker to Minikube's daemon
eval $(minikube docker-env)

# Start Tilt
tilt up
```

Open http://localhost:10350 in your browser to see the Tilt UI!

**Benefits of Tilt:**
- Web UI showing all services
- Automatic rebuild on file changes
- Fast incremental updates
- Logs in one place
- Resource dependencies

### Option 3: Using Skaffold

```bash
# Start Minikube
minikube start --cpus=4 --memory=8192

# Point Docker to Minikube's daemon
eval $(minikube docker-env)

# Start development mode with hot-reload
skaffold dev --port-forward
```

## Hot-Reload: How It Works

### With Tilt/Skaffold

1. **File Sync**: When you change a `.java` or `.yml` file, it's synced to the container
2. **Spring DevTools**: Automatically restarts the application inside the container
3. **No Full Rebuild**: Only changed classes are reloaded

### Quick Restart (Manual)

If you need to fully restart a service after code changes:

```bash
# Rebuild and restart identity service
./k8s-dev.sh restart identity

# Or manually:
./mvnw clean package -pl VegaOps-Identity-Service -DskipTests
eval $(minikube docker-env)
docker build -t vegaops-identity-service ./VegaOps-Identity-Service
kubectl -n vegaops rollout restart deployment/identity-service
```

## Accessing Services

After port forwarding, access services at:

| Service | URL |
|---------|-----|
| **Eureka Dashboard** | http://localhost:8761 |
| **Gateway** | http://localhost:8080 |
| **Identity Service** | http://localhost:8081 |
| **Identity Swagger** | http://localhost:8081/swagger-ui.html |
| **Keycloak** | http://localhost:8180 |
| **MailDev** | http://localhost:1080 |
| **Tilt UI** | http://localhost:10350 |

## Common Commands

```bash
# View logs
./k8s-dev.sh logs identity
# or
kubectl -n vegaops logs -f deployment/identity-service

# Port forward single service
./k8s-dev.sh forward identity

# Get pod status
./k8s-dev.sh status
# or
kubectl -n vegaops get pods

# Execute command in pod
kubectl -n vegaops exec -it deployment/identity-service -- sh

# Scale a deployment
kubectl -n vegaops scale deployment/identity-service --replicas=2

# Restart a deployment
kubectl -n vegaops rollout restart deployment/identity-service

# Delete everything
./k8s-dev.sh cleanup
```

## Development Workflow

### Recommended Workflow with Tilt

1. **Start Tilt**: `tilt up`
2. **Open Tilt UI**: http://localhost:10350
3. **Make code changes** in your IDE
4. **Watch Tilt** automatically rebuild and deploy
5. **Test changes** immediately - no manual restart needed!

### Manual Workflow

1. Make code changes
2. Run `./k8s-dev.sh restart <service>`
3. Test changes

## Troubleshooting

### Pod stuck in Pending

```bash
kubectl -n vegaops describe pod <pod-name>
# Check for resource constraints or image pull issues
```

### Service not accessible

```bash
# Check if port forward is running
ps aux | grep port-forward

# Restart port forward
./k8s-dev.sh forward all
```

### Minikube issues

```bash
# Check Minikube status
minikube status

# Restart Minikube
minikube stop
minikube start

# Delete and recreate (last resort)
minikube delete
minikube start --cpus=4 --memory=8192
```

### Image not updated

```bash
# Make sure you're using Minikube's Docker
eval $(minikube docker-env)

# Rebuild with no cache
docker build --no-cache -t vegaops-identity-service ./VegaOps-Identity-Service
```

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     Kubernetes Cluster                        │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                   vegaops namespace                     │  │
│  │                                                         │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │  │
│  │  │  Discovery  │  │   Config    │  │   Gateway   │    │  │
│  │  │   :8761     │  │   :8888     │  │   :8080     │    │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘    │  │
│  │                                                         │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │  │
│  │  │  Identity   │  │   Ticket    │  │   Audit     │    │  │
│  │  │   :8081     │  │   :8082     │  │   :8083     │    │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘    │  │
│  │                                                         │  │
│  │  ┌──────────────────────────────────────────────────┐  │  │
│  │  │              Infrastructure                       │  │  │
│  │  │  PostgreSQL │ Kafka │ Elasticsearch │ Keycloak   │  │  │
│  │  │  Redis │ MailDev │ Zookeeper                     │  │  │
│  │  └──────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

