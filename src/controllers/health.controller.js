import { checkHealth } from "../services/health.service.js";

export async function health(_req, res) {
  const health = await checkHealth();
  const status = health.status === "ok" ? 200 : 503;
  res.status(status).json(health);
}
