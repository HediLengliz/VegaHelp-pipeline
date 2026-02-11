FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY VegaOps-ConfigServer ./VegaOps-ConfigServer
RUN cd VegaOps-ConfigServer && mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /workspace/VegaOps-ConfigServer/target/*.jar app.jar
EXPOSE 8888
CMD ["java", "-jar", "app.jar"]
