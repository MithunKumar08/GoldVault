variable "name" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "backend_port" {
  type    = number
  default = 9090
}

variable "allowed_ssh_cidr" {
  type = string
}

variable "allowed_api_cidr" {
  type = string
}