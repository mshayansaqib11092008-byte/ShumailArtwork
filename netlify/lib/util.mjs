import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const store = () => getStore({ name: "shizz", consistency: "strong" });

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

/* ---- Admin auth: password lives in the ADMIN_PASSWORD env var; sessions are signed tokens ---- */
const password = () => process.env.ADMIN_PASSWORD || "Mssa_sssss"; // <- set ADMIN_PASSWORD in Netlify to override!
const secret = () => process.env.SESSION_SECRET || password() + "::shizz-session";

const sign = (payload) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export const checkPassword = (p) => safeEqual(p || "", password());

export function makeToken(hours = 12) {
  const exp = Date.now() + hours * 3600 * 1000;
  const payload = String(exp);
  return `${payload}.${sign(payload)}`;
}

export function isAdmin(req) {
  const h = req.headers.get("authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  if (!safeEqual(sig, sign(exp))) return false;
  return Number(exp) > Date.now();
}

export const unauthorized = () => json({ error: "Unauthorized" }, 401);

/* ---- Products: bundled data/products.json is the seed until the admin edits something ---- */
export async function loadProducts(req) {
  const s = store();
  const saved = await s.get("products", { type: "json" });
  if (Array.isArray(saved)) return saved;
  try {
    const r = await fetch(new URL("/data/products.json", req.url));
    if (r.ok) return await r.json();
  } catch (e) {}
  return [];
}

export const saveProducts = (list) => store().setJSON("products", list);

export function slugify(text) {
  const t = String(text).normalize("NFKD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
  return t || "item-" + Date.now();
}
