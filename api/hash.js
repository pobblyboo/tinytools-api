// GET /api/hash?text=... — SHA-256 of the given text. Paid: $0.01 USDC per call (x402).
import { createHash } from "node:crypto";
import { checkPayment } from "../lib/x402.js";

const MAX_TEXT_LENGTH = 10000;

export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  // Payment is checked before input validation, so an unpaid probe always
  // gets the 402 challenge (this is what vAPI's automated probe expects).
  if (
    !checkPayment(req, res, "SHA-256 hash of your text — $0.01 USDC per call")
  ) {
    return;
  }
  const text = req.query && req.query.text;
  if (typeof text !== "string" || text.length === 0) {
    return res
      .status(400)
      .json({ error: "Query parameter 'text' is required, e.g. /api/hash?text=hello" });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({
      error: `'text' must be at most ${MAX_TEXT_LENGTH} characters`,
    });
  }
  const sha256 = createHash("sha256").update(text, "utf8").digest("hex");
  res.status(200).json({ text, sha256, algorithm: "SHA-256" });
}
