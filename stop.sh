#!/bin/bash

echo "Stopping Twitter Clone Application..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Error: Docker is not running"
    exit 1
fi

# Stop services
echo "Stopping Docker Compose services..."
docker-compose down

echo ""
echo "Application stopped successfully!"
echo ""
echo "To remove all data (including database), run:"
echo "  docker-compose down -v"
echo ""
