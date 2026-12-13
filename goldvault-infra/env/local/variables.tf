variable "project_name" {
  type    = string
  default = "goldvault"
}

variable "environment" {
  type    = string
  default = "local"
}

variable "region" {
  type = string
}

variable "aws_endpoint" {
  type = string
}

variable "vpc_cidr" {
  type = string
}

variable "public_subnet_cidr" {
  type = string
}

variable "private_subnet_cidrs" {
  type = list(string)
}

variable "availability_zones" {
  type = list(string)
}

variable "frontend_bucket_name" {
  type = string
}

variable "ami_id" {
  type = string
}

variable "instance_type" {
  type = string
}

variable "backend_port" {
  type = number
}

variable "allowed_ssh_cidr" {
  type = string
}

variable "allowed_api_cidr" {
  type = string
}

variable "ssh_public_key_path" {
  type = string
}

variable "db_name" {
  type = string
}

variable "db_username" {
  type = string
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "db_instance_class" {
  type = string
}