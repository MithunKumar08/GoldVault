locals {
  name = "${var.project_name}-${var.environment}"
}

# =====================================
# VPC
# =====================================

module "vpc" {
  source = "../../modules/vpc"

  name     = local.name
  vpc_cidr = var.vpc_cidr
}

# =====================================
# SUBNETS
# =====================================

module "subnets" {
  source = "../../modules/subnets"

  name                 = local.name
  vpc_id               = module.vpc.vpc_id
  public_subnet_cidr   = var.public_subnet_cidr
  private_subnet_cidrs = var.private_subnet_cidrs
  availability_zones   = var.availability_zones
}

# =====================================
# INTERNET GATEWAY
# =====================================

module "igw" {
  source = "../../modules/igw"

  name   = local.name
  vpc_id = module.vpc.vpc_id
}

# =====================================
# ROUTE TABLES
# =====================================

module "route_table" {
  source = "../../modules/route-table"

  name = local.name

  vpc_id             = module.vpc.vpc_id
  igw_id             = module.igw.igw_id
  public_subnet_id   = module.subnets.public_subnet_id
  private_subnet_ids = module.subnets.private_subnet_ids
}

# =====================================
# SECURITY GROUPS
# =====================================

module "security_groups" {
  source = "../../modules/security-groups"

  name   = local.name
  vpc_id = module.vpc.vpc_id

  backend_port     = var.backend_port
  allowed_ssh_cidr = var.allowed_ssh_cidr
  allowed_api_cidr = var.allowed_api_cidr
}

# =====================================
# S3 FRONTEND
# =====================================

module "s3" {
  source = "../../modules/s3"

  bucket_name = var.frontend_bucket_name
}

# =====================================
# EC2 BACKEND
# =====================================

module "ec2" {
  source = "../../modules/ec2"

  name          = local.name
  ami_id        = var.ami_id
  instance_type = var.instance_type

  subnet_id = module.subnets.public_subnet_id

  security_group_id = module.security_groups.backend_sg_id

  ssh_public_key = file(
    pathexpand(var.ssh_public_key_path)
  )
}

# =====================================
# RDS MYSQL
# =====================================

module "rds" {
  source = "../../modules/rds"

  name = local.name

  subnet_ids = module.subnets.private_subnet_ids

  security_group_id = module.security_groups.database_sg_id

  db_name        = var.db_name
  db_username    = var.db_username
  db_password    = var.db_password
  instance_class = var.db_instance_class
}