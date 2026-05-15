#!/bin/sh
echo "Starting chaos: inventory returns 500, orders in BARE_MODE (no retries/circuit)..."
docker compose -f docker-compose.yml -f docker-compose.chaos.yml up -d --force-recreate inventory-service orders-service
echo "Run ./chaos/run-load.sh and open Grafana http://localhost:3000 (admin/admin)"
