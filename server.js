import crypto from "node:crypto";
import { execFile } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import express from "express";
import multer from "multer";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");
const PRODUCTS_FILE = path.join(PUBLIC_DIR, "data", "products.json");
const UPLOADS_DIR = path.join(PUBLIC_DIR, "assets", "uploads");
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const MAX_VIDEO_RANGE_BYTES = 4 * 1024 * 1024; // 4 MB per 206 slice so proxies never hit 32 MB limits

/* ---- In-memory store + disk persistence ---- */
const blobStore = new Map();
const chunkUploads = new Map();

const getJson = (key) => (blobStore.has(key) ? blobStore.get(key) : null);
const setJson = (key, val) => {
  blobStore.set(key, val);
};

/* ---- Admin auth ---- */
const password = () => process.env.ADMIN_PASSWORD || "Mssa_sssss";
const secret = () => process.env.SESSION_SECRET || password() + "::shizz-session";
const sign = (payload) =>
  crypto.createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const checkPassword = (p) => safeEqual(p || "", password());

function makeToken(hours = 12) {
  const exp = Date.now() + hours * 3600 * 1000;
  const payload = String(exp);
  return `${payload}.${sign(payload)}`;
}

function isAdmin(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  if (!safeEqual(sig, sign(exp))) return false;
  return Number(exp) > Date.now();
}

/* ---- Products helpers ---- */
async function loadProducts() {
  const saved = getJson("products");
  if (Array.isArray(saved)) return saved;
  try {
    const raw = await fs.readFile(PRODUCTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      setJson("products", parsed);
      return parsed;
    }
  } catch (e) {
    console.warn("Failed to read seed products.json:", e.message);
  }
  return [];
}

async function saveProducts(list) {
  setJson("products", list);
  try {
    await fs.mkdir(path.dirname(PRODUCTS_FILE), { recursive: true });
    await fs.writeFile(PRODUCTS_FILE, JSON.stringify(list, null, 4), "utf8");
  } catch (e) {
    console.warn("Could not write products.json to disk:", e.message);
  }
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
  const rawMain = String(b.image || "").trim();
  const combined = [...(rawMain ? [rawMain] : []), ...inputImages]
    .map((i) => String(i).trim())
    .filter(Boolean);
  const uniqueImages = Array.from(new Set(combined));
  if (uniqueImages.length === 0) {
    uniqueImages.push(old.image || "/assets/images/hero.png");
  }

  return {
    id: old.id,
    categoryId: String(b.categoryId || old.categoryId || "").trim(),
    name: String(b.name || "").trim(),
    tagline: String(b.tagline || "").trim(),
    description: String(b.description || "").trim(),
    price: Number(b.price) || 0,
    image: uniqueImages[0],
    images: uniqueImages,
    video: String(b.video ?? old.video ?? "").trim(),
    features: features.map((f) => String(f).trim()).filter(Boolean),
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
      console.warn("Disk upload fallback to memory:", e.message);
      const buf = sourcePath ? await fs.readFile(sourcePath) : source;
      blobStore.set("media/" + key, {
        data: buf,
        contentType: ALLOWED_EXT[finalExt],
      });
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
const app = express();
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Static header rules matching netlify.toml
app.use("/assets", (req, res, next) => {
  res.setHeader("Cache-Control", "public, max-age=3600, must-revalidate");
  next();
});
app.use("/data", (req, res, next) => {
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  next();
});
app.use("/admin", (req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
});

/* ---- API: Login ---- */
app.post("/api/login", async (req, res) => {
  await new Promise((r) => setTimeout(r, 400));
  if (!checkPassword(req.body?.password)) {
    return res.status(401).set("Cache-Control", "no-store").json({ error: "Invalid password." });
  }
  return res.set("Cache-Control", "no-store").json({ token: makeToken() });
});

app.all("/api/login", (req, res) => {
  res.status(405).set("Cache-Control", "no-store").json({ error: "Method not allowed" });
});

/* ---- API: Products ---- */
app.get("/api/products", async (req, res) => {
  const list = await loadProducts();
  res.set("Cache-Control", "public, max-age=0, must-revalidate").json(list);
});

app.get("/api/products/:id", async (req, res) => {
  const list = await loadProducts();
  const item = list.find((p) => p.id === req.params.id);
  if (!item) return res.status(404).set("Cache-Control", "no-store").json({ error: "Not found" });
  return res.set("Cache-Control", "public, max-age=0, must-revalidate").json(item);
});

app.post("/api/products", async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const list = await loadProducts();
  const p = cleanProduct(req.body || {});
  const err = validateProduct(p);
  if (err) return res.status(400).json({ error: err });
  const base = slugify(p.name);
  let newId = base;
  let n = 1;
  while (list.some((x) => x.id === newId)) newId = `${base}-${n++}`;
  p.id = newId;
  await saveProducts([p, ...list]);
  return res.status(201).set("Cache-Control", "no-store").json(p);
});

app.put("/api/products/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const list = await loadProducts();
  const i = list.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: "Not found" });
  const p = cleanProduct(req.body || {}, list[i]);
  const err = validateProduct(p);
  if (err) return res.status(400).json({ error: err });
  list[i] = p;
  await saveProducts(list);
  return res.set("Cache-Control", "no-store").json(p);
});

