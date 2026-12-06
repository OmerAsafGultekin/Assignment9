import { request } from "./request.js";

export async function login(email, password, signal) {
  return request("/api/auth/login", {
    method: "POST",
    body: { email, password },
    signal,
  });
}

export async function register(email, password, signal) {
  return request("/api/auth/register", {
    method: "POST",
    body: { email, password },
    signal,
  });
}

export async function getMe(signal) {
  return request("/api/me", { signal });
}
