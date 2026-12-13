pipeline {

    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        AWS_ENDPOINT_URL = 'http://localhost:4566'
        AWS_DEFAULT_REGION = 'ap-south-1'

        AWS_ACCESS_KEY = "test"
        AWS_SECRET_KEY = "test"

        S3_BUCKET = "goldvault-local-frontend"

        WEBSITE_URL = 'http://goldvault-local-frontend.s3-website-ap-south-1.localhost:4566'
    }

    stages {
        stage ('Checkout') {
            steps{
                checkout scm
            }
        }

        stage ('Verify Tools'){
            steps{
                bat "node --version"
                bat "npm --version"
                bat "aws --version"
            }
        }

        stage ('Install Dependencies'){
            steps{
                bat "npm ci"
            }
        }

        stage ('Build React App'){
            steps{
                bat "npm build"
            }
        }

        stage ('Verify S3 Bucket'){
            steps{
                bat '''aws s3api head-bucket --bucket %S3_BUCKET% --endpoint-url %AWS_ENDPOINT_URL%'''
            }
        }

        stage('Deploy to S3') {
            steps {
                bat '''
                    aws s3 sync dist s3://%S3_BUCKET% ^
                    --endpoint-url %AWS_ENDPOINT_URL% ^
                    --region %AWS_DEFAULT_REGION% ^
                    --delete
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                bat '''
                    aws s3 ls s3://%S3_BUCKET% ^
                    --endpoint-url %AWS_ENDPOINT_URL% ^
                    --recursive
                '''

                bat '''
                    curl.exe --fail --silent --show-error ^
                    "%WEBSITE_URL%/"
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