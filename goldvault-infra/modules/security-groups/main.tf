resource "aws_security_group" "backend" {
  name        = "${var.name}-backend-sg"
  description = "Security group for Spring Boot"
  vpc_id      = var.vpc_id

  ingress {
    description = "Spring Boot API"
    from_port   = var.backend_port
    to_port     = var.backend_port
    protocol    = "tcp"
    cidr_blocks = [var.allowed_api_cidr]
  }

  ingress {
    description = "SSH access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.name}-backend-sg"
  }
}

## DataBase Security Group
resource "aws_security_group" "database" {
  name        = "${var.name}-database-sg"
  description = "Security group for MySQL"
  vpc_id      = var.vpc_id

  ingress {
    description     = "MySQL from backend"
    from_port       = 3306
    to_port         = 3306
    protocol        = "tcp"
    security_groups = [aws_security_group.backend.id]
  }

  tags = {
    Name = "${var.name}-database-sg"
  }
}