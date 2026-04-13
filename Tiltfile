# ─────────────────────────────────────────────────────────────────────────────
# Tiltfile for VegaOps Development
# ─────────────────────────────────────────────────────────────────────────────
# HOW TILT WORKS:
#
# Tilt watches your source files. When you save a change:
#   1. It detects which service was modified
#   2. Rebuilds ONLY that service's Docker image (multi-stage, cached)
#   3. Pushes the new image to Minikube's Docker daemon
#   4. Restarts ONLY that pod in Kubernetes
#
# You get a web UI at http://localhost:10350 showing:
#   - Build status for every service (green/red/yellow)
#   - Live logs from every pod
#   - One-click manual rebuild triggers
#   - Dependency graph between services
#
# COMMANDS:
#   tilt up          → Start everything (infrastructure + all services)
#   tilt up identity-service bitlocker-service  → Start only specific services
#   tilt down        → Tear down everything
#   tilt ci          → Run once and exit (for CI)
#   Ctrl+C           → Stop Tilt (pods keep running in Minikube)
#
# The first build is slow (downloads Maven dependencies). Subsequent builds
# are fast because Docker layer caching keeps the dependency layer intact —
# only the source code layer gets rebuilt.
# ─────────────────────────────────────────────────────────────────────────────

# Use local Kubernetes (minikube, kind, docker-desktop)
allow_k8s_contexts(['minikube', 'kind-kind', 'docker-desktop'])

# ==================== KUBERNETES MANIFESTS ====================

k8s_yaml('k8s/namespace.yaml')
k8s_yaml('k8s/configmap.yaml')

# Infrastructure
k8s_yaml('k8s/infrastructure/postgres.yaml')
k8s_yaml('k8s/infrastructure/kafka.yaml')
k8s_yaml('k8s/infrastructure/elasticsearch.yaml')
k8s_yaml('k8s/infrastructure/keycloak.yaml')
k8s_yaml('k8s/infrastructure/redis-maildev.yaml')

# Services
k8s_yaml('k8s/services/discovery.yaml')
k8s_yaml('k8s/services/config.yaml')
k8s_yaml('k8s/services/gateway.yaml')
k8s_yaml('k8s/services/identity-service.yaml')
k8s_yaml('k8s/services/ticket-service.yaml')
k8s_yaml('k8s/services/audit-service.yaml')
k8s_yaml('k8s/services/asset-service.yaml')
k8s_yaml('k8s/services/bitlocker-service.yaml')
k8s_yaml('k8s/services/user-service.yaml')
k8s_yaml('k8s/services/ai-service.yaml')
k8s_yaml('k8s/services/notification-service.yaml')

# ==================== BUILD CONFIGURATIONS ====================
#
# Each docker_build:
#   - 'image_ref' MUST match the image: field in the K8s YAML exactly
#     (Tilt uses this to know which build feeds which deployment)
#   - context='.' because all Dockerfiles COPY from the project root
#     (e.g. COPY pom.xml ./pom.xml and COPY VegaOps-XYZ/src ...)
#   - 'only' limits which files are sent to Docker → faster builds
#     (without this, Docker gets the ENTIRE project every time)
#   - No live_update for Java — Spring Boot runs a compiled JAR,
#     so source changes require a full rebuild. Tilt handles this
#     automatically: any file change triggers rebuild + pod restart.
# ─────────────────────────────────────────────────────────────────

# Helper: build a Java microservice
def java_service(image_ref, service_dir):
    """
    Registers a docker_build for a Spring Boot service.
    - image_ref: must match the 'image:' in k8s/services/*.yaml
    - service_dir: e.g. 'VegaOps-Identity-Service'
    """
    docker_build(
        image_ref,
        context='.',
        dockerfile=service_dir + '/Dockerfile',
        only=[
            'pom.xml',                    # Parent POM (needed by all)
            service_dir + '/pom.xml',     # Service POM
            service_dir + '/src/',        # Service source code
            service_dir + '/mvnw',        # Maven wrapper (if present)
            service_dir + '/.mvn/',       # Maven wrapper config (if present)
        ],
        # Ignore test files and IDE files to avoid unnecessary rebuilds
        ignore=[
            service_dir + '/src/test/',
            service_dir + '/target/',
            '**/.idea/',
            '**/*.iml',
        ],
    )

