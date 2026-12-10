// GET /api/health — free liveness probe, no payment required.
export default function handler(req, res) {
  res.status(200).json({
    status: "ok",
    service: "tinytools-api",
    version: "1.0.0",
    time: new Date().toISOString(),
  });
}
