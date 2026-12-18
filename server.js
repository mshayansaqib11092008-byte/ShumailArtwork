import crypto from "node:crypto";
import { execFile } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { put as blobPut, list as blobList } from "@vercel/blob";
import express from "express";
import multer from "multer";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");
const PRODUCTS_FILE = path.join(PUBLIC_DIR, "data", "products.json");
const CATEGORIES_FILE = path.join(PUBLIC_DIR, "data", "categories.json");
const COVERS_FILE = path.join(PUBLIC_DIR, "data", "site-covers.json");
const ORDERS_FILE = path.join(PUBLIC_DIR, "data", "orders.json");
const UPLOADS_DIR = path.join(PUBLIC_DIR, "assets", "uploads");
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const MAX_VIDEO_RANGE_BYTES = 4 * 1024 * 1024; // 4 MB per 206 slice so proxies never hit 32 MB limits

const ADMIN_AUTH_FILE = path.join(__dirname, ".admin-auth.json");
const ADMIN_COOKIE_NAME = "studio_admin_session";
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");

/* ---- In-memory store + serialized atomic disk persistence ---- */
const blobStore = new Map();
const diskMtimes = new Map();
const writeQueues = new Map();
const chunkUploads = new Map();

const getJson = (key) => (blobStore.has(key) ? blobStore.get(key) : null);
const setJson = (key, val) => {
  blobStore.set(key, val);
};

const RUNTIME_DATA_DIR = path.join(os.tmpdir(), "shizz-studio-data");
const READ_ONLY_FS_CODES = new Set(["EROFS", "EACCES", "EPERM"]);

function getRedisConfig() {
  const url = String(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = String(process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!/^https:\/\/[a-z0-9.-]+/i.test(url) || !token) return null;
  return { url, token };
}

function getBlobToken() {
  const tok = String(process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  if (!tok || /\s/.test(tok)) return "";
  return tok;
}

function safeDiagMessage(err) {
  const raw = String(err?.message || "Unknown storage error")
    .replace(/vercel_blob_[a-zA-Z0-9_-]+/g, "[redacted]")
    .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]")
    .trim();
  return raw.slice(0, 220);
}

async function redisCommand(cmdArray) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cmdArray),
  });
  if (!res.ok) throw new Error(`Redis error (${res.status})`);
  const data = await res.json();
  return data?.result ?? null;
}

async function fetchBlobUrl(url, blobToken) {
  const sep = url.includes("?") ? "&" : "?";
  let res = await fetch(`${url}${sep}_cb=${Date.now()}`, { cache: "no-store" });
  if ((res.status === 401 || res.status === 403) && blobToken) {
    res = await fetch(`${url}${sep}_cb=${Date.now()}`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${blobToken}` },
    });
  }
  return res;
}

async function blobPutSmart(pathname, body, contentType, cacheControlMaxAge, blobToken) {
  const baseOpts = {
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
    token: blobToken,
  };
  if (typeof cacheControlMaxAge === "number" && cacheControlMaxAge >= 60) {
    baseOpts.cacheControlMaxAge = cacheControlMaxAge;
  }
  try {
    const res = await blobPut(pathname, body, { ...baseOpts, access: "public" });
    return { ...res, access: "public" };
  } catch (err) {
    const msg = String(err?.message || "");
    if (/private/i.test(msg)) {
      const res = await blobPut(pathname, body, { ...baseOpts, access: "private" });
      return { ...res, access: "private" };
    }
    throw err;
  }
}

async function cloudReadJson(key) {
  if (getRedisConfig()) {
    try {
      const raw = await redisCommand(["GET", `shizz:data:${key}`]);
      if (typeof raw === "string" && raw.length > 0) return JSON.parse(raw);
    } catch (e) {
      console.warn(`Redis read skipped for ${key}:`, e.message);
    }
  }
  const blobToken = getBlobToken();
  if (blobToken) {
    try {
      const pathname = `shizz-data/${key}`;
      const listed = await blobList({ prefix: pathname, limit: 5, token: blobToken });
      const exact = (listed.blobs || []).find((b) => b.pathname === pathname) || listed.blobs?.[0];
      if (exact?.url) {
        const res = await fetchBlobUrl(exact.url, blobToken);
        if (res.ok) return await res.json();
      }
    } catch (e) {
      console.warn(`Blob read skipped for ${key}:`, e.message);
    }
  }
  return null;
}

async function cloudWriteJson(key, val) {
  const serialized = JSON.stringify(val, null, 2);
  let persisted = false;
  if (getRedisConfig()) {
    await redisCommand(["SET", `shizz:data:${key}`, serialized]);
    persisted = true;
  }
  const blobToken = getBlobToken();
  if (blobToken) {
    await blobPutSmart(
      `shizz-data/${key}`,
      serialized,
      "application/json; charset=utf-8",
      60,
      blobToken
    );
    persisted = true;
  }
  return persisted;
}

async function isLocalDiskWritable() {
  try {
    await fs.mkdir(path.dirname(PRODUCTS_FILE), { recursive: true });
    const probe = path.join(path.dirname(PRODUCTS_FILE), `.probe_${process.pid}_${crypto.randomBytes(3).toString("hex")}`);
    await fs.writeFile(probe, "1", "utf8");
    await fs.unlink(probe);
    return true;
  } catch {
    return false;
  }
}

function getFallbackDataPath(filePath) {
  return path.join(RUNTIME_DATA_DIR, path.basename(filePath));
}

async function getFileMtimeMs(filePath) {
  try {
    const st = await fs.stat(filePath);
    return st.mtimeMs;
  } catch {
    return 0;
  }
}

async function readJsonPreferringFallback(filePath) {
  const key = path.basename(filePath);
  const fromCloud = await cloudReadJson(key);
  if (fromCloud !== null) {
    return { data: fromCloud, mtime: Date.now(), source: "cloud" };
  }
  const fbPath = getFallbackDataPath(filePath);
  const fbMtime = await getFileMtimeMs(fbPath);
  if (fbMtime) {
    try {
      const raw = await fs.readFile(fbPath, "utf8");
      return { data: JSON.parse(raw), mtime: fbMtime, source: fbPath };
    } catch {}
  }
  const mtime = await getFileMtimeMs(filePath);
  const raw = await fs.readFile(filePath, "utf8");
  return { data: JSON.parse(raw), mtime, source: filePath };
}

async function atomicWriteFile(targetPath, content, mode) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmp = `${targetPath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, content, mode ? { encoding: "utf8", mode } : "utf8");
  await fs.rename(tmp, targetPath);
  const st = await fs.stat(targetPath);
  return st.mtimeMs;
}

async function writeJsonAtomic(filePath, val, spaces = 2) {
  const key = path.basename(filePath);
  const prev = writeQueues.get(filePath) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      let cloudErr = null;
      try {
        await cloudWriteJson(key, val);
      } catch (e) {
        cloudErr = e;
        console.warn(`Cloud persistence warning for ${key}:`, e.message);
      }

      const content = JSON.stringify(val, null, spaces);
      try {
        const mtime = await atomicWriteFile(filePath, content);
        diskMtimes.set(filePath, mtime);
      } catch (err) {
        if (!READ_ONLY_FS_CODES.has(err?.code)) throw err;
        const fbPath = getFallbackDataPath(filePath);
        const mtime = await atomicWriteFile(fbPath, content);
        diskMtimes.set(filePath, mtime);
        if (cloudErr) throw cloudErr;
      }
    });
  writeQueues.set(filePath, next);
  await next;
}

