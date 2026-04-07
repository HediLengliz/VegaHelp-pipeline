# Stage 1: Cache dependencies
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-AI-Service/pom.xml ./VegaOps-AI-Service/pom.xml
RUN cd VegaOps-AI-Service && mvn dependency:go-offline -B -q 2>/dev/null || true

# Stage 2: Build
FROM deps AS build
COPY VegaOps-AI-Service/src ./VegaOps-AI-Service/src
RUN cd VegaOps-AI-Service && mvn package -DskipTests -Dcheckstyle.skip=true -B -q

# Stage 3: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN mkdir -p /tmp/ai-uploads && chown appuser:appgroup /tmp/ai-uploads
COPY --from=build /workspace/VegaOps-AI-Service/target/*.jar app.jar
EXPOSE 8087
USER appuser
CMD ["java", "-jar", "app.jar"]
