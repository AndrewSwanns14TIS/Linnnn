import * as authService from "../services/auth.service.js";
import { requireEmail, requirePassword, requireString } from "../utils/validators.js";

export async function register(req, res) {
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);
  const name = requireString(req.body?.name, "имя", { max: 100 });
  const result = await authService.register({ email, password, name });
  res.status(201).json(result);
}

export async function login(req, res) {
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);
  const result = await authService.login({ email, password });
  res.status(200).json(result);
}

export async function me(req, res) {
  res.status(200).json(await authService.getMe(req.user.id));
}
