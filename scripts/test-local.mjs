// Local test harness — no network, no Vercel needed.
// Invokes each handler with mock req/res objects and asserts behaviour.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import health from "../api/health.js";
import time from "../api/time.js";
import quote from "../api/quote.js";
import hash from "../api/hash.js";
import { PAY_TO, USDC_BASE, NETWORK } from "../lib/x402.js";

function mockReq({ method = "GET", url = "/", headers = {}, query = {} } = {}) {
  return { method, url, headers, query };
}

function mockRes() {
  const res = { statusCode: 200, body: undefined, headers: {} };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    res.body = obj;
    return res;
  };
  res.setHeader = (k, v) => {
    res.headers[k] = v;
  };
  return res;
}

function assert402(res, path) {
  assert.strictEqual(res.statusCode, 402, `${path}: expected 402`);
  assert.strictEqual(res.body.x402Version, 2, `${path}: x402Version 2`);
  assert.strictEqual(res.body.error, "Payment required");
  assert.ok(Array.isArray(res.body.accepts) && res.body.accepts.length === 1);
  const a = res.body.accepts[0];
  assert.strictEqual(a.scheme, "exact");
  assert.strictEqual(a.network, NETWORK, "network must be eip155:8453");
  assert.strictEqual(a.asset, USDC_BASE, "asset must be USDC on Base");
  assert.strictEqual(a.payTo, PAY_TO, "payTo must be the payout wallet");
  assert.strictEqual(a.amount, "10000", "amount must be 10000 ($0.01 USDC)");
  assert.strictEqual(a.maxTimeoutSeconds, 60);
  assert.ok(a.resource.endsWith(path), `resource ends with ${path}`);
}

let passed = 0;
function ok(name) {
  passed++;
  console.log(`ok - ${name}`);
}

// 1. Health is free.
{
  const res = mockRes();
  await health(mockReq({ url: "/api/health" }), res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.status, "ok");
  ok("GET /api/health -> 200 free");
}

// 2. Paid endpoints return a valid 402 without payment.
for (const [name, fn, path, query] of [
  ["time", time, "/api/time", {}],
  ["quote", quote, "/api/quote", {}],
  ["hash", hash, "/api/hash", { text: "hello" }],
]) {
  const res = mockRes();
  await fn(
    mockReq({ url: path, headers: { host: "tinytools-api.vercel.app" }, query }),
    res
  );
  assert402(res, path);
  ok(`GET ${path} without X-PAYMENT -> 402 x402 v2`);
}

// 3. Hash without `text` but WITH payment -> 400 (validation runs after payment).
{
  const res = mockRes();
  await hash(
    mockReq({
      url: "/api/hash",
      headers: { host: "x", "x-payment": "dGVzdA==" },
      query: {},
    }),
    res
  );
  assert.strictEqual(res.statusCode, 400);
  ok("GET /api/hash with payment, no text -> 400");
}

// 4. Paid endpoints return real data with an X-PAYMENT header present.
{
  const res = mockRes();
  await time(
    mockReq({ url: "/api/time", headers: { "x-payment": "dGVzdA==" } }),
    res
  );
  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.body.utc && res.body.unix > 1700000000);
  ok("GET /api/time with X-PAYMENT -> 200 real data");
}
{
  const res = mockRes();
  await quote(
    mockReq({ url: "/api/quote", headers: { "X-PAYMENT": "dGVzdA==" } }),
    res
  );
  assert.strictEqual(res.statusCode, 200);
  assert.ok(res.body.quote && res.body.author);
  ok("GET /api/quote with X-PAYMENT (capitalised header) -> 200 real data");
}
{
  const res = mockRes();
  await hash(
    mockReq({
      url: "/api/hash?text=hello",
      headers: { "x-payment": "dGVzdA==" },
      query: { text: "hello" },
    }),
    res
  );
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(
    res.body.sha256,
    "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
    "SHA-256('hello') must match the known digest"
  );
  ok("GET /api/hash?text=hello with X-PAYMENT -> 200 correct SHA-256");
}

// 5. openapi.json is valid JSON and describes every route.
{
  const doc = JSON.parse(readFileSync(new URL("../public/openapi.json", import.meta.url), "utf8"));
  assert.strictEqual(doc.openapi, "3.0.3");
  for (const p of ["/api/time", "/api/quote", "/api/hash", "/api/health"]) {
    assert.ok(doc.paths[p], `openapi.json must describe ${p}`);
    assert.ok(doc.paths[p].get.responses["402"] || p === "/api/health", `${p} documents 402`);
  }
  ok("public/openapi.json parses and covers all routes");
}

console.log(`\nAll ${passed} checks passed.`);
