# Incident Report — Resilience Day (Case 6)

**Services:** `orders-service` → calls → `inventory-service`  
**Proxy:** Nginx on `:8080`  
**Observability:** Prometheus `:9090`, Grafana `:3000` (admin/admin)

---

## Executive summary

On a sunny day, placing an order takes ~50ms. On a rainy day—container killed mid-request, inventory returning 500s, or 4s network delay—our **bare** stack pushed errors and hung requests to users. After adding **timeouts, retries with exponential backoff, and a circuit breaker**, the same chaos produced fast failures, fewer cascading errors, and visible recovery on Grafana.

---

## Experiment 1 — Kill `orders-service` mid-request

**Injection:** `docker compose kill -s SIGKILL orders-service` during load (`chaos/run-load.sh`).

**What broke:** Nginx returned `502 Bad Gateway` for every in-flight and new order. No graceful degradation.

**What we observed (Grafana):**
- Order success rate dropped to **0**
- Error counter spiked instantly
- Latency panel showed gaps (no histogram samples)

**What we fixed:** Container restart policy + circuit breaker on inventory side does not help here; **health checks and orchestrator restart** (`docker compose up -d orders-service`) restore service in ~5s. Client retries (3× backoff) absorb brief blips after restart.

**Why:** Process death is total failure—retries after restart recover transient user traffic without manual refresh.

---

## Experiment 2 — Inventory returns HTTP 500

**Injection:** `docker compose -f docker-compose.yml -f docker-compose.chaos.yml up -d` sets `CHAOS_FORCE_500=true` and `BARE_MODE=true` on orders.

### Before hardening (`BARE_MODE=true`)

**What broke:** Every order call forwarded the 500 to the client as **502** after a single attempt.

**Observed:**
- Error rate ≈ 100% of order attempts
- Inventory failure metric flat with `reason=error`
- P95 latency low (fail fast) but **no recovery** under sustained errors

### After hardening (default compose)

**Improvements active:**
1. **3s request timeout** — prevents hung sockets when inventory is slow/dead
2. **3 retries, exponential backoff** (200ms → 400ms → 800ms) — recovers transient 500s when chaos is intermittent
3. **Circuit breaker** (50% errors over 5 calls → open 10s) — fails fast with **503** instead of hammering a sick dependency

**Observed after:**
- Error rate drops after circuit opens (fail-fast path)
- `orders_circuit_breaker_open` panel hits **1**
- When chaos removed (`chaos/restore-hardened.sh`), half-open probes succeed and circuit closes

**Why:** Retries handle **transient** faults; circuit breaker protects **inventory** and **orders** threads during sustained outages.

---

## Experiment 3 — Network throttle (4s latency)

**Injection:** `CHAOS_LATENCY_MS=4000` on inventory (`chaos/throttle-network.sh`).

**What broke (bare):** Requests blocked until default timeouts; thread pool saturation risk under load.

**Observed:** P95 latency >> 4s; many `timeout` labels on `orders_inventory_failures_total`.

**After hardening:** 3s timeout + retries → bounded latency; failures categorized as `timeout` instead of hanging indefinitely; circuit opens under sustained slow responses.

**Why:** Timeouts convert unbounded waits into actionable errors; combined with breaker, the system stays responsive for other SKUs/paths.

---

## Resilience improvements (3+)

| # | Pattern | Implementation |
|---|---------|----------------|
| 1 | **Timeout** | `AbortController` @ 3s on inventory HTTP calls |
| 2 | **Retry + exponential backoff** | Up to 3 attempts, 200ms base |
| 3 | **Circuit breaker** | `opossum` — open after error threshold, half-open probe |
| 4 | *(bonus)* **Structured logging** | JSON logs via `pino` with `attempt`, `sku`, `reason` |
| 5 | *(bonus)* **Metrics** | Prometheus counters/histograms + Grafana dashboard |

---

## Dashboard panels (meaning)

1. **Order request rate** — success vs error throughput during chaos  
2. **P95 latency** — proves throttle/timeout behavior  
3. **Circuit breaker open** — shows protection kicking in  
4. **Inventory failures** — timeout vs error breakdown  
5. **Inventory reserve outcomes** — chaos_500 vs ok at dependency

---

## How to reproduce (video script)

```bash
docker compose up -d --build
# Terminal 1
sh chaos/run-load.sh
# Terminal 2 — Grafana http://localhost:3000
sh chaos/inject-500.sh    # watch errors + circuit
sh chaos/restore-hardened.sh
sh chaos/throttle-network.sh
```

---

## SLO sketch (stretch)

**SLO:** 99% of `POST /orders` complete in < 500ms (excluding chaos windows).  
**Error budget:** 0.1% monthly → ~43 minutes downtime/month. Defensible for a demo shop; production would tighten inventory SLO separately.

---

**Author:** [@jkpthunderbolts](https://github.com/jkpthunderbolts)
