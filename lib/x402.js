// Shared x402 helpers for TinyTools API.
//
// x402 v2, scheme "exact", USDC on Base mainnet — the format vAPI Call
// expects ("Call uses x402 v2 with the `exact` scheme on Base ... in the
// console", docs.vapinetwork.ai/products/overview). A request without a
// payment gets HTTP 402 with this body; the client then signs an EIP-3009
// USDC authorization and retries with the X-PAYMENT header.

export const PAY_TO = "0xa3d108d307f3fb4ae4ccbb34f162e185b98509c3";
export const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const NETWORK = "eip155:8453"; // Base mainnet
export const PRICE = "10000"; // $0.01 USDC (USDC has 6 decimals)
export const MAX_TIMEOUT_SECONDS = 60;

export function paymentChallenge(resource, description) {
  return {
    x402Version: 2,
    error: "Payment required",
    accepts: [
      {
        scheme: "exact",
        network: NETWORK,
        amount: PRICE,
        asset: USDC_BASE,
        payTo: PAY_TO,
        maxTimeoutSeconds: MAX_TIMEOUT_SECONDS,
        resource,
        description,
        mimeType: "application/json",
        extra: { name: "USD Coin", version: "2" },
      },
    ],
  };
}

// True when the request carries no X-PAYMENT header (any casing).
export function requiresPayment(req) {
  const headers = req.headers || {};
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === "x-payment") {
      const v = headers[key];
      if (typeof v === "string" && v.trim().length > 0) return false;
      if (Array.isArray(v) && v.length > 0 && String(v[0]).trim().length > 0)
        return false;
    }
  }
  return true;
}

// Send the 402 challenge for this route. `resource` is the absolute URL of
// the endpoint, built from the incoming Host header.
export function sendPaymentRequired(req, res, description) {
  const host = (req.headers && req.headers.host) || "tinytools-api.vercel.app";
  const path = req.url ? req.url.split("?")[0] : "/";
  const resource = `https://${host}${path}`;
  res.status(402).json(paymentChallenge(resource, description));
}

// Guard used by every paid endpoint. Returns true when the request may
// proceed (payment present); otherwise it already sent the 402.
export function checkPayment(req, res, description) {
  if (requiresPayment(req)) {
    sendPaymentRequired(req, res, description);
    return false;
  }
  return true;
}
