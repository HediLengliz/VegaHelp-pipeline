# Stage 1: Cache dependencies
FROM maven:3.9-eclipse-temurin-17-alpine AS deps
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-User-Service/pom.xml ./VegaOps-User-Service/pom.xml
RUN cd VegaOps-User-Service && mvn dependency:go-offline -B -q 2>/dev/null || true

# Stage 2: Build
FROM deps AS build
COPY VegaOps-User-Service/src ./VegaOps-User-Service/src
RUN cd VegaOps-User-Service && mvn package -DskipTests -B -q

# Stage 3: Runtime
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-User-Service/target/*.jar app.jar
EXPOSE 8085
CMD ["java", "-jar", "app.jar"]
