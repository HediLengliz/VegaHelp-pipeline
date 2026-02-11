FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY target/*.jar app.jar
# Expose the application port
EXPOSE 8089
# Run the application
CMD ["java", "-jar", "app.jar"]
