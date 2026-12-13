pipeline {

    agent any

    tools {
        nodejs 'Node20' // Must match the exact Name in Manage Jenkins -> Tools
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        AWS_ENDPOINT_URL = 'http://host.docker.internal:4566'
        AWS_DEFAULT_REGION = 'ap-south-1'

        AWS_ACCESS_KEY_ID = 'test'
        AWS_SECRET_ACCESS_KEY = 'test'

        S3_BUCKET = 'goldvault-local-frontend'

        WEBSITE_HOST = 'goldvault-local-frontend.s3-website-ap-south-1.localhost'
        WEBSITE_URL = 'http://goldvault-local-frontend.s3-website-ap-south-1.localhost:4566'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Verify Tools') {
            steps {
                sh 'node --version'
                sh 'npm --version'
                sh 'aws --version'
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Build React App') {
            steps {
                sh 'npm run build'
            }
        }

        stage('Verify S3 Bucket') {
            steps {
                sh 'aws s3api head-bucket --bucket "$S3_BUCKET" --endpoint-url "$AWS_ENDPOINT_URL"'
            }
        }

        stage('Deploy to S3') {
            steps {
                sh '''
                    aws s3 sync dist "s3://$S3_BUCKET" \
                    --endpoint-url "$AWS_ENDPOINT_URL" \
                    --region "$AWS_DEFAULT_REGION" \
                    --delete
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh '''
                    aws s3 ls "s3://$S3_BUCKET" \
                    --endpoint-url "$AWS_ENDPOINT_URL" \
                    --recursive
                '''

                sh '''
                    curl --fail --silent --show-error \
                    -H "Host: $WEBSITE_HOST:4566" \
                    "$AWS_ENDPOINT_URL/"
                '''
            }
        }
    }

    post {
        success {
            echo 'Frontend deployed successfully!'
            echo "Website URL: ${env.WEBSITE_URL}"
        }

        failure {
            echo 'Frontend deployment failed!'
        }

        always {
            echo 'Frontend pipeline completed.'
        }
    }
}