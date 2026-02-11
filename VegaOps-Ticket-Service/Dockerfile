FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-Ticket-Service ./VegaOps-Ticket-Service
RUN cd VegaOps-Ticket-Service && mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-Ticket-Service/target/*.jar app.jar
EXPOSE 8082
CMD ["java", "-jar", "app.jar"]
