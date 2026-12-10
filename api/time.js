// GET /api/time — current UTC time. Paid: $0.01 USDC per call (x402).
import { checkPayment } from "../lib/x402.js";

export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (
    !checkPayment(req, res, "Current UTC time — $0.01 USDC per call")
  ) {
    return;
  }
  const now = new Date();
  res.status(200).json({
    utc: now.toISOString(),
    unix: Math.floor(now.getTime() / 1000),
    date: now.toISOString().slice(0, 10),
    time: now.toISOString().slice(11, 19),
    dayOfWeek: now.toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    }),
    timezone: "UTC",
  });
}
