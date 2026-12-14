import {
  json,
  checkPassword,
  getAuthMode,
  makeToken,
  setAdminSessionCookieHeader,
} from "../lib/util.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  await new Promise((r) => setTimeout(r, 400));

  const status = await getAuthMode();
  if (!status.configured) {
    return json({ error: "Studio admin password is not configured yet. Please complete first-time setup." }, 428);
  }
  if (!(await checkPassword(body.password))) {
    return json({ error: "Invalid password." }, 401);
  }
  const token = await makeToken();
  return json({ token }, 200, { "Set-Cookie": setAdminSessionCookieHeader(token) });
};

export const config = { path: "/api/login" };
