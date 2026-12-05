import { json, checkPassword, makeToken } from "../lib/util.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  // small delay makes brute-forcing slower
  await new Promise((r) => setTimeout(r, 400));
  if (!checkPassword(body.password)) return json({ error: "Invalid password." }, 401);
  return json({ token: makeToken() });
};

export const config = { path: "/api/login" };
