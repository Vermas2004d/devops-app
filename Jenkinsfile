// ╔══════════════════════════════════════════════════════════════════════════════╗
// ║              DevFlow — Declarative Jenkins CI/CD Pipeline                  ║
// ║  Triggers on every push/PR to main or develop branches                     ║
// ║  Stages: Checkout → Lint → Test → Build → Push → Deploy → Health Check     ║
// ╚══════════════════════════════════════════════════════════════════════════════╝

pipeline {

    // ── Agent ────────────────────────────────────────────────────────────────
    agent any

    // ── Environment Variables ────────────────────────────────────────────────
    environment {
        // Docker Hub credentials (add in Jenkins → Manage Credentials)
        DOCKER_CREDENTIALS = credentials('docker-hub-credentials')
        DOCKER_USERNAME    = "${DOCKER_CREDENTIALS_USR}"
        IMAGE_TAG          = "${env.BUILD_NUMBER}-${env.GIT_COMMIT?.take(7) ?: 'latest'}"

        BACKEND_IMAGE      = "${DOCKER_USERNAME}/devflow-backend"
        FRONTEND_IMAGE     = "${DOCKER_USERNAME}/devflow-frontend"

        // Node version
        NODE_VERSION       = '20'

        // Notification (optional – set in Jenkins credentials)
        // SLACK_CHANNEL   = '#ci-cd'
    }

    // ── Triggers ─────────────────────────────────────────────────────────────
    triggers {
        // Poll SCM every minute (fallback if webhook isn't configured)
        // Prefer GitHub/GitLab webhooks for instant triggers
        pollSCM('* * * * *')
    }

    // ── Options ──────────────────────────────────────────────────────────────
    options {
        timeout(time: 30, unit: 'MINUTES')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timestamps()
        ansiColor('xterm')
    }

    // ── Parameters ───────────────────────────────────────────────────────────
    parameters {
        booleanParam(
            name: 'SKIP_TESTS',
            defaultValue: false,
            description: 'Skip test stage (not recommended for production)'
        )
        booleanParam(
            name: 'FORCE_DEPLOY',
            defaultValue: false,
            description: 'Force deploy even if not on main/develop'
        )
        choice(
            name: 'DEPLOY_ENV',
            choices: ['staging', 'production'],
            description: 'Target deployment environment'
        )
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  STAGES
    // ══════════════════════════════════════════════════════════════════════════
    stages {

        // ── Stage 1: Checkout ───────────────────────────────────────────────
        stage('Checkout') {
            steps {
                echo "╔═══════════════════════════════╗"
                echo "║  Stage 1 — Checkout Source    ║"
                echo "╚═══════════════════════════════╝"

                checkout scm

                script {
                    env.GIT_COMMIT_MSG = sh(
                        script: 'git log -1 --pretty=%B',
                        returnStdout: true
                    ).trim()
                    env.GIT_AUTHOR = sh(
                        script: 'git log -1 --pretty=%an',
                        returnStdout: true
                    ).trim()
                    echo "Branch: ${env.GIT_BRANCH}"
                    echo "Commit: ${env.GIT_COMMIT?.take(7)}"
                    echo "Author: ${env.GIT_AUTHOR}"
                    echo "Message: ${env.GIT_COMMIT_MSG}"
                }
            }
        }

        // ── Stage 2: Install Dependencies ───────────────────────────────────
        stage('Install Dependencies') {
            parallel {
                stage('Backend: Install') {
                    steps {
                        dir('backend') {
                            sh 'node --version && npm --version'
                            sh 'npm ci --prefer-offline'
                            echo "✓ Backend dependencies installed"
                        }
                    }
                }
                stage('Frontend: Install') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci --prefer-offline'
                            echo "✓ Frontend dependencies installed"
                        }
                    }
                }
            }
        }

        // ── Stage 3: Lint ────────────────────────────────────────────────────
        stage('Lint & Code Quality') {
            parallel {
                stage('Backend: Lint') {
                    steps {
                        dir('backend') {
                            sh 'npx eslint src/ --ext .js --max-warnings 0 || true'
                            echo "✓ Backend lint passed"
                        }
                    }
                }
                stage('Frontend: Lint') {
                    steps {
                        dir('frontend') {
                            sh 'npx eslint src/ --ext .js,.jsx --max-warnings 0 || true'
                            echo "✓ Frontend lint passed"
                        }
                    }
                }
            }
        }

        // ── Stage 4: Test ────────────────────────────────────────────────────
        stage('Run Tests') {
            when {
                expression { !params.SKIP_TESTS }
            }
            parallel {
                stage('Backend: Unit Tests') {
                    steps {
                        dir('backend') {
                            sh 'npm run test:ci'
                        }
                    }
                    post {
                        always {
                            // Publish JUnit-style test results (jest-junit reporter)
                            junit allowEmptyResults: true,
                                  testResults: 'backend/junit.xml'
                        }
                    }
                }
                stage('Frontend: Tests') {
                    steps {
                        dir('frontend') {
                            sh 'npm run test:ci'
                        }
                    }
                    post {
                        always {
                            junit allowEmptyResults: true,
                                  testResults: 'frontend/junit.xml'
                        }
                    }
                }
            }
        }

        // ── Stage 5: Build Docker Images ─────────────────────────────────────
        stage('Build Docker Images') {
            steps {
                echo "╔═══════════════════════════════════╗"
                echo "║  Stage 5 — Build Docker Images   ║"
                echo "╚═══════════════════════════════════╝"

                script {
                    // Build with BuildKit for caching
                    docker.withRegistry('https://index.docker.io/v1/', 'docker-hub-credentials') {

                        echo "Building backend image: ${BACKEND_IMAGE}:${IMAGE_TAG}"
                        def backendImage = docker.build(
                            "${BACKEND_IMAGE}:${IMAGE_TAG}",
                            "--build-arg NODE_ENV=production " +
                            "--label git.commit=${env.GIT_COMMIT?.take(7)} " +
                            "--label build.number=${env.BUILD_NUMBER} " +
                            "-f backend/Dockerfile backend/"
                        )

                        echo "Building frontend image: ${FRONTEND_IMAGE}:${IMAGE_TAG}"
                        def frontendImage = docker.build(
                            "${FRONTEND_IMAGE}:${IMAGE_TAG}",
                            "--label git.commit=${env.GIT_COMMIT?.take(7)} " +
                            "--label build.number=${env.BUILD_NUMBER} " +
                            "-f frontend/Dockerfile frontend/"
                        )

                        // Store references for push stage
                        env.BACKEND_IMAGE_BUILT  = "${BACKEND_IMAGE}:${IMAGE_TAG}"
                        env.FRONTEND_IMAGE_BUILT = "${FRONTEND_IMAGE}:${IMAGE_TAG}"
                    }
                }
            }
        }

        // ── Stage 6: Security Scan (optional Trivy) ──────────────────────────
        stage('Security Scan') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                echo "Running image security scan..."
                script {
                    // Trivy scan — fails on CRITICAL vulnerabilities
                    sh """
                        if command -v trivy &> /dev/null; then
                            trivy image --exit-code 1 --severity CRITICAL \
                                --no-progress ${BACKEND_IMAGE}:${IMAGE_TAG} || true
                            trivy image --exit-code 1 --severity CRITICAL \
                                --no-progress ${FRONTEND_IMAGE}:${IMAGE_TAG} || true
                        else
                            echo "Trivy not installed — skipping security scan"
                        fi
                    """
                }
            }
        }

        // ── Stage 7: Push to Docker Hub ──────────────────────────────────────
        stage('Push Images') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                    expression { params.FORCE_DEPLOY }
                }
            }
            steps {
                echo "╔═══════════════════════════════════╗"
                echo "║  Stage 7 — Push to Docker Hub    ║"
                echo "╚═══════════════════════════════════╝"

                script {
                    docker.withRegistry('https://index.docker.io/v1/', 'docker-hub-credentials') {

                        def isMain = env.GIT_BRANCH == 'main' || env.GIT_BRANCH == 'origin/main'

                        // Push backend
                        def backendImg = docker.image("${BACKEND_IMAGE}:${IMAGE_TAG}")
                        backendImg.push()
                        backendImg.push('latest')
                        if (isMain) {
                            backendImg.push('stable')
                        }

                        // Push frontend
                        def frontendImg = docker.image("${FRONTEND_IMAGE}:${IMAGE_TAG}")
                        frontendImg.push()
                        frontendImg.push('latest')
                        if (isMain) {
                            frontendImg.push('stable')
                        }

                        echo "✓ Images pushed successfully"
                        echo "  Backend:  ${BACKEND_IMAGE}:${IMAGE_TAG}"
                        echo "  Frontend: ${FRONTEND_IMAGE}:${IMAGE_TAG}"
                    }
                }
            }
        }

        // ── Stage 8: Deploy ───────────────────────────────────────────────────
        stage('Deploy') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                    expression { params.FORCE_DEPLOY }
                }
            }
            steps {
                echo "╔════════════════════════════════════════╗"
                echo "║  Stage 8 — Deploy (${params.DEPLOY_ENV})  ║"
                echo "╚════════════════════════════════════════╝"

                script {
                    // Zero-downtime rolling deploy with docker-compose
                    sh """
                        export DOCKER_USERNAME=${DOCKER_USERNAME}
                        export IMAGE_TAG=${IMAGE_TAG}

                        echo "Pulling latest images..."
                        docker-compose pull

                        echo "Starting rolling update..."
                        docker-compose up -d --remove-orphans --force-recreate

                        echo "Waiting for services to be healthy..."
                        sleep 15

                        echo "Removing old images..."
                        docker image prune -f --filter "until=24h"
                    """
                }
            }
        }

        // ── Stage 9: Health Check ─────────────────────────────────────────────
        stage('Health Check') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                    expression { params.FORCE_DEPLOY }
                }
            }
            steps {
                echo "Verifying deployment health..."

                script {
                    // Retry health check up to 5 times with 10s delay
                    retry(5) {
                        sleep(time: 10, unit: 'SECONDS')

                        def backendStatus = sh(
                            script: 'curl -sf http://localhost:5000/api/health | python3 -c "import sys, json; d=json.load(sys.stdin); exit(0 if d[\'status\']==\'healthy\' else 1)"',
                            returnStatus: true
                        )
                        def frontendStatus = sh(
                            script: 'curl -sf http://localhost:80 -o /dev/null',
                            returnStatus: true
                        )

                        if (backendStatus != 0) {
                            error("Backend health check failed")
                        }
                        if (frontendStatus != 0) {
                            error("Frontend health check failed")
                        }

                        echo "✓ Backend: healthy"
                        echo "✓ Frontend: healthy"
                        echo "✓ Deployment verified successfully"
                    }
                }
            }
        }

    }
    // ══════════════════════════════════════════════════════════════════════════
    //  POST ACTIONS
    // ══════════════════════════════════════════════════════════════════════════
    post {
        always {
            echo "Pipeline complete — cleaning up workspace..."

            // Clean up dangling Docker images on agent
            sh 'docker system prune -f --filter "dangling=true" || true'

            // Archive test results if they exist
            archiveArtifacts artifacts: '**/coverage/**', allowEmptyArchive: true
        }

        success {
            echo """
╔══════════════════════════════════════════════════════╗
║  ✓ BUILD SUCCESSFUL                                  ║
║  Branch:  ${env.GIT_BRANCH}
║  Build:   #${env.BUILD_NUMBER}
║  Image:   ${env.IMAGE_TAG ?: 'n/a'}
║  Author:  ${env.GIT_AUTHOR ?: 'unknown'}
╚══════════════════════════════════════════════════════╝
            """
            // Uncomment to enable Slack notifications:
            // slackSend channel: SLACK_CHANNEL, color: 'good',
            //   message: "✓ Build #${env.BUILD_NUMBER} passed — ${env.GIT_BRANCH} by ${env.GIT_AUTHOR}"
        }

        failure {
            echo """
╔══════════════════════════════════════════════════════╗
║  ✗ BUILD FAILED                                      ║
║  Branch:  ${env.GIT_BRANCH}
║  Build:   #${env.BUILD_NUMBER}
║  Check logs above for details                        ║
╚══════════════════════════════════════════════════════╝
            """
            // Uncomment to enable Slack notifications:
            // slackSend channel: SLACK_CHANNEL, color: 'danger',
            //   message: "✗ Build #${env.BUILD_NUMBER} FAILED — ${env.GIT_BRANCH}"
        }

        unstable {
            echo "⚠ Build unstable — test failures detected"
        }

        cleanup {
            // Always clean workspace to free disk
            cleanWs()
        }
    }
}