app.delete("/api/products/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const list = await loadProducts();
  await saveProducts(list.filter((x) => x.id !== req.params.id));
  return res.set("Cache-Control", "no-store").json({ ok: true });
});

/* ---- API: Orders ---- */
const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered"];
const str = (v, max = 500) => String(v ?? "").trim().slice(0, max);

app.post("/api/orders", (req, res) => {
  const data = req.body || {};
  const c = data.customer || {};
  const items = Array.isArray(data.items) ? data.items : [];
  if (!str(c.name) || !str(c.phone) || !str(c.city) || !str(c.address)) {
    return res.status(400).json({ success: false, error: "Missing required customer fields" });
  }
  if (!items.length || items.length > 50) {
    return res.status(400).json({ success: false, error: "Cart is empty" });
  }

  const cleanItems = items.map((i) => ({
    id: str(i.id, 100),
    name: str(i.name, 200),
    price: Number(i.price) || 0,
    quantity: Math.max(1, Math.min(99, parseInt(i.quantity, 10) || 1)),
    image: str(i.image, 500),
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
  setJson("orders/" + orderId, order);
  return res.status(201).set("Cache-Control", "no-store").json({
    success: true,
    orderId,
    message: "Order placed successfully",
  });
});

app.get("/api/orders", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const orders = [];
  for (const [key, val] of blobStore.entries()) {
    if (key.startsWith("orders/") && val) orders.push(val);
  }
  orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return res.set("Cache-Control", "no-store").json(orders);
});

app.patch("/api/orders/:id", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const order = getJson("orders/" + req.params.id);
  if (!order) return res.status(404).json({ error: "Not found" });
  order.status = status;
  setJson("orders/" + req.params.id, order);
  return res.set("Cache-Control", "no-store").json(order);
});

app.delete("/api/orders/:id", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  blobStore.delete("orders/" + req.params.id);
  return res.set("Cache-Control", "no-store").json({ ok: true });
});

/* ---- API: Media Upload (single & chunked to prevent 413 on large videos) ---- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 28 * 1024 * 1024 },
});

app.post(
  "/api/upload",
  (req, res, next) => {
    if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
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

app.post("/api/upload/init", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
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
  (req, res, next) => {
    if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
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
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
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

app.get("/media/:key", (req, res) => {
  const key = req.params.key || "";
  if (!key || key.includes("..")) return res.status(404).send("Not found");
  const entry = blobStore.get("media/" + key);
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

/* ---- Static storefront ---- */
app.use(express.static(PUBLIC_DIR));

app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, "404.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Shizz Bliss Studio server listening on http://${HOST}:${PORT}`);
});
