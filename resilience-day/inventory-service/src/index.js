import express from "express";
import pino from "pino";
import pinoHttp from "pino-http";
import client from "prom-client";

const PORT = Number(process.env.PORT || 3002);
const CHAOS_ERROR_RATE = Number(process.env.CHAOS_ERROR_RATE || 0);
const CHAOS_LATENCY_MS = Number(process.env.CHAOS_LATENCY_MS || 0);
const CHAOS_FORCE_500 = process.env.CHAOS_FORCE_500 === "true";

const log = pino({ level: process.env.LOG_LEVEL || "info" });
const httpLog = pinoHttp({ logger: log });

client.collectDefaultMetrics({ register: client.register });
const reserveTotal = new client.Counter({
  name: "inventory_reserve_total",
  help: "Reserve attempts",
  labelNames: ["status"],
});
const stockGauge = new client.Gauge({
  name: "inventory_stock_available",
  help: "Units in stock",
  labelNames: ["sku"],
});

const stock = new Map([
  ["BOOK-101", 42],
  ["PEN-202", 200],
  ["LAPTOP-9", 8],
]);

for (const [sku, qty] of stock) stockGauge.set({ sku }, qty);

function maybeChaos() {
  if (CHAOS_FORCE_500) {
    log.warn("chaos: forced 500");
    return true;
  }
  if (CHAOS_ERROR_RATE > 0 && Math.random() < CHAOS_ERROR_RATE) {
    log.warn({ rate: CHAOS_ERROR_RATE }, "chaos: random 500");
    return true;
  }
  return false;
}

const app = express();
app.use(httpLog);
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok", service: "inventory" }));

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.get("/stock/:sku", (req, res) => {
  const sku = req.params.sku;
  const qty = stock.get(sku);
  if (qty === undefined) return res.status(404).json({ error: "SKU not found" });
  res.json({ sku, available: qty });
});

app.post("/reserve", async (req, res) => {
  const { sku = "BOOK-101", qty = 1 } = req.body || {};

  if (CHAOS_LATENCY_MS > 0) {
    await new Promise((r) => setTimeout(r, CHAOS_LATENCY_MS));
  }

  if (maybeChaos()) {
    reserveTotal.inc({ status: "chaos_500" });
    return res.status(500).json({ error: "Simulated inventory failure" });
  }

  const available = stock.get(sku);
  if (available === undefined) {
    reserveTotal.inc({ status: "not_found" });
    return res.status(404).json({ error: "SKU not found" });
  }
  if (available < qty) {
    reserveTotal.inc({ status: "insufficient" });
    return res.status(409).json({ error: "Insufficient stock", available });
  }

  const remaining = available - qty;
  stock.set(sku, remaining);
  stockGauge.set({ sku }, remaining);
  reserveTotal.inc({ status: "ok" });
  log.info({ sku, qty, remaining }, "reserved");
  res.json({ sku, reserved: qty, remaining });
});

app.listen(PORT, () => log.info({ port: PORT }, "inventory-service listening"));
