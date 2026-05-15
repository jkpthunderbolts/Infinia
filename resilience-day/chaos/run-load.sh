#!/bin/sh
# Generate steady traffic through nginx while you run chaos experiments
BASE="${BASE:-http://localhost:8080}"
echo "Sending orders to $BASE/api/orders/orders ..."
while true; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -X POST "$BASE/api/orders/orders" \
    -H "content-type: application/json" \
    -d '{"sku":"BOOK-101","qty":1}' || echo "000"
  sleep 0.3
done
