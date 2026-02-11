FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-User-Service ./VegaOps-User-Service
RUN cd VegaOps-User-Service && mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-User-Service/target/*.jar app.jar
EXPOSE 8085
CMD ["java", "-jar", "app.jar"]
