# syntax=docker/dockerfile:1
# Stage 1: Resolve dependencies (cached via BuildKit mount — survives image rebuilds)
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-User-Service/pom.xml ./VegaOps-User-Service/pom.xml
RUN --mount=type=cache,target=/root/.m2 \
    cd VegaOps-User-Service && mvn dependency:go-offline -B -q 2>/dev/null || true

# Stage 2: Build (deps already in cache mount — no re-download)
FROM deps AS build
COPY VegaOps-User-Service/src ./VegaOps-User-Service/src
RUN --mount=type=cache,target=/root/.m2 \
    cd VegaOps-User-Service && mvn package -DskipTests -Dcheckstyle.skip=true -B -q

# Stage 3: Runtime (minimal JRE image)
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /workspace/VegaOps-User-Service/target/*.jar app.jar
EXPOSE 8085
USER appuser
HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8085/actuator/health || exit 1
CMD ["java", "-jar", "app.jar"]
