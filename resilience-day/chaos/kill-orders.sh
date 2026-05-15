#!/bin/sh
# Experiment 1: kill orders-service mid-traffic
echo "Killing orders-service container..."
docker compose kill -s SIGKILL orders-service
sleep 3
echo "Restarting orders-service..."
docker compose up -d orders-service
