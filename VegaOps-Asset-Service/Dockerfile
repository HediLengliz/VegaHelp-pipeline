# Stage 1: Cache dependencies
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Asset-Service/pom.xml ./VegaOps-Asset-Service/pom.xml
RUN cd VegaOps-Asset-Service && mvn dependency:go-offline -B -q 2>/dev/null || true

# Stage 2: Build
FROM deps AS build
COPY VegaOps-Asset-Service/src ./VegaOps-Asset-Service/src
RUN cd VegaOps-Asset-Service && mvn package -DskipTests -Dcheckstyle.skip=true -B -q

# Stage 3: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /workspace/VegaOps-Asset-Service/target/*.jar app.jar
EXPOSE 8084
USER appuser
CMD ["java", "-jar", "app.jar"]
