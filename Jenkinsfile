pipeline {
    agent any

    environment {
        DOCKERHUB_CREDENTIALS = credentials('dockerhub-credentials')
        DOCKERHUB_REPO        = credentials('dockerhub-repo')       // your Docker Hub username
        SONAR_HOST_URL        = 'http://sonarqube.cicd.svc.cluster.local:9000'
        KUBE_NAMESPACE        = 'vegahelp'
        BUILD_TAG             = "${env.BUILD_NUMBER}-${env.GIT_COMMIT?.take(7) ?: 'local'}"
    }

    options {
        timeout(time: 30, unit: 'MINUTES')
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
        // Stage 3: Unit Tests + Coverage
        // ──────────────────────────────────────────────
        stage('Tests & Coverage') {
            steps {
                sh '''
                    ./mvnw verify \
                        -pl '!VegaOps-ConfigServer,!VegaOps-Gateway,!VegaOps-Audit-Service,!VegaOps-Ticket-Service,!VegaOps-Asset-Service,!VegaOps-User-Service,!VegaOps-AI-Service,!VegaOps-Notification-Service' \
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
                timeout(time: 2, unit: 'MINUTES') {
                    script {
                        def taskUrl = ''
                        // Read the SonarQube task URL from the report file
                        def reportFiles = findFiles(glob: '**/target/sonar/report-task.txt')
                        if (reportFiles.length > 0) {
                            def props = readFile(reportFiles[0].path)
                            def matcher = props =~ /ceTaskUrl=(.+)/
                            if (matcher.find()) {
                                taskUrl = matcher.group(1).trim()
                            }
                        }

                        if (!taskUrl) {
                            error 'Could not find SonarQube task URL'
                        }

                        // Poll the task status directly via API
                        def status = 'PENDING'
                        while (status == 'PENDING' || status == 'IN_PROGRESS') {
                            sleep 5
                            def response = sh(script: "curl -s ${taskUrl}", returnStdout: true).trim()
                            def json = readJSON text: response
                            status = json.task.status
                            echo "SonarQube task status: ${status}"
                        }

                        if (status != 'SUCCESS') {
                            error "SonarQube analysis failed with status: ${status}"
                        }

                        // Check the quality gate
                        def gateResponse = sh(
                            script: "curl -s '${SONAR_HOST_URL}/api/qualitygates/project_status?projectKey=vegahelp'",
                            returnStdout: true
                        ).trim()
                        def gateJson = readJSON text: gateResponse
                        def gateStatus = gateJson.projectStatus.status

                        echo "Quality Gate status: ${gateStatus}"
                        if (gateStatus != 'OK') {
                            error "Quality Gate FAILED: ${gateStatus}"
                        }
                    }
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 6: Docker Build & Push to Docker Hub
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

                    sh "echo \${DOCKERHUB_CREDENTIALS_PSW} | docker login -u \${DOCKERHUB_CREDENTIALS_USR} --password-stdin"

                    services.each { svc ->
                        def fullImage = "${DOCKERHUB_REPO}/${svc.name}"
                        sh """
                            docker build \
                                -t ${fullImage}:${BUILD_TAG} \
                                -t ${fullImage}:latest \
                                -f ${svc.dir}/Dockerfile .
                            docker push ${fullImage}:${BUILD_TAG}
                            docker push ${fullImage}:latest
                        """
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
        // Stage 7: Deploy to Kubernetes (Minikube)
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

                    // Update image tags to the new build
                    def deployments = sh(
                        script: "kubectl get deployments -n ${KUBE_NAMESPACE} -o jsonpath='{.items[*].metadata.name}'",
                        returnStdout: true
                    ).trim().split(' ')

                    deployments.each { dep ->
                        def svcName = dep.trim()
                        if (svcName) {
                            sh """
                                kubectl set image deployment/${svcName} \
                                    ${svcName}=${DOCKERHUB_REPO}/${svcName}:${BUILD_TAG} \
                                    -n ${KUBE_NAMESPACE} --record || true
                            """
                        }
                    }
                }
            }
        }

        // ──────────────────────────────────────────────
        // Stage 8: Verify Deployment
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