/* ---- Admin auth (env ADMIN_PASSWORD or claimed scrypt hash) ---- */
const envPassword = () => String(process.env.ADMIN_PASSWORD || "").trim();

async function getSigningSecret() {
  const envSec = String(process.env.SESSION_SECRET || "").trim();
  if (envSec) return envSec;
  const envPw = envPassword();
  if (envPw) {
    return crypto.createHmac("sha256", "shizz-studio-session-key-v1").update(envPw).digest("hex");
  }
  const claimed = await loadClaimedAuth();
  if (claimed && claimed.hash) {
    return crypto.createHmac("sha256", "shizz-studio-session-key-v1").update(String(claimed.hash)).digest("hex");
  }
  return EPHEMERAL_SESSION_SECRET;
}

async function sign(payload) {
  const key = await getSigningSecret();
  return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

function safeEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

function hashAdminPassword(plain, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(plain), salt, 64).toString("hex");
  return { salt, hash };
}

function verifyScryptHash(plain, record) {
  if (!record || !record.salt || !record.hash) return false;
  const derived = crypto.scryptSync(String(plain || ""), record.salt, 64);
  const stored = Buffer.from(String(record.hash), "hex");
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

async function loadClaimedAuth() {
  const cached = getJson("admin-auth");
  if (cached && cached.salt && cached.hash) return cached;
  try {
    const { data: parsed } = await readJsonPreferringFallback(ADMIN_AUTH_FILE);
    if (parsed && parsed.salt && parsed.hash) {
      setJson("admin-auth", parsed);
      return parsed;
    }
  } catch {}
  return null;
}

async function saveClaimedAuth(record) {
  setJson("admin-auth", record);
  const content = JSON.stringify(record);
  try {
    await atomicWriteFile(ADMIN_AUTH_FILE, content, 0o600);
  } catch (e) {
    if (READ_ONLY_FS_CODES.has(e?.code)) {
      try {
        await atomicWriteFile(getFallbackDataPath(ADMIN_AUTH_FILE), content, 0o600);
        return;
      } catch {}
    }
    console.warn("Could not write .admin-auth.json to disk:", e.message);
  }
}

async function getAuthStatus() {
  if (envPassword()) return { configured: true, mode: "env", record: null };
  const record = await loadClaimedAuth();
  if (record) return { configured: true, mode: "claimed", record };
  return { configured: false, mode: "unclaimed", record: null };
}

async function checkPassword(p) {
  const envPw = envPassword();
  if (envPw) return safeEqual(p || "", envPw);
  const { record } = await getAuthStatus();
  if (!record) return false;
  return verifyScryptHash(p || "", record);
}

async function makeToken(hours = 12) {
  const exp = Date.now() + hours * 3600 * 1000;
  const payload = String(exp);
  return `${payload}.${await sign(payload)}`;
}

async function verifyToken(token) {
  if (!token || typeof token !== "string") return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  if (!safeEqual(sig, await sign(exp))) return false;
  return Number(exp) > Date.now();
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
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

function hasValidCookieCsrf(req) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return true;
  const xrw = String(req.headers["x-requested-with"] || "");
  if (xrw !== "XMLHttpRequest") return false;
  const candidates = new Set();
  for (const hVal of [req.headers["x-forwarded-host"], req.headers.host]) {
    if (!hVal) continue;
    for (const part of String(hVal).split(",")) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) candidates.add(cleaned);
    }
  }
  const sourceHeader = req.headers.origin || req.headers.referer;
  if (sourceHeader && candidates.size > 0) {
    try {
      const srcHost = new URL(sourceHeader).host.toLowerCase();
      if (!candidates.has(srcHost)) return false;
    } catch {
      return false;
    }
  }
  return true;
}

