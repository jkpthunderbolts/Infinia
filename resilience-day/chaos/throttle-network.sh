#!/bin/sh
# Experiment 3: add 4s latency to inventory (simulates network degradation)
docker compose -f docker-compose.yml -f docker-compose.latency.yml up -d --force-recreate inventory-service
echo "Inventory latency injected. Reset: docker compose up -d --force-recreate inventory-service"
