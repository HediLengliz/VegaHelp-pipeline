# Build stage with Maven
FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace

# Copy entire project
COPY . .

# Build only the AI Service and its dependencies
RUN mvn clean package -pl VegaOps-AI-Service -am -DskipTests -B -q

# Runtime stage
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

# Create upload directory
RUN mkdir -p /tmp/ai-uploads

# Copy JAR from build stage
COPY --from=build /workspace/VegaOps-AI-Service/target/*.jar app.jar

EXPOSE 8087

CMD ["java", "-jar", "app.jar"]
