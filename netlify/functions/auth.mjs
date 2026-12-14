import {
  json,
  getAuthMode,
  hashPassword,
  makeToken,
  store,
  parseCookies,
  verifyToken,
  ADMIN_COOKIE_NAME,
  setAdminSessionCookieHeader,
  clearAdminSessionCookieHeader,
} from "../lib/util.mjs";

export default async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET" && url.pathname.endsWith("/status")) {
    const st = await getAuthMode();
    return json({ configured: st.configured, mode: st.mode });
  }

  if (req.method === "GET" && url.pathname.endsWith("/session")) {
    const h = req.headers.get("authorization") || "";
    const bearer = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
    const cookies = parseCookies(req);
    const cookieToken = cookies[ADMIN_COOKIE_NAME] || "";
    const authenticated =
      (bearer && (await verifyToken(bearer))) ||
      (cookieToken && (await verifyToken(cookieToken)));
    return json({ authenticated: !!authenticated });
  }

  if (req.method === "POST" && url.pathname.endsWith("/setup")) {
    const st = await getAuthMode();
    if (st.configured) {
      return json({ error: "Admin password is already configured." }, 403);
    }
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const pw = String(body.password || "");
    if (pw.length < 8 || pw.length > 128) {
      return json({ error: "Choose an admin password between 8 and 128 characters." }, 400);
    }
    const record = hashPassword(pw);
    await store().setJSON("admin-auth", record);
    const token = await makeToken();
    return json(
      { token, configured: true, mode: "claimed" },
      201,
      { "Set-Cookie": setAdminSessionCookieHeader(token) }
    );
  }

  if (req.method === "POST" && url.pathname.endsWith("/logout")) {
    return json({ ok: true }, 200, { "Set-Cookie": clearAdminSessionCookieHeader() });
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = {
  path: ["/api/auth/status", "/api/auth/setup", "/api/auth/session", "/api/logout"],
};
