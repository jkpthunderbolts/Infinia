import express from "express";
import pino from "pino";
import pinoHttp from "pino-http";
import client from "prom-client";
import CircuitBreaker from "opossum";
import { fetch, Agent } from "undici";

const PORT = Number(process.env.PORT || 3001);
const INVENTORY_URL = process.env.INVENTORY_URL || "http://inventory-service:3002";
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 3000);
const RETRY_ATTEMPTS = Number(process.env.RETRY_ATTEMPTS || 3);
const RETRY_BASE_MS = Number(process.env.RETRY_BASE_MS || 200);

const log = pino({ level: process.env.LOG_LEVEL || "info" });
const httpLog = pinoHttp({ logger: log });

client.collectDefaultMetrics({ register: client.register });
const ordersTotal = new client.Counter({
  name: "orders_requests_total",
  help: "Orders API requests",
  labelNames: ["route", "status"],
});
const orderLatency = new client.Histogram({
  name: "orders_request_duration_seconds",
  help: "Order handler duration",
  labelNames: ["route"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10],
});
const inventoryFailures = new client.Counter({
  name: "orders_inventory_failures_total",
  help: "Inventory call failures",
  labelNames: ["reason"],
});
const circuitState = new client.Gauge({
  name: "orders_circuit_breaker_open",
  help: "1 if circuit open",
});

const agent = new Agent({ connections: 20, pipelining: 1 });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function callInventory(sku, qty) {
  const url = `${INVENTORY_URL}/reserve`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let lastErr;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sku, qty }),
        signal: controller.signal,
        dispatcher: agent,
      });
      clearTimeout(timer);

      if (res.status >= 500) {
        throw new Error(`inventory ${res.status}`);
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "inventory rejected");
      return data;
    } catch (err) {
      lastErr = err;
      const reason = err.name === "AbortError" ? "timeout" : "error";
      inventoryFailures.inc({ reason });
      log.warn({ attempt, sku, reason, err: String(err) }, "inventory call failed");
      if (attempt < RETRY_ATTEMPTS) {
        await sleep(RETRY_BASE_MS * 2 ** (attempt - 1));
      }
    }
  }
  clearTimeout(timer);
  throw lastErr;
}

const breaker = new CircuitBreaker(callInventory, {
  timeout: REQUEST_TIMEOUT_MS + 500,
  errorThresholdPercentage: 50,
  resetTimeout: 10000,
  volumeThreshold: 5,
});

breaker.on("open", () => {
  circuitState.set(1);
  log.error("circuit breaker OPEN");
});
breaker.on("halfOpen", () => log.warn("circuit breaker HALF-OPEN"));
breaker.on("close", () => {
  circuitState.set(0);
  log.info("circuit breaker CLOSED");
});

const app = express();
app.use(httpLog);
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok", service: "orders" }));

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

async function bareCallInventory(sku, qty) {
  const res = await fetch(`${INVENTORY_URL}/reserve`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sku, qty }),
    dispatcher: agent,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `inventory ${res.status}`);
  return data;
}

app.post("/orders", async (req, res) => {
  const end = orderLatency.startTimer({ route: "create_order" });
  const { sku = "BOOK-101", qty = 1 } = req.body || {};
  const bare = process.env.BARE_MODE === "true";

  try {
    const stock = bare ? await bareCallInventory(sku, qty) : await breaker.fire(sku, qty);
    ordersTotal.inc({ route: "create_order", status: "success" });
    res.json({
      orderId: `ord_${Date.now()}`,
      sku,
      qty,
      inventory: stock,
    });
  } catch (err) {
    ordersTotal.inc({ route: "create_order", status: "error" });
    const open = breaker.opened;
    res.status(open ? 503 : 502).json({
      error: open ? "Inventory temporarily unavailable (circuit open)" : "Could not reserve inventory",
      detail: String(err.message || err),
    });
  } finally {
    end();
  }
});

app.listen(PORT, () => log.info({ port: PORT }, "orders-service listening"));
