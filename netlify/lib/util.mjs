import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const store = () => getStore({ name: "shizz", consistency: "strong" });

export const ADMIN_COOKIE_NAME = "studio_admin_session";

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString("hex");
let cachedSecret = null;

const envPassword = () => String(process.env.ADMIN_PASSWORD || "").trim();

export async function getSigningSecret() {
  const envSec = String(process.env.SESSION_SECRET || "").trim();
  if (envSec) return envSec;
  const envPw = envPassword();
  if (envPw) {
    return crypto.createHmac("sha256", "shizz-studio-session-key-v1").update(envPw).digest("hex");
  }
  if (cachedSecret) return cachedSecret;
  try {
    const s = store();
    const saved = await s.get("session-secret", { type: "text" });
    if (saved && saved.trim().length >= 32) {
      cachedSecret = saved.trim();
      return cachedSecret;
    }
    const generated = crypto.randomBytes(32).toString("hex");
    await s.set("session-secret", generated);
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    return EPHEMERAL_FALLBACK;
  }
}

async function sign(payload) {
  const sec = await getSigningSecret();
  return crypto.createHmac("sha256", sec).update(payload).digest("base64url");
}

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

export async function makeToken(hours = 12) {
  const exp = Date.now() + hours * 3600 * 1000;
  const payload = String(exp);
  return `${payload}.${await sign(payload)}`;
}

export async function verifyToken(token) {
  if (!token || typeof token !== "string") return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  if (!safeEqual(sig, await sign(exp))) return false;
  return Number(exp) > Date.now();
}

export function parseCookies(req) {
  const raw = req.headers.get("cookie") || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function hasValidCookieCsrf(req) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return true;
  const xrw = String(req.headers.get("x-requested-with") || "");
  if (xrw !== "XMLHttpRequest") return false;
  const host = String(req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  const origin = req.headers.get("origin");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

export function setAdminSessionCookieHeader(token) {
  const encoded = encodeURIComponent(token);
  return `${ADMIN_COOKIE_NAME}=${encoded}; Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function clearAdminSessionCookieHeader() {
  return `${ADMIN_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export async function isAdmin(req) {
  const h = req.headers.get("authorization") || "";
  const bearer = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (bearer && (await verifyToken(bearer))) return true;

  const cookies = parseCookies(req);
  const cookieToken = cookies[ADMIN_COOKIE_NAME] || "";
  if (cookieToken && (await verifyToken(cookieToken))) {
    return hasValidCookieCsrf(req);
  }
  return false;
}

export const unauthorized = () => json({ error: "Unauthorized" }, 401);

export function sanitizeMediaRef(val) {
  const s = String(val ?? "").replace(/\\/g, "/").trim().slice(0, 2000);
  if (!s) return "";
  if (/^(javascript:|data:text|data:application|vbscript:)/i.test(s)) return "";
  if (s.startsWith("/") || s.startsWith("assets/") || /^https?:\/\//i.test(s)) return s;
  return "";
}

export const DEFAULT_COVERS = {
  homeDesktopHero: "/assets/aistudio/Gemini_Generated_Image_6xkonx6xkonx6xko_e11e4587.jpeg",
  homeMobileHero: "/assets/aistudio/Gemini_Generated_Image_nzmy4lnzmy4lnzmy__1__7d637c38.jpeg",
  resinArtDesktopBanner: "/assets/aistudio/Gemini_Generated_Image_8mf03h8mf03h8mf0_6ca93586.jpeg",
  resinArtMobileBanner: "/assets/aistudio/Gemini_Generated_Image_9uu5ct9uu5ct9uu5_0115c534.jpeg",
  scentedCandlesDesktopBanner: "/assets/aistudio/Gemini_Generated_Image_dtomb4dtomb4dtom_e744d628.jpeg",
  scentedCandlesMobileBanner: "/assets/aistudio/Gemini_Generated_Image_i9gubii9gubii9gu_0430c214.jpeg",
  vinylStickersDesktopBanner: "/assets/aistudio/Gemini_Generated_Image_53jioe53jioe53ji_9af138e6.jpeg",
  vinylStickersMobileBanner: "/assets/aistudio/Gemini_Generated_Image_r34modr34modr34m_8ee57650.jpeg",
  jewelryDesktopBanner: "/assets/aistudio/Gemini_Generated_Image_j0ubkzj0ubkzj0ub_59f8f28b.jpeg",
  jewelryMobileBanner: "/assets/aistudio/Gemini_Generated_Image_wa2jb6wa2jb6wa2j_fac91d27.jpeg",
};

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

export async function loadCategories(req) {
  const s = store();
  const saved = await s.get("categories", { type: "json" });
  if (Array.isArray(saved)) return saved;
  try {
    const r = await fetch(new URL("/data/categories.json", req.url));
    if (r.ok) return await r.json();
  } catch (e) {}
  return [];
}

export const saveCategories = (list) => store().setJSON("categories", list);

export async function loadCovers(req) {
  const s = store();
  const saved = await s.get("site-covers", { type: "json" });
  if (saved && typeof saved === "object") return { ...DEFAULT_COVERS, ...saved };
  try {
    const r = await fetch(new URL("/data/site-covers.json", req.url));
    if (r.ok) {
      const parsed = await r.json();
      if (parsed && typeof parsed === "object") return { ...DEFAULT_COVERS, ...parsed };
    }
  } catch (e) {}
  return { ...DEFAULT_COVERS };
}

export async function saveCovers(obj) {
  const merged = { ...DEFAULT_COVERS, ...obj };
  await store().setJSON("site-covers", merged);
  return merged;
}

export function slugify(text) {
  const t = String(text).normalize("NFKD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
  return t || "item-" + Date.now();
}
