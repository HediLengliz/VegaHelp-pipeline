# Stage 1: Cache dependencies
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Discovery/pom.xml ./VegaOps-Discovery/pom.xml
RUN cd VegaOps-Discovery && mvn dependency:go-offline -B -q 2>/dev/null || true

# Stage 2: Build
FROM deps AS build
COPY VegaOps-Discovery/src ./VegaOps-Discovery/src
RUN cd VegaOps-Discovery && mvn package -DskipTests -Dcheckstyle.skip=true -B -q

# Stage 3: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /workspace/VegaOps-Discovery/target/*.jar app.jar
EXPOSE 8761
USER appuser
HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8761/actuator/health || exit 1
CMD ["java", "-jar", "app.jar"]
