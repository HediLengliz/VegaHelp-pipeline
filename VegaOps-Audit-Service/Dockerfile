# Stage 1: Cache dependencies
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Audit-Service/pom.xml ./VegaOps-Audit-Service/pom.xml
# Use Maven wrapper + settings from the repo (more consistent with local builds)
COPY mvnw ./mvnw
COPY .mvn ./.mvn
RUN cd VegaOps-Audit-Service && ../mvnw -q -B -DskipTests dependency:go-offline || true

# Stage 2: Build
FROM deps AS build
COPY VegaOps-Audit-Service/src ./VegaOps-Audit-Service/src
RUN cd VegaOps-Audit-Service && ../mvnw -q -B -DskipTests -Dcheckstyle.skip=true package

# Stage 3: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /workspace/VegaOps-Audit-Service/target/*.jar app.jar
EXPOSE 8083
USER appuser
HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8083/actuator/health || exit 1
CMD ["java", "-jar", "app.jar"]
