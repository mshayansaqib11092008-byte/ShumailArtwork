import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const store = () => getStore({ name: "shizz", consistency: "strong" });

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
const envPassword = () => String(process.env.ADMIN_PASSWORD || "").trim();
const secret = () => String(process.env.SESSION_SECRET || "").trim() || EPHEMERAL_SECRET;

const sign = (payload) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");

export function safeEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export function hashPassword(plain, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(plain), salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyScryptHash(plain, record) {
  if (!record || !record.salt || !record.hash) return false;
  const derived = crypto.scryptSync(String(plain || ""), record.salt, 64);
  const stored = Buffer.from(String(record.hash), "hex");
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

export async function getAuthMode() {
  if (envPassword()) return { configured: true, mode: "env" };
  try {
    const claimed = await store().get("admin-auth", { type: "json" });
    if (claimed && claimed.salt && claimed.hash) {
      return { configured: true, mode: "claimed", record: claimed };
    }
  } catch (e) {}
  return { configured: false, mode: "unclaimed", record: null };
}

export async function checkPassword(p) {
  const envPw = envPassword();
  if (envPw) return safeEqual(p || "", envPw);
  const { record } = await getAuthMode();
  if (!record) return false;
  return verifyScryptHash(p || "", record);
}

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
