#!/bin/sh
echo "Restoring hardened stack (retries, timeouts, circuit breaker)..."
docker compose up -d --force-recreate inventory-service orders-service
echo "Re-run load and compare Grafana panels to chaos run."
