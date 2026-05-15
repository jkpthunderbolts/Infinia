# Resilience Day — Microservices Chaos & Hardening

**Case 6 · DevOps** — Two Node.js services behind Nginx, with Prometheus metrics, Grafana dashboards, chaos scripts, and an incident-style writeup.

## Architecture

```
Client → Nginx :8080 → orders-service :3001 → inventory-service :3002
                ↓              ↓
           Prometheus ← scrape /metrics
                ↓
            Grafana :3000
```

## Quick start

**Prerequisites:** Docker Desktop

```bash
docker compose up -d --build
```

| URL | Purpose |
|-----|---------|
| http://localhost:8080/api/orders/orders | Create order (POST JSON `{"sku":"BOOK-101","qty":1}`) |
| http://localhost:3000 | Grafana (`admin` / `admin`) |
| http://localhost:9090 | Prometheus |

Import dashboard: **Resilience Day — Orders + Inventory** (auto-provisioned from `grafana/dashboards/resilience-dashboard.json`).

## Chaos experiments

```bash
# Terminal 1 — steady load
sh chaos/run-load.sh

# Terminal 2 — pick one
sh chaos/kill-orders.sh
sh chaos/inject-500.sh      # bare mode + inventory 500
sh chaos/restore-hardened.sh
sh chaos/throttle-network.sh
```

Windows throttle: `powershell -File chaos/throttle-network.ps1`

## Deliverables

- [x] Docker Compose stack with Nginx + 2 services  
- [x] Structured JSON logging (`pino`)  
- [x] Prometheus metrics + Grafana dashboard JSON  
- [x] 3 chaos injections documented  
- [x] 3+ resilience patterns (timeout, retry/backoff, circuit breaker)  
- [x] [INCIDENT.md](./INCIDENT.md) — post-mortem narrative  

## Repo layout

```
orders-service/     # Calls inventory, resilience logic
inventory-service/  # Stock + chaos hooks (500, latency)
nginx/              # Reverse proxy
prometheus/         # Scrape config
grafana/            # Dashboard + provisioning
chaos/              # Scripts
INCIDENT.md         # Before/after story
```

## Author

GitHub: [@jkpthunderbolts](https://github.com/jkpthunderbolts)

## License

MIT