function isRequestHttps(req) {
  if (req?.secure) return true;
  const proto = String(req?.headers?.["x-forwarded-proto"] || "").toLowerCase();
  return proto.includes("https");
}

function setAdminSessionCookie(res, token, req) {
  const encoded = encodeURIComponent(token);
  const attrs = isRequestHttps(req)
    ? "Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=None; Partitioned"
    : "Path=/; Max-Age=43200; HttpOnly; SameSite=Lax";
  res.setHeader("Set-Cookie", `${ADMIN_COOKIE_NAME}=${encoded}; ${attrs}`);
}

function clearAdminSessionCookie(res, req) {
  const attrs = isRequestHttps(req)
    ? "Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned"
    : "Path=/; Max-Age=0; HttpOnly; SameSite=Lax";
  res.setHeader("Set-Cookie", `${ADMIN_COOKIE_NAME}=; ${attrs}`);
}

async function isAdmin(req) {
  const h = req.headers.authorization || "";
  const bearer = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (bearer && (await verifyToken(bearer))) return true;

  const cookies = parseCookies(req);
  const cookieToken = cookies[ADMIN_COOKIE_NAME] || "";
  if (cookieToken && (await verifyToken(cookieToken))) {
    return hasValidCookieCsrf(req);
  }
  return false;
}

const hasCloudStore = () => Boolean(getRedisConfig() || getBlobToken());

/* ---- Products helpers ---- */
async function loadProducts() {
  if (hasCloudStore()) {
    const cloud = await cloudReadJson("products.json");
    if (Array.isArray(cloud)) {
      setJson("products", cloud);
      return cloud;
    }
  }
  const fbMtime = await getFileMtimeMs(getFallbackDataPath(PRODUCTS_FILE));
  const mtime = fbMtime || (await getFileMtimeMs(PRODUCTS_FILE));
  const saved = getJson("products");
  if (Array.isArray(saved) && (!mtime || diskMtimes.get(PRODUCTS_FILE) === mtime)) {
    return saved;
  }
  try {
    const { data: parsed, mtime: usedMtime } = await readJsonPreferringFallback(PRODUCTS_FILE);
    if (Array.isArray(parsed)) {
      setJson("products", parsed);
      diskMtimes.set(PRODUCTS_FILE, usedMtime);
      return parsed;
    }
  } catch (e) {
    if (Array.isArray(saved)) return saved;
    console.warn("Failed to read products.json:", e.message);
  }
  return [];
}

async function saveProducts(list) {
  await writeJsonAtomic(PRODUCTS_FILE, list, 4);
  setJson("products", list);
}

