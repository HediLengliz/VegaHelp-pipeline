FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Identity-Service ./VegaOps-Identity-Service
RUN cd VegaOps-Identity-Service && mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-Identity-Service/target/*.jar app.jar
EXPOSE 8081
CMD ["java", "-jar", "app.jar"]
