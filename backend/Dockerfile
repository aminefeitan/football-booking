# ============================================================
# FootBook Backend — Multi-stage Dockerfile
# Stage 1: Build the WAR with Maven
# Stage 2: Deploy on WildFly 41
# ============================================================

# ---------- Stage 1: Build ----------
FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /build
COPY pom.xml .
# Download dependencies first (cached layer)
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

# ---------- Stage 2: Runtime ----------
FROM quay.io/wildfly/wildfly:41.0.1.Final-jdk17

# Copy the WAR into WildFly deployments
COPY --from=builder /build/target/football-booking-1.0-SNAPSHOT.war \
     /opt/jboss/wildfly/standalone/deployments/football-booking-1.0-SNAPSHOT.war

# Enable ${db.*} property replacement in web.xml
RUN sed -i 's/<spec-descriptor-property-replacement>false<\/spec-descriptor-property-replacement>/<spec-descriptor-property-replacement>true<\/spec-descriptor-property-replacement>/g' \
    /opt/jboss/wildfly/standalone/configuration/standalone.xml

# Pass DB config as JVM system properties so web.xml ${db.*} placeholders resolve
# These are overridden at runtime by docker-compose environment variables
ENV DB_URL=jdbc:postgresql://db:5432/football_booking?stringtype=unspecified
ENV DB_USER=postgres
ENV DB_PASSWORD=postgres
ENV JWT_SECRET=footbook-jwt-secret-change-me
ENV UPLOAD_DIR=/opt/jboss/uploads

# Create upload directory
USER root
RUN mkdir -p /opt/jboss/uploads && chown jboss:jboss /opt/jboss/uploads
USER jboss

# Expose HTTP + Management ports
EXPOSE 8080 9990

# Start WildFly in standalone mode with DB system properties (shell form for env expansion)
CMD /opt/jboss/wildfly/bin/standalone.sh \
    -b 0.0.0.0 \
    -bmanagement 0.0.0.0 \
    -Ddb.url=$DB_URL \
    -Ddb.user=$DB_USER \
    -Ddb.password=$DB_PASSWORD \
    -Djwt.secret=$JWT_SECRET
