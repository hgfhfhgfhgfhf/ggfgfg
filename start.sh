#!/bin/bash

echo "Starting Twitter Clone Application..."
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo "Please edit .env file with your configuration"
    echo "Then run this script again"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Error: Docker is not running"
    echo "Please start Docker Desktop and try again"
    exit 1
fi

# Start services
echo "Starting services with Docker Compose..."
docker-compose up --build

echo ""
echo "Application started!"
echo "Frontend: http://localhost:3000"
echo "Backend: http://localhost:5000"
echo ""
