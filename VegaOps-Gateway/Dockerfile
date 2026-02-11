FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /workspace
# Copy parent POM and Gateway module
COPY pom.xml ./pom.xml
COPY VegaOps-Gateway ./VegaOps-Gateway
RUN cd VegaOps-Gateway && chmod +x mvnw && ./mvnw clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-Gateway/target/*.jar app.jar
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
