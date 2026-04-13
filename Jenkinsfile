def extractJsonValue(String json, String key) {
    int idx = json.indexOf('"' + key + '"')
    if (idx < 0) return 'UNKNOWN'
    int startQuote = json.indexOf('"', idx + key.length() + 2)
    if (startQuote < 0) return 'UNKNOWN'
    int endQuote = json.indexOf('"', startQuote + 1)
    if (endQuote < 0) return 'UNKNOWN'
    return json.substring(startQuote + 1, endQuote)
}

pipeline {
    agent any

    environment {
        DOCKERHUB_CREDENTIALS = credentials('dockerhub-credentials')
        SONAR_HOST_URL        = 'http://sonarqube.cicd.svc.cluster.local:9000'
        KUBE_NAMESPACE        = 'vegahelp'
        BUILD_TAG             = "${env.BUILD_NUMBER}-${env.GIT_COMMIT?.take(7) ?: 'local'}"
        PATH                  = "/var/jenkins_home:${env.PATH}"
        DOCKER_BUILDKIT       = '1'
    }

    options {
        timeout(time: 60, unit: 'MINUTES')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    stages {
        // ──────────────────────────────────────────────
        // Stage 1: Checkout
        // ──────────────────────────────────────────────
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_BRANCH_NAME = sh(script: 'git rev-parse --abbrev-ref HEAD', returnStdout: true).trim()
                    env.GIT_SHORT_SHA   = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    echo "Branch: ${env.GIT_BRANCH_NAME} | Commit: ${env.GIT_SHORT_SHA}"
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 2: Maven Build
        // ──────────────────────────────────────────────
        stage('Maven Build') {
            steps {
                sh './mvnw clean compile -DskipTests -Dcheckstyle.skip=true --no-transfer-progress -B'
            }
        }

        // ──────────────────────────────────────────────
        // Stage 3: Unit Tests + Coverage (ALL modules)
        // ──────────────────────────────────────────────
        stage('Tests & Coverage') {
            steps {
                sh '''
                    ./mvnw verify \
                        --no-transfer-progress -B \
                        -Dspring.profiles.active=test \
                        -Dcheckstyle.skip=true \
                        --fail-at-end
                '''
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: '**/target/surefire-reports/*.xml'
                    recordCoverage tools: [[parser: 'JACOCO', pattern: '**/target/site/jacoco/jacoco.xml']]
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 4: SonarQube Analysis
        // ──────────────────────────────────────────────
        stage('SonarQube Analysis') {
            steps {
                withSonarQubeEnv('vegahelp-sonarqube') {
                    sh '''
                        ./mvnw sonar:sonar \
                            -Dsonar.projectKey=vegahelp \
                            -Dsonar.projectName=VegaHelp \
                            -Dsonar.java.coveragePlugin=jacoco \
                            -Dsonar.coverage.jacoco.xmlReportPaths=**/target/site/jacoco/jacoco.xml \
                            -Dcheckstyle.skip=true \
                            --no-transfer-progress -B
                    '''
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 5: Quality Gate
        // ──────────────────────────────────────────────
        stage('Quality Gate') {
            steps {
                withSonarQubeEnv('vegahelp-sonarqube') {
                    timeout(time: 2, unit: 'MINUTES') {
                        script {
                            def taskUrl = sh(script: 'grep ceTaskUrl target/sonar/report-task.txt | cut -d= -f2-', returnStdout: true).trim()
                            echo "Polling SonarQube task: ${taskUrl}"

                            def status = 'PENDING'
                            while (status == 'PENDING' || status == 'IN_PROGRESS') {
                                sleep 5
                                def response = sh(script: "curl -s -u \${SONAR_AUTH_TOKEN}: '${taskUrl}'", returnStdout: true).trim()
                                echo "Raw CE response (first 200 chars): ${response.take(200)}"
                                status = extractJsonValue(response, 'status')
                                echo "Task status: ${status}"
                            }

                            if (status != 'SUCCESS') {
                                error "SonarQube analysis failed: ${status}"
                            }

                            def gateResponse = sh(script: "curl -s -u \${SONAR_AUTH_TOKEN}: '${SONAR_HOST_URL}/api/qualitygates/project_status?projectKey=vegahelp'", returnStdout: true).trim()
                            echo "Raw QG response (first 200 chars): ${gateResponse.take(200)}"
                            def gate = extractJsonValue(gateResponse, 'status')
                            echo "Quality Gate: ${gate}"

                            if (gate != 'OK') {
                                error "Quality Gate FAILED: ${gate}"
                            }
                        }
                    }
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 6: Security Scan (Trivy + Semgrep)
        // ──────────────────────────────────────────────
        stage('Security Scan') {
            steps {
                script {
                    // ── Trivy: filesystem scan for vulnerable dependencies ──
                    echo '=== Trivy Filesystem Scan ==='
                    def trivyExit = sh(
                        script: '''
                            docker run --rm \
                                -v "$WORKSPACE":/project \
                                -w /project \
                                aquasec/trivy:latest fs \
                                --severity CRITICAL,HIGH \
                                --exit-code 1 \
                                --format table \
                                --ignorefile .trivyignore \
                                .
                        ''',
                        returnStatus: true
                    )
                    if (trivyExit != 0) {
                        echo "WARNING: Trivy found CRITICAL/HIGH vulnerabilities (exit code ${trivyExit})"
                        unstable('Trivy found security vulnerabilities')
                    } else {
                        echo 'Trivy scan passed — no CRITICAL/HIGH vulnerabilities found'
                    }

                    // ── Semgrep: SAST for code-level issues ──
                    echo '=== Semgrep SAST Scan ==='
                    def semgrepExit = sh(
                        script: '''
                            docker run --rm \
                                -v "$WORKSPACE":/src \
                                -w /src \
                                semgrep/semgrep:latest semgrep scan \
                                --config auto \
                                --config "p/owasp-top-ten" \
                                --config "p/cwe-top-25" \
                                --severity ERROR \
                                --error \
                                --quiet
                        ''',
                        returnStatus: true
                    )
                    if (semgrepExit != 0) {
                        echo "WARNING: Semgrep found security issues (exit code ${semgrepExit})"
                        unstable('Semgrep found code security issues')
                    } else {
                        echo 'Semgrep scan passed — no critical code issues found'
                    }
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 7: Docker Build & Push to Docker Hub
        // ──────────────────────────────────────────────
        stage('Docker Build & Push') {
            steps {
                script {
                    def services = [
                        [name: 'vegahelp-discovery',     dir: 'VegaOps-Discovery'],
                        [name: 'vegahelp-config',        dir: 'VegaOps-ConfigServer'],
                        [name: 'vegahelp-gateway',       dir: 'VegaOps-Gateway'],
                        [name: 'vegahelp-identity',      dir: 'VegaOps-Identity-Service'],
                        [name: 'vegahelp-ticket',        dir: 'VegaOps-Ticket-Service'],
                        [name: 'vegahelp-audit',         dir: 'VegaOps-Audit-Service'],
                        [name: 'vegahelp-asset',         dir: 'VegaOps-Asset-Service'],
                        [name: 'vegahelp-bitlocker',     dir: 'VegaOps-Bitlocker-Service'],
                        [name: 'vegahelp-user',          dir: 'VegaOps-User-Service'],
                        [name: 'vegahelp-ai',            dir: 'VegaOps-AI-Service'],
                        [name: 'vegahelp-notification',  dir: 'VegaOps-Notification-Service']
                    ]

                    def failedServices = []

                    withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', passwordVariable: 'DOCKERHUB_PASS', usernameVariable: 'DOCKERHUB_USER')]) {
                        sh '''
                            mkdir -p ~/.docker/cli-plugins/
                            curl -sSLo ~/.docker/cli-plugins/docker-buildx https://github.com/docker/buildx/releases/download/v0.12.1/buildx-v0.12.1.linux-amd64
                            chmod a+x ~/.docker/cli-plugins/docker-buildx

                            docker logout || true
                            echo "$DOCKERHUB_PASS" | docker login -u "$DOCKERHUB_USER" --password-stdin
                        '''

                        services.each { svc ->
                            def imageTag = "${svc.name}-${env.BUILD_TAG}"
                            def exitCode = sh(
                                script: """
                                    set +e
                                    FULL_IMAGE="\$DOCKERHUB_USER/vegahelp:${imageTag}"

                                    # Check if image already exists using buildx imagetools (no experimental flag needed)
                                    if docker buildx imagetools inspect "\$FULL_IMAGE" > /dev/null 2>&1; then
                                        echo "SKIP: \$FULL_IMAGE already exists in Docker Hub"
                                        exit 0
                                    fi

                                    echo "BUILD: \$FULL_IMAGE"
                                    docker build \
                                        -t "\$FULL_IMAGE" \
                                        -f ${svc.dir}/Dockerfile .
                                    BUILD_RC=\$?
                                    if [ \$BUILD_RC -ne 0 ]; then
                                        echo "FAILED: docker build for ${svc.name} (exit \$BUILD_RC)"
                                        exit \$BUILD_RC
                                    fi

                                    docker push "\$FULL_IMAGE"
                                    PUSH_RC=\$?
                                    if [ \$PUSH_RC -ne 0 ]; then
                                        echo "FAILED: docker push for ${svc.name} (exit \$PUSH_RC)"
                                        exit \$PUSH_RC
                                    fi

                                    echo "OK: \$FULL_IMAGE pushed successfully"
                                """,
                                returnStatus: true
                            )
                            if (exitCode != 0) {
                                failedServices.add(svc.name)
                                echo "ERROR: ${svc.name} failed to build/push (exit ${exitCode}), continuing with remaining services..."
                            }
                        }
                    }

                    if (failedServices.size() > 0) {
                        echo "Failed services: ${failedServices.join(', ')}"
                        error "Docker build/push failed for ${failedServices.size()} service(s): ${failedServices.join(', ')}"
                    }
                }
            }
            post {
                always {
                    sh 'docker logout || true'
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 8: Deploy to Kubernetes (Minikube)
        // ──────────────────────────────────────────────
        stage('Deploy to Kubernetes') {
            steps {
                script {
                    sh """
                        kubectl apply -f k8s/namespace.yaml
                        kubectl apply -f k8s/configmap.yaml -n ${KUBE_NAMESPACE}
                        kubectl apply -f k8s/infrastructure/ -n ${KUBE_NAMESPACE}
                        kubectl apply -f k8s/services/ -n ${KUBE_NAMESPACE}
                    """

                    withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', passwordVariable: 'DOCKERHUB_PASS', usernameVariable: 'DOCKERHUB_USER')]) {
                        def deployments = [
                            'discovery', 'config', 'gateway', 'identity-service',
                            'ticket-service', 'audit-service', 'asset-service',
                            'bitlocker-service', 'user-service', 'ai-service',
                            'notification-service'
                        ]

                        deployments.each { depName ->
                            def svcMapping = [
                                'discovery': 'vegahelp-discovery',
                                'config': 'vegahelp-config',
                                'gateway': 'vegahelp-gateway',
                                'identity-service': 'vegahelp-identity',
                                'ticket-service': 'vegahelp-ticket',
                                'audit-service': 'vegahelp-audit',
                                'asset-service': 'vegahelp-asset',
                                'bitlocker-service': 'vegahelp-bitlocker',
                                'user-service': 'vegahelp-user',
                                'ai-service': 'vegahelp-ai',
                                'notification-service': 'vegahelp-notification'
                            ]

                            def dockerTag = svcMapping[depName]
                            sh """
                                kubectl set image deployment/${depName} \
                                    ${depName}=\$DOCKERHUB_USER/vegahelp:${dockerTag}-\$BUILD_TAG \
                                    -n ${KUBE_NAMESPACE} --record || true
                            """
                        }
                    }
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 9: Verify Deployment
        // ──────────────────────────────────────────────
        stage('Verify Deployment') {
            steps {
                sh """
                    echo '=== Waiting for rollouts ==='
                    kubectl rollout status deployment -n ${KUBE_NAMESPACE} --timeout=300s || true

                    echo '=== Pod Status ==='
                    kubectl get pods -n ${KUBE_NAMESPACE}

                    echo '=== Service Endpoints ==='
                    kubectl get svc -n ${KUBE_NAMESPACE}
                """
            }
        }
    }

    post {
        failure {
            echo "Pipeline FAILED on branch ${env.GIT_BRANCH_NAME} at commit ${env.GIT_SHORT_SHA}"
            // Rollback to previous version on failure (only if kubectl is available)
            sh """
                if command -v kubectl &>/dev/null; then
                    kubectl rollout undo deployment -n ${KUBE_NAMESPACE} --to-revision=0 || true
                else
                    echo 'kubectl not found — skipping rollback'
                fi
            """
        }
        success {
            echo "Pipeline PASSED — deployed build ${BUILD_TAG} to ${KUBE_NAMESPACE}"
        }
        always {
            cleanWs()
        }
    }
}
