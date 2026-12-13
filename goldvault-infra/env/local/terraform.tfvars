project_name = "goldvault"
environment  = "local"

region       = "ap-south-1"
aws_endpoint = "http://localhost:4566"

# VPC

vpc_cidr           = "10.0.0.0/16"
public_subnet_cidr = "10.0.1.0/24"

private_subnet_cidrs = [
  "10.0.2.0/24",
  "10.0.3.0/24"
]

availability_zones = [
  "ap-south-1a",
  "ap-south-1b"
]

# S3

frontend_bucket_name = "goldvault-local-frontend"

# EC2

ami_id        = "ami-ubuntu2404-amd64"
instance_type = "t3.micro"

backend_port = 9090

allowed_ssh_cidr = "0.0.0.0/0"
allowed_api_cidr = "0.0.0.0/0"

ssh_public_key_path = "~/.ssh/goldvault.pub"

# RDS

db_name           = "golddb"
db_username       = "goldadmin"
db_instance_class = "db.t3.micro"