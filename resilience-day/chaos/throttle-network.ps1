# Experiment 3 (Windows): simulate slow inventory via env (works without Linux tc/netem)
Write-Host "Setting CHAOS_LATENCY_MS=4000 on inventory-service..."
docker compose up -d --force-recreate `
  -e CHAOS_LATENCY_MS=4000 `
  inventory-service
Write-Host "Observe order latency P95 spike and timeouts in Grafana."
