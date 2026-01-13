g# Tiltfile for VegaOps Development
# Tilt provides fast, iterative local development for Kubernetes

# Load extensions
load('ext://restart_process', 'docker_build_with_restart')

# Use local Kubernetes (minikube, kind, docker-desktop)
allow_k8s_contexts(['minikube', 'kind-kind', 'docker-desktop'])

# Namespace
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

# ==================== BUILD CONFIGURATIONS ====================

# Discovery Service
docker_build(
    'vegaops-discovery',
    context='./VegaOps-Discovery',
    dockerfile='./VegaOps-Discovery/Dockerfile',
    live_update=[
        sync('./VegaOps-Discovery/src', '/app/src'),
        sync('./VegaOps-Discovery/target/classes', '/app/BOOT-INF/classes'),
        run('cd /app && java -jar app.jar', trigger=['./VegaOps-Discovery/src/**/*.java']),
    ],
)

# Config Server
docker_build(
    'vegaops-config',
    context='./VegaOps-ConfigServer',
    dockerfile='./VegaOps-ConfigServer/Dockerfile',
    live_update=[
        sync('./VegaOps-ConfigServer/src', '/app/src'),
        sync('./VegaOps-ConfigServer/target/classes', '/app/BOOT-INF/classes'),
    ],
)

# Gateway
docker_build(
    'vegaops-gateway',
    context='./VegaOps-Gateway',
    dockerfile='./VegaOps-Gateway/Dockerfile',
    live_update=[
        sync('./VegaOps-Gateway/src', '/app/src'),
        sync('./VegaOps-Gateway/target/classes', '/app/BOOT-INF/classes'),
    ],
)

# Identity Service - with hot reload
docker_build(
    'vegaops-identity-service',
    context='./VegaOps-Identity-Service',
    dockerfile='./VegaOps-Identity-Service/Dockerfile',
    live_update=[
        # Sync Java source files
        sync('./VegaOps-Identity-Service/src/main/java', '/app/BOOT-INF/classes'),
        # Sync resources
        sync('./VegaOps-Identity-Service/src/main/resources', '/app/BOOT-INF/classes'),
        # Rebuild on pom.xml changes
        run('mvn compile -DskipTests', trigger=['./VegaOps-Identity-Service/pom.xml']),
    ],
)

# Ticket Service
docker_build(
    'vegaops-ticket-service',
    context='./VegaOps-Ticket-Service',
    dockerfile='./VegaOps-Ticket-Service/Dockerfile',
    live_update=[
        sync('./VegaOps-Ticket-Service/src/main/java', '/app/BOOT-INF/classes'),
        sync('./VegaOps-Ticket-Service/src/main/resources', '/app/BOOT-INF/classes'),
    ],
)

# Audit Service
docker_build(
    'vegaops-audit-service',
    context='./VegaOps-Audit-Service',
    dockerfile='./VegaOps-Audit-Service/Dockerfile',
    live_update=[
        sync('./VegaOps-Audit-Service/src/main/java', '/app/BOOT-INF/classes'),
        sync('./VegaOps-Audit-Service/src/main/resources', '/app/BOOT-INF/classes'),
    ],
)

# ==================== RESOURCE CONFIGURATION ====================

# Infrastructure resources
k8s_resource('postgres', labels=['infrastructure'], port_forwards=['5432:5432'])
k8s_resource('zookeeper', labels=['infrastructure'])
k8s_resource('kafka', labels=['infrastructure'], port_forwards=['9092:9092'])
k8s_resource('elasticsearch', labels=['infrastructure'], port_forwards=['9200:9200'])
k8s_resource('keycloak', labels=['infrastructure'], port_forwards=['8180:8080'])
k8s_resource('redis', labels=['infrastructure'], port_forwards=['6379:6379'])
k8s_resource('maildev', labels=['infrastructure'], port_forwards=['1080:1080', '1025:1025'])

# Microservices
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

# ==================== LOCAL DEVELOPMENT SETTINGS ====================

# Update settings for faster iteration
update_settings(
    max_parallel_updates=3,
    k8s_upsert_timeout_secs=120,
)

