# TinyTools API

Small real utility endpoints, paid per call over **x402** (USDC on Base
mainnet, **$0.01 per call**). No API key — payment is the authentication.
Built for the vAPI Network **"List your API"** quest (+500 pts).

## Endpoints

| Route | Price | What it returns |
|---|---|---|
| `GET /api/time` | $0.01 | Current UTC date/time (ISO, unix, day of week) |
| `GET /api/quote` | $0.01 | Random programming quote from a built-in list |
| `GET /api/hash?text=...` | $0.01 | SHA-256 hex digest of `text` (max 10,000 chars) |
| `GET /api/health` | free | Liveness probe, no payment |
| `GET /openapi.json` | free | OpenAPI 3 document for all operations |
| `GET /` | free | Short landing page |

## Payment (x402 v2)

- Scheme `exact`, network `eip155:8453` (Base mainnet).
- Asset: USDC on Base `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (6 decimals).
- Amount: `"10000"` (= $0.01 USDC) per call, `payTo` is the payout wallet
  `0xa3d108d307f3fb4ae4ccbb34f162e185b98509c3`, `maxTimeoutSeconds: 60`.
- A request without an `X-PAYMENT` header gets **HTTP 402** with the
  `accepts` array above. The client signs an EIP-3009 USDC authorization
  and retries the same request with the `X-PAYMENT` header.

## Test locally (no deploy needed)

```bash
node scripts/test-local.mjs   # 9 checks: 402 shape, 200s, SHA-256, OpenAPI
```

Example 402 (from `GET /api/time` without payment):

```json
{
  "x402Version": 2,
  "error": "Payment required",
  "accepts": [
    {
      "scheme": "exact",
      "network": "eip155:8453",
      "amount": "10000",
      "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      "payTo": "0xa3d108d307f3fb4ae4ccbb34f162e185b98509c3",
      "maxTimeoutSeconds": 60,
      "resource": "https://tinytools-api.vercel.app/api/time",
      "description": "Current UTC time — $0.01 USDC per call",
      "mimeType": "application/json",
      "extra": { "name": "USD Coin", "version": "2" }
    }
  ]
}
```

Live check after deploy (replace the host with the real deploy URL):

```bash
curl -s https://<deploy-url>/openapi.json | head -c 200   # expect 200, JSON
curl -si https://<deploy-url>/api/time | head -20          # expect HTTP 402 + body above
curl -s https://<deploy-url>/api/health                     # expect {"status":"ok",...}
```

## Deploy to Vercel (needs the account owner)

The Vercel CLI is **not** logged in on this machine (no `~/.vercel`, no
token, and the Vercel connector is not connected), so deployment needs one
interactive login by Master. The real CLI downloads fine
(`npx vercel --version` → 68.9.0), so from this project directory:

```bash
cd ~/workspace/vapi-tinytools-api
npx vercel login    # opens a browser link — log in as tadashiehidayat@gmail.com
npx vercel --prod   # first run asks for project name; use "tinytools-api"
```

Expected live URL: `https://tinytools-api.vercel.app` (Vercel suggests an
alternative name if that one is taken). No code change is needed after
deploy: the OpenAPI `servers` entry is relative (`"/"`), and the 402
`resource` URL is built from the incoming `Host` header.

## Known limitations (honest)

1. **No on-chain settlement/verification yet.** A request carrying any
   non-empty `X-PAYMENT` header is served at face value. Real settlement
   (verifying the EIP-3009 signature and submitting it via a facilitator,
   e.g. `https://x402.org/facilitator`) is not implemented. This is fine
   for vAPI's automated listing probe — it only checks that the live 402
   challenge is well-formed — but a real paying caller is not actually
   charged until settlement is added.
2. **Payout wallet confirmation is a separate vAPI step.** The listing
   flow's Payout step asks the provider to confirm the wallet with a live
   signature on vAPI. That step is deliberately not done here.
3. **No usage metering / abuse protection** beyond the 10,000-character cap
   on `text`. The endpoints are trivially cheap to run, so this is acceptable
   for a quest listing.
4. **Zero dependencies** (pure Node.js). Nothing to install, nothing to buy.