/* ---- Categories & Site Covers helpers ---- */
const DEFAULT_COVERS = {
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

function sanitizeMediaRef(val) {
  const s = String(val ?? "").replace(/\\/g, "/").trim().slice(0, 2000);
  if (!s) return "";
  if (/^(javascript:|data:text|data:application|vbscript:)/i.test(s)) return "";
  if (s.startsWith("/") || s.startsWith("assets/") || /^https?:\/\//i.test(s)) return s;
  return "";
}

async function loadCategories() {
  if (hasCloudStore()) {
    const cloud = await cloudReadJson("categories.json");
    if (Array.isArray(cloud)) {
      setJson("categories", cloud);
      return cloud;
    }
  }
  const fbMtime = await getFileMtimeMs(getFallbackDataPath(CATEGORIES_FILE));
  const mtime = fbMtime || (await getFileMtimeMs(CATEGORIES_FILE));
  const saved = getJson("categories");
  if (Array.isArray(saved) && (!mtime || diskMtimes.get(CATEGORIES_FILE) === mtime)) {
    return saved;
  }
  try {
    const { data: parsed, mtime: usedMtime } = await readJsonPreferringFallback(CATEGORIES_FILE);
    if (Array.isArray(parsed)) {
      setJson("categories", parsed);
      diskMtimes.set(CATEGORIES_FILE, usedMtime);
      return parsed;
    }
  } catch (e) {
    if (Array.isArray(saved)) return saved;
    console.warn("Failed to read categories.json:", e.message);
  }
  return [];
}

async function saveCategories(list) {
  await writeJsonAtomic(CATEGORIES_FILE, list, 2);
  setJson("categories", list);
}

async function loadCovers() {
  if (hasCloudStore()) {
    const cloud = await cloudReadJson("site-covers.json");
    if (cloud && typeof cloud === "object") {
      const merged = { ...DEFAULT_COVERS, ...cloud };
      setJson("site-covers", merged);
      return merged;
    }
  }
  const fbMtime = await getFileMtimeMs(getFallbackDataPath(COVERS_FILE));
  const mtime = fbMtime || (await getFileMtimeMs(COVERS_FILE));
  const saved = getJson("site-covers");
  if (saved && typeof saved === "object" && (!mtime || diskMtimes.get(COVERS_FILE) === mtime)) {
    return { ...DEFAULT_COVERS, ...saved };
  }
  try {
    const { data: parsed, mtime: usedMtime } = await readJsonPreferringFallback(COVERS_FILE);
    if (parsed && typeof parsed === "object") {
      const merged = { ...DEFAULT_COVERS, ...parsed };
      setJson("site-covers", merged);
      diskMtimes.set(COVERS_FILE, usedMtime);
      return merged;
    }
  } catch (e) {
    if (saved && typeof saved === "object") return { ...DEFAULT_COVERS, ...saved };
    console.warn("Failed to read site-covers.json:", e.message);
  }
  return { ...DEFAULT_COVERS };
}

async function saveCovers(obj) {
  const merged = { ...DEFAULT_COVERS, ...obj };
  await writeJsonAtomic(COVERS_FILE, merged, 2);
  setJson("site-covers", merged);
  return merged;
}

async function loadOrders() {
  if (hasCloudStore()) {
    const cloud = await cloudReadJson("orders.json");
    if (Array.isArray(cloud)) {
      setJson("orders", cloud);
      return cloud;
    }
  }
  const fbMtime = await getFileMtimeMs(getFallbackDataPath(ORDERS_FILE));
  const mtime = fbMtime || (await getFileMtimeMs(ORDERS_FILE));
  const saved = getJson("orders");
  if (Array.isArray(saved) && (!mtime || diskMtimes.get(ORDERS_FILE) === mtime)) {
    return saved;
  }
  try {
    const { data: parsed, mtime: usedMtime } = await readJsonPreferringFallback(ORDERS_FILE);
    if (Array.isArray(parsed)) {
      setJson("orders", parsed);
      diskMtimes.set(ORDERS_FILE, usedMtime);
      return parsed;
    }
  } catch {}
  return Array.isArray(saved) ? saved : [];
}

async function saveOrders(list) {
  await writeJsonAtomic(ORDERS_FILE, list, 2);
  setJson("orders", list);
}

function slugify(text) {
  const t = String(text)
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
  return t || "item-" + Date.now();
}

const cleanProduct = (b, old = {}) => {
  const features = Array.isArray(b.features)
    ? b.features
    : String(b.features || "").split("\n");
  const inputImages = Array.isArray(b.images)
    ? b.images
    : typeof b.images === "string"
      ? b.images.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
      : old.images || [];
  const rawMain = sanitizeMediaRef(b.image);
  const combined = [...(rawMain ? [rawMain] : []), ...inputImages]
    .map((i) => sanitizeMediaRef(i))
    .filter(Boolean);
  const seen = new Set();
  const uniqueImages = [];
  for (const img of combined) {
    const norm = img.replace(/^\/+/, "");
    if (!seen.has(norm)) {
      seen.add(norm);
      uniqueImages.push(img);
    }
  }
  if (uniqueImages.length === 0) {
    uniqueImages.push(sanitizeMediaRef(old.image) || "/assets/images/hero.png");
  }

  const rawVideo = b.video !== undefined ? b.video : old.video;
  const safeVideo = sanitizeMediaRef(rawVideo);

  return {
    id: old.id,
    categoryId: String(b.categoryId || old.categoryId || "").trim().slice(0, 80),
    name: String(b.name || "").trim().slice(0, 160),
    tagline: String(b.tagline || "").trim().slice(0, 240),
    description: String(b.description || "").trim().slice(0, 4000),
    price: Number(b.price) || 0,
    image: uniqueImages[0],
    images: uniqueImages,
    video: safeVideo,
    features: features.map((f) => String(f).trim().slice(0, 240)).filter(Boolean),
    isCustom: !!b.isCustom,
  };
};

const validateProduct = (p) =>
  !p.name
    ? "Product name is required."
    : !p.categoryId
      ? "Please select a category."
      : p.price <= 0
        ? "Please enter a valid price in PKR."
        : null;

/* ---- Media save helper (disk + memory fallback + web video optimization) ---- */
const ALLOWED_EXT = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  m4v: "video/mp4",
};
const VIDEO_EXTS = new Set(["mp4", "webm", "mov", "m4v"]);

async function optimizeVideoFile(inputPath, ext) {
  const workDir = os.tmpdir();
  const outPath = path.join(workDir, `shizz_opt_${crypto.randomBytes(6).toString("hex")}.mp4`);
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      ["-v", "error", "-show_entries", "stream=codec_type,codec_name", "-of", "json", inputPath],
      { timeout: 15000 }
    );
    const info = JSON.parse(stdout || "{}");
    const streams = Array.isArray(info.streams) ? info.streams : [];
    const vCodec = streams.find((s) => s.codec_type === "video")?.codec_name || "";
    const aCodec = streams.find((s) => s.codec_type === "audio")?.codec_name || "";

    const webVideoOk = ["h264", "vp8", "vp9", "av1"].includes(vCodec);
    const webAudioOk = !aCodec || ["aac", "mp3", "opus", "vorbis"].includes(aCodec);

    if ((ext === "mp4" || ext === "m4v") && webVideoOk && webAudioOk) {
      // Fast remux: moves moov atom to byte 0 so browser playback starts instantly
      await execFileAsync(
        "ffmpeg",
        ["-y", "-i", inputPath, "-movflags", "+faststart", "-c", "copy", outPath],
        { timeout: 60000 }
      );
      return { filePath: outPath, ext: "mp4", cleanup: true };
    }

    if (ext === "webm" && webVideoOk && webAudioOk) {
      return { filePath: inputPath, ext: "webm", cleanup: false };
    }

    // Transcode .mov / HEVC / incompatible codecs to universal H.264 + AAC faststart MP4
    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-i",
        inputPath,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        outPath,
      ],
      { timeout: 180000 }
    );
    return { filePath: outPath, ext: "mp4", cleanup: true };
  } catch (e) {
    console.warn("Video optimization skipped (using original):", e.message);
    try {
      await fs.unlink(outPath);
    } catch {}
    return { filePath: inputPath, ext, cleanup: false };
  }
}