# Image refs MUST match k8s/services/*.yaml image: fields
java_service('hedilengliz/vegahelp:discovery-latest',           'VegaOps-Discovery')
java_service('hedilengliz/vegahelp:config-server-latest',       'VegaOps-ConfigServer')
java_service('hedilengliz/vegahelp:gateway-latest',             'VegaOps-Gateway')
java_service('hedilengliz/vegahelp:identity-service-latest',    'VegaOps-Identity-Service')
java_service('hedilengliz/vegahelp:ticket-service-latest',      'VegaOps-Ticket-Service')
java_service('hedilengliz/vegahelp:audit-service-latest',       'VegaOps-Audit-Service')
java_service('hedilengliz/vegahelp:asset-service-latest',       'VegaOps-Asset-Service')
java_service('hedilengliz/vegahelp:vegahelp-bitlocker-latest',  'VegaOps-Bitlocker-Service')
java_service('hedilengliz/vegahelp:vegahelp-user-latest',       'VegaOps-User-Service')
java_service('hedilengliz/vegahelp:vegahelp-ai-latest',         'VegaOps-AI-Service')
java_service('hedilengliz/vegahelp:vegahelp-notification-latest','VegaOps-Notification-Service')

# ==================== RESOURCE CONFIGURATION ====================
#
# k8s_resource wires Tilt resources to K8s deployments and adds:
#   - labels: organize in the Tilt UI sidebar
#   - port_forwards: access services on localhost (no kubectl port-forward needed)
#   - resource_deps: ensures infrastructure starts before services
#     (Tilt waits for deps to be "ready" before starting dependents)
# ─────────────────────────────────────────────────────────────────

# Infrastructure resources
k8s_resource('postgres',       labels=['infrastructure'], port_forwards=['5432:5432'])
k8s_resource('zookeeper',      labels=['infrastructure'])
k8s_resource('kafka',          labels=['infrastructure'], port_forwards=['9092:9092'])
k8s_resource('elasticsearch',  labels=['infrastructure'], port_forwards=['9200:9200'])
k8s_resource('keycloak',       labels=['infrastructure'], port_forwards=['8180:8080'])
k8s_resource('redis',          labels=['infrastructure'], port_forwards=['6379:6379'])
k8s_resource('maildev',        labels=['infrastructure'], port_forwards=['1080:1080', '1025:1025'])

# Microservices — resource_deps ensure correct startup order
k8s_resource('discovery', labels=['services'], port_forwards=['8761:8761'],
    resource_deps=['postgres'])

k8s_resource('config', labels=['services'], port_forwards=['8888:8888'],
    resource_deps=['discovery'])

k8s_resource('gateway', labels=['services'], port_forwards=['8080:8080'],
    resource_deps=['config', 'keycloak'])

k8s_resource('identity-service', labels=['services'], port_forwards=['8081:8081'],
    resource_deps=['config', 'postgres', 'keycloak'])

k8s_resource('ticket-service', labels=['services'], port_forwards=['8082:8082'],
    resource_deps=['config', 'postgres', 'kafka'])

k8s_resource('audit-service', labels=['services'], port_forwards=['8083:8083'],
    resource_deps=['config', 'postgres', 'kafka', 'elasticsearch'])

k8s_resource('asset-service', labels=['services'], port_forwards=['8084:8084'],
    resource_deps=['config', 'postgres'])

k8s_resource('bitlocker-service', labels=['services'], port_forwards=['8086:8086'],
    resource_deps=['config', 'postgres'])

k8s_resource('user-service', labels=['services'], port_forwards=['8085:8085'],
    resource_deps=['config', 'postgres', 'redis'])

k8s_resource('ai-service', labels=['services'], port_forwards=['8087:8087'],
    resource_deps=['config', 'postgres'])

k8s_resource('notification-service', labels=['services'], port_forwards=['8089:8089'],
    resource_deps=['config', 'postgres', 'kafka'])

# ==================== SETTINGS ====================

update_settings(
    max_parallel_updates=3,       # Build up to 3 services simultaneously
    k8s_upsert_timeout_secs=180,  # Give Spring Boot services time to start
)
