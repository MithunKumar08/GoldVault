# VPC

output "vpc_id" {
  value = module.vpc.vpc_id
}

# Subnets

output "public_subnet_id" {
  value = module.subnets.public_subnet_id
}

output "private_subnet_ids" {
  value = module.subnets.private_subnet_ids
}

# Internet Gateway

output "igw_id" {
  value = module.igw.igw_id
}

# Route Tables

output "public_route_table_id" {
  value = module.route_table.public_route_table_id
}

output "private_route_table_id" {
  value = module.route_table.private_route_table_id
}

# Security Groups

output "backend_security_group_id" {
  value = module.security_groups.backend_sg_id
}

output "database_security_group_id" {
  value = module.security_groups.database_sg_id
}

# S3

output "frontend_bucket" {
  value = module.s3.bucket_name
}

output "frontend_website_endpoint" {
  value = module.s3.website_endpoint
}

# EC2

output "backend_instance_id" {
  value = module.ec2.instance_id
}

output "backend_public_ip" {
  value = module.ec2.public_ip
}

output "backend_private_ip" {
  value = module.ec2.private_ip
}

# RDS

output "database_endpoint" {
  value = module.rds.db_endpoint
}

output "database_name" {
  value = module.rds.db_name
}

output "database_jdbc_url" {
  value = "jdbc:mysql://${module.rds.db_endpoint}/${module.rds.db_name}"
}