FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Asset-Service ./VegaOps-Asset-Service
RUN cd VegaOps-Asset-Service && mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-Asset-Service/target/*.jar app.jar
EXPOSE 8084
CMD ["java", "-jar", "app.jar"]