async function persistMediaFile(originalName, source, { isFilePath = false } = {}) {
  const rawExt = (String(originalName).split(".").pop() || "").toLowerCase();
  if (!ALLOWED_EXT[rawExt]) {
    throw new Error(`File type not allowed: ${originalName}`);
  }
  const base = String(originalName)
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40);

  let finalExt = rawExt;
  let sourcePath = isFilePath ? source : null;
  let tempInputPath = null;
  let optimizedCleanupPath = null;

  try {
    if (VIDEO_EXTS.has(rawExt)) {
      if (!sourcePath) {
        tempInputPath = path.join(os.tmpdir(), `shizz_in_${crypto.randomBytes(6).toString("hex")}.${rawExt}`);
        await fs.writeFile(tempInputPath, source);
        sourcePath = tempInputPath;
      }
      const opt = await optimizeVideoFile(sourcePath, rawExt);
      finalExt = opt.ext;
      if (opt.cleanup) optimizedCleanupPath = opt.filePath;
      sourcePath = opt.filePath;
    }

    const key = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}${base ? "_" + base : ""}.${finalExt}`;

    try {
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      const destPath = path.join(UPLOADS_DIR, key);
      if (sourcePath) {
        await fs.copyFile(sourcePath, destPath);
      } else {
        await fs.writeFile(destPath, source);
      }
      return "/assets/uploads/" + key;
    } catch (e) {
      const buf = sourcePath ? await fs.readFile(sourcePath) : source;
      const blobToken = getBlobToken();
      if (blobToken) {
        try {
          const uploaded = await blobPutSmart(
            `shizz-media/${key}`,
            buf,
            ALLOWED_EXT[finalExt] || "application/octet-stream",
            31536000,
            blobToken
          );
          if (uploaded?.access === "private") {
            return "/media/" + key;
          }
          if (uploaded?.url) return uploaded.url;
        } catch (blobErr) {
          console.warn("Vercel Blob media upload failed:", blobErr.message);
        }
      }
      if (getRedisConfig() && buf.length <= 2 * 1024 * 1024) {
        try {
          await redisCommand([
            "SET",
            `shizz:media:${key}`,
            JSON.stringify({ contentType: ALLOWED_EXT[finalExt], b64: buf.toString("base64") }),
          ]);
          return "/media/" + key;
        } catch (redisErr) {
          console.warn("Redis media upload failed:", redisErr.message);
        }
      }
      console.warn("Disk upload fallback to tmp/memory:", e.message);
      blobStore.set("media/" + key, {
        data: buf,
        contentType: ALLOWED_EXT[finalExt],
      });
      try {
        const tmpMediaDir = path.join(os.tmpdir(), "shizz-studio-media");
        await fs.mkdir(tmpMediaDir, { recursive: true });
        await fs.writeFile(path.join(tmpMediaDir, key), buf);
      } catch {}
      return "/media/" + key;
    }
  } finally {
    if (tempInputPath) {
      fs.unlink(tempInputPath).catch(() => {});
    }
    if (optimizedCleanupPath) {
      fs.unlink(optimizedCleanupPath).catch(() => {});
    }
  }
}

/* ---- Express App ---- */
function noStore(res) {
  res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Surrogate-Control", "no-store");
  res.removeHeader("ETag");
  return res;
}

const app = express();
app.set("trust proxy", 1);
app.set("etag", false);
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Static header rules: revalidate CSS/JS immediately, cache media assets, never cache API/data
app.use("/assets", (req, res, next) => {
  if (/\.(css|js|mjs)$/i.test(req.path)) {
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  } else {
    res.setHeader("Cache-Control", "public, max-age=3600, must-revalidate");
  }
  next();
});
app.use("/js", (req, res, next) => {
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  next();
});
app.use(["/api", "/data"], (req, res, next) => {
  noStore(res);
  next();
});
app.use("/admin", (req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate, max-age=0");
  next();
});

/* ---- API: Auth Status, Session, First-Run Setup & Login ---- */
let authSetupLock = false;

app.get("/api/auth/status", async (req, res) => {
  const st = await getAuthStatus();
  return noStore(res).json({
    configured: st.configured,
    mode: st.mode,
  });
});

app.get("/api/auth/session", async (req, res) => {
  const cookies = parseCookies(req);
  const bearer = (req.headers.authorization || "").startsWith("Bearer ")
    ? (req.headers.authorization || "").slice(7).trim()
    : "";
  const cookieToken = cookies[ADMIN_COOKIE_NAME] || "";
  const authenticated =
    (bearer && (await verifyToken(bearer))) ||
    (cookieToken && (await verifyToken(cookieToken)));
  if (!authenticated) {
    return noStore(res).json({ authenticated: false });
  }
  const freshToken = await makeToken();
  return noStore(res).json({ authenticated: true, token: freshToken });
});

app.get("/api/admin/storage-status", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  if (getBlobToken()) return noStore(res).json({ persistent: true, mode: "vercel-blob" });
  if (getRedisConfig()) return noStore(res).json({ persistent: true, mode: "redis" });
  const writable = await isLocalDiskWritable();
  if (writable) return noStore(res).json({ persistent: true, mode: "disk" });
  return noStore(res).json({ persistent: false, mode: "ephemeral-tmp" });
});

app.post("/api/auth/setup", async (req, res) => {
  if (authSetupLock) {
    return noStore(res.status(409)).json({ error: "Setup already in progress." });
  }
  authSetupLock = true;
  try {
    const st = await getAuthStatus();
    if (st.configured) {
      return noStore(res.status(403)).json({ error: "Admin password is already configured." });
    }
    const pw = String(req.body?.password || "");
    if (pw.length < 8 || pw.length > 128) {
      return noStore(res.status(400)).json({ error: "Password must be between 8 and 128 characters." });
    }
    const record = hashAdminPassword(pw);
    await saveClaimedAuth(record);
    const token = await makeToken();
    setAdminSessionCookie(res, token, req);
    return noStore(res.status(201)).json({
      token,
      configured: true,
      mode: "claimed",
    });
  } finally {
    authSetupLock = false;
  }
});

app.post("/api/login", async (req, res) => {
  await new Promise((r) => setTimeout(r, 400));
  const st = await getAuthStatus();
  if (!st.configured) {
    return noStore(res.status(428)).json({
      error: "Admin password is not configured yet. Refresh to complete first-time setup.",
    });
  }
  if (!(await checkPassword(req.body?.password))) {
    return noStore(res.status(401)).json({ error: "Invalid password." });
  }
  const token = await makeToken();
  setAdminSessionCookie(res, token, req);
  return noStore(res).json({ token });
});

app.post("/api/logout", (req, res) => {
  clearAdminSessionCookie(res, req);
  return noStore(res).json({ ok: true });
});

app.all("/api/login", (req, res) => {
  noStore(res.status(405)).json({ error: "Method not allowed" });
});

/* ---- API: Products ---- */
app.get("/api/products", async (req, res) => {
  const list = await loadProducts();
  noStore(res).json(list);
});

app.get("/api/products/:id", async (req, res) => {
  const list = await loadProducts();
  const item = list.find((p) => p.id === req.params.id);
  if (!item) return noStore(res.status(404)).json({ error: "Not found" });
  return noStore(res).json(item);
});

app.post("/api/products", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  try {
    const list = await loadProducts();
    const p = cleanProduct(req.body || {});
    const err = validateProduct(p);
    if (err) return noStore(res.status(400)).json({ error: err });
    const base = slugify(p.name);
    let newId = base;
    let n = 1;
    while (list.some((x) => x.id === newId)) newId = `${base}-${n++}`;
    p.id = newId;
    await saveProducts([p, ...list]);
    return noStore(res.status(201)).json(p);
  } catch (e) {
    console.error("Failed to create product:", e);
    return noStore(res.status(500)).json({ error: `Failed to persist product changes (${safeDiagMessage(e)}).` });
  }
});

app.put("/api/products/:id", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  try {
    const list = await loadProducts();
    const i = list.findIndex((x) => x.id === req.params.id);
    if (i < 0) return noStore(res.status(404)).json({ error: "Not found" });
    const p = cleanProduct(req.body || {}, list[i]);
    const err = validateProduct(p);
    if (err) return noStore(res.status(400)).json({ error: err });
    list[i] = p;
    await saveProducts(list);
    return noStore(res).json(p);
  } catch (e) {
    console.error("Failed to update product:", e);
    return noStore(res.status(500)).json({ error: `Failed to persist product changes (${safeDiagMessage(e)}).` });
  }
});

app.delete("/api/products/:id", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  try {
    const list = await loadProducts();
    await saveProducts(list.filter((x) => x.id !== req.params.id));
    return noStore(res).json({ ok: true });
  } catch (e) {
    console.error("Failed to delete product:", e);
    return noStore(res.status(500)).json({ error: `Failed to persist product deletion (${safeDiagMessage(e)}).` });
  }
});

/* ---- API: Categories & Site Covers ---- */
app.get("/api/categories", async (req, res) => {
  const list = await loadCategories();
  noStore(res).json(list);
});

app.put("/api/categories/:id", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  try {
    const list = await loadCategories();
    const idx = list.findIndex((c) => c.id === req.params.id);
    if (idx < 0) return noStore(res.status(404)).json({ error: "Collection not found" });

    const img = sanitizeMediaRef(req.body?.image);
    if (!img) return noStore(res.status(400)).json({ error: "Please provide a valid cover image path or URL." });

    const updated = { ...list[idx], image: img };
    if (typeof req.body?.name === "string" && req.body.name.trim()) {
      updated.name = req.body.name.trim().slice(0, 120);
    }
    if (typeof req.body?.description === "string" && req.body.description.trim()) {
      updated.description = req.body.description.trim().slice(0, 400);
    }
    list[idx] = updated;
    await saveCategories(list);
    return noStore(res).json(updated);
  } catch (e) {
    console.error("Failed to update category:", e);
    return noStore(res.status(500)).json({ error: "Failed to persist collection cover." });
  }
});

app.get("/api/covers", async (req, res) => {
  const covers = await loadCovers();
  noStore(res).json(covers);
});

app.put("/api/covers", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  try {
    const current = await loadCovers();
    const next = { ...current };
    const body = req.body || {};
    for (const key of Object.keys(DEFAULT_COVERS)) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        const cleaned = sanitizeMediaRef(body[key]);
        if (!cleaned) {
          return noStore(res.status(400)).json({ error: `Invalid image URL for ${key}` });
        }
        next[key] = cleaned;
      }
    }
    const saved = await saveCovers(next);
    return noStore(res).json(saved);
  } catch (e) {
    console.error("Failed to update covers:", e);
    return noStore(res.status(500)).json({ error: "Failed to persist banner covers." });
  }
});

/* ---- API: Orders ---- */
const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered"];
const str = (v, max = 500) => String(v ?? "").trim().slice(0, max);

app.post("/api/orders", async (req, res) => {
  const data = req.body || {};
  const c = data.customer || {};
  const items = Array.isArray(data.items) ? data.items : [];
  if (!str(c.name) || !str(c.phone) || !str(c.city) || !str(c.address)) {
    return noStore(res.status(400)).json({ success: false, error: "Missing required customer fields" });
  }
  if (!items.length || items.length > 50) {
    return noStore(res.status(400)).json({ success: false, error: "Cart is empty" });
  }

  const cleanItems = items.map((i) => ({
    id: str(i.id, 100),
    name: str(i.name, 200),
    price: Math.max(0, Number(i.price) || 0),
    quantity: Math.max(1, Math.min(99, parseInt(i.quantity, 10) || 1)),
    image: sanitizeMediaRef(i.image),
  }));
  const orderId = "SB-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const order = {
    id: orderId,
    createdAt: new Date().toISOString(),
    status: "pending",
    customer: {
      name: str(c.name, 120),
      phone: str(c.phone, 40),
      city: str(c.city, 80),
      address: str(c.address, 400),
      notes: str(c.notes, 600),
    },
    items: cleanItems,
    total: cleanItems.reduce((t, i) => t + i.price * i.quantity, 0),
  };
  try {
    const orders = await loadOrders();
    orders.unshift(order);
    await saveOrders(orders);
    return noStore(res.status(201)).json({
      success: true,
      orderId,
      message: "Order placed successfully",
    });
  } catch (e) {
    console.error("Failed to persist order:", e);
    return noStore(res.status(500)).json({ success: false, error: "Failed to save order." });
  }
});

app.get("/api/orders", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  const orders = await loadOrders();
  orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return noStore(res).json(orders);
});

app.patch("/api/orders/:id", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) return noStore(res.status(400)).json({ error: "Invalid status" });
  const orders = await loadOrders();
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return noStore(res.status(404)).json({ error: "Not found" });
  order.status = status;
  await saveOrders(orders);
  return noStore(res).json(order);
});

app.delete("/api/orders/:id", async (req, res) => {
  if (!(await isAdmin(req))) return noStore(res.status(401)).json({ error: "Unauthorized" });
  const orders = await loadOrders();
  await saveOrders(orders.filter((o) => o.id !== req.params.id));
  return noStore(res).json({ ok: true });
});

/* ---- API: Media Upload (single & chunked to prevent 413 on large videos) ---- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 28 * 1024 * 1024 },
});

app.post(
  "/api/upload",
  async (req, res, next) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "Unauthorized" });
    next();
  },
  (req, res) => {
    upload.any()(req, res, async (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "File chunk too large." });
        }
        return res.status(400).json({ error: err.message || "Invalid upload" });
      }
      try {
        const files = req.files || [];
        if (!files.length && req.file) files.push(req.file);
        if (!files.length) return res.status(400).json({ error: "No files received" });

        const urls = [];
        for (const file of files) {
          const url = await persistMediaFile(file.originalname, file.buffer);
          urls.push(url);
        }

        return res.set("Cache-Control", "no-store").json({
          url: urls[0],
          urls,
        });
      } catch (e) {
        return res.status(400).json({ error: e.message || "Upload failed" });
      }
    });
  }
);

app.post("/api/upload/init", async (req, res) => {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Unauthorized" });
  const filename = String(req.body?.filename || "upload.mp4");
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (!ALLOWED_EXT[ext]) {
    return res.status(400).json({ error: `File type not allowed: ${filename}` });
  }
  const uploadId = crypto.randomBytes(12).toString("hex");
  const tempPath = path.join(os.tmpdir(), `shizz_chunk_${uploadId}.${ext}`);
  chunkUploads.set(uploadId, { filename, tempPath, received: 0, createdAt: Date.now() });
  // Prune stale chunk uploads older than 30 minutes
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [k, v] of chunkUploads.entries()) {
    if (v.createdAt < cutoff) {
      chunkUploads.delete(k);
      if (v.tempPath) fs.unlink(v.tempPath).catch(() => {});
    }
  }
  return res.set("Cache-Control", "no-store").json({ uploadId });
});

app.post(
  "/api/upload/chunk/:uploadId",
  async (req, res, next) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "Unauthorized" });
    next();
  },
  express.raw({ type: "application/octet-stream", limit: "10mb" }),
  async (req, res) => {
    const session = chunkUploads.get(req.params.uploadId);
    if (!session) return res.status(404).json({ error: "Upload session expired or not found" });
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: "Empty chunk" });
    }
    try {
      await fs.appendFile(session.tempPath, req.body);
      session.received += 1;
      return res.set("Cache-Control", "no-store").json({ ok: true, received: session.received });
    } catch (e) {
      return res.status(500).json({ error: "Failed to buffer upload chunk" });
    }
  }
);

app.post("/api/upload/finish/:uploadId", async (req, res) => {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Unauthorized" });
  const session = chunkUploads.get(req.params.uploadId);
  if (!session) return res.status(404).json({ error: "Upload session expired or not found" });
  chunkUploads.delete(req.params.uploadId);
  try {
    const url = await persistMediaFile(session.filename, session.tempPath, { isFilePath: true });
    return res.set("Cache-Control", "no-store").json({ url });
  } catch (e) {
    return res.status(400).json({ error: e.message || "Failed to finalize upload" });
  } finally {
    if (session.tempPath) fs.unlink(session.tempPath).catch(() => {});
  }
});

function parseByteRange(rangeHeader, totalSize, capBytes = MAX_VIDEO_RANGE_BYTES) {
  if (!rangeHeader || !rangeHeader.startsWith("bytes=")) return null;
  const spec = rangeHeader.slice(6).split(",")[0].trim();
  const dash = spec.indexOf("-");
  if (dash < 0) return { invalid: true };
  const rawStart = spec.slice(0, dash).trim();
  const rawEnd = spec.slice(dash + 1).trim();

  let start;
  let end;
  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? totalSize - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
    return { invalid: true };
  }
  end = Math.min(totalSize - 1, end);
  if (capBytes && end - start + 1 > capBytes) {
    end = Math.min(totalSize - 1, start + capBytes - 1);
  }
  return { start, end };
}

/* ---- Dedicated Range-capped streaming for uploaded videos ---- */
app.get("/assets/uploads/:filename", async (req, res, next) => {
  const filename = path.basename(req.params.filename || "");
  if (!filename || filename !== req.params.filename) return next();
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (!VIDEO_EXTS.has(ext)) return next();

  const filePath = path.join(UPLOADS_DIR, filename);
  let stat;
  try {
    stat = await fs.stat(filePath);
    if (!stat.isFile()) return next();
  } catch {
    return next();
  }

  const total = stat.size;
  const contentType = ALLOWED_EXT[ext] || "video/mp4";
  res.setHeader("Content-Type", contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "public, max-age=3600, must-revalidate");

  const parsed = parseByteRange(req.headers.range, total, MAX_VIDEO_RANGE_BYTES);
  if (parsed?.invalid) {
    res.setHeader("Content-Range", `bytes */${total}`);
    return res.status(416).end();
  }

  if (parsed) {
    const { start, end } = parsed;
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
    res.setHeader("Content-Length", String(end - start + 1));
    if (req.method === "HEAD") return res.end();
    const stream = fsSync.createReadStream(filePath, { start, end });
    stream.on("error", () => { if (!res.headersSent) res.status(500).end(); else res.destroy(); });
    return stream.pipe(res);
  }

  res.status(200);
  res.setHeader("Content-Length", String(total));
  if (req.method === "HEAD") return res.end();
  const stream = fsSync.createReadStream(filePath);
  stream.on("error", () => { if (!res.headersSent) res.status(500).end(); else res.destroy(); });
  return stream.pipe(res);
});

app.get("/media/:key", async (req, res) => {
  const key = path.basename(String(req.params.key || ""));
  if (!key || key !== req.params.key || key.includes("..")) return res.status(404).send("Not found");
  const ext = (key.split(".").pop() || "").toLowerCase();
  if (!ALLOWED_EXT[ext]) return res.status(404).send("Not found");

  let entry = blobStore.get("media/" + key);
  if (!entry) {
    const tmpMediaDir = path.resolve(os.tmpdir(), "shizz-studio-media");
    const candidate = path.resolve(tmpMediaDir, key);
    if (candidate.startsWith(tmpMediaDir + path.sep)) {
      try {
        const data = await fs.readFile(candidate);
        entry = { data, contentType: ALLOWED_EXT[ext] };
        blobStore.set("media/" + key, entry);
      } catch {}
    }
  }
  if (!entry && getRedisConfig()) {
    try {
      const raw = await redisCommand(["GET", `shizz:media:${key}`]);
      if (typeof raw === "string" && raw.length > 0) {
        const parsed = JSON.parse(raw);
        if (parsed?.b64) {
          entry = {
            data: Buffer.from(parsed.b64, "base64"),
            contentType: parsed.contentType || ALLOWED_EXT[ext],
          };
          blobStore.set("media/" + key, entry);
        }
      }
    } catch {}
  }
  if (!entry && getBlobToken()) {
    try {
      const blobToken = getBlobToken();
      const pathname = `shizz-media/${key}`;
      const listed = await blobList({ prefix: pathname, limit: 5, token: blobToken });
      const exact = (listed.blobs || []).find((b) => b.pathname === pathname) || listed.blobs?.[0];
      if (exact?.url) {
        const r = await fetchBlobUrl(exact.url, blobToken);
        if (r.ok) {
          const data = Buffer.from(await r.arrayBuffer());
          entry = { data, contentType: ALLOWED_EXT[ext] };
          blobStore.set("media/" + key, entry);
        }
      }
    } catch {}
  }
  if (!entry) return res.status(404).send("Not found");

  const total = entry.data.length;
  res.setHeader("Content-Type", entry.contentType || "application/octet-stream");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

  const parsed = parseByteRange(req.headers.range, total, MAX_VIDEO_RANGE_BYTES);
  if (parsed?.invalid) {
    res.setHeader("Content-Range", `bytes */${total}`);
    return res.status(416).end();
  }
  if (parsed) {
    const { start, end } = parsed;
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
    res.setHeader("Content-Length", String(end - start + 1));
    return res.send(entry.data.subarray(start, end + 1));
  }
  return res.send(entry.data);
});

/* ---- Vendor Three.js ES modules (zero external CDN dependency) ---- */
app.use(
  "/vendor/three",
  express.static(path.join(__dirname, "node_modules", "three"), {
    maxAge: "7d",
  })
);

/* ---- Unified Favicon ---- */
app.get("/favicon.ico", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "assets", "aistudio", "Iridescent_Wing_Emblem_on_Satin_White_10ac2792.png"));
});

/* ---- Static storefront (disable caching & 304 on /data/*.json) ---- */
app.use(
  "/data",
  express.static(path.join(PUBLIC_DIR, "data"), {
    etag: false,
    lastModified: false,
    cacheControl: false,
  })
);
app.use(express.static(PUBLIC_DIR));

app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, "404.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Shizz Bliss Studio server listening on http://${HOST}:${PORT}`);
});
