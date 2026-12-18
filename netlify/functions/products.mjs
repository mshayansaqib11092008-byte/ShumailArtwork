import { json, isAdmin, unauthorized, loadProducts, saveProducts, slugify, sanitizeMediaRef } from "../lib/util.mjs";

const clean = (b, old = {}) => {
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
  return {
    id: old.id,
    categoryId: String(b.categoryId || old.categoryId || "").trim().slice(0, 80),
    name: String(b.name || "").trim().slice(0, 160),
    tagline: String(b.tagline || "").trim().slice(0, 240),
    description: String(b.description || "").trim().slice(0, 4000),
    price: Number(b.price) || 0,
    image: uniqueImages[0],
    images: uniqueImages,
    video: sanitizeMediaRef(rawVideo),
    features: features.map((f) => String(f).trim().slice(0, 240)).filter(Boolean),
    isCustom: !!b.isCustom,
  };
};

const validate = (p) =>
  !p.name ? "Product name is required." : !p.categoryId ? "Please select a category." : p.price <= 0 ? "Please enter a valid price in PKR." : null;

export default async (req) => {
  const url = new URL(req.url);
  const id = decodeURIComponent(url.pathname.replace(/^\/api\/products\/?/, ""));

  if (req.method === "GET") {
    const list = await loadProducts(req);
    return json(id ? list.find((p) => p.id === id) || { error: "Not found" } : list, id && !list.find((p) => p.id === id) ? 404 : 200, {
      "Cache-Control": "public, max-age=0, must-revalidate",
    });
  }

  if (!(await isAdmin(req))) return unauthorized();
  const list = await loadProducts(req);
  let body = {};
  if (req.method !== "DELETE") { try { body = await req.json(); } catch (e) { return json({ error: "Invalid JSON" }, 400); } }

  if (req.method === "POST") {
    const p = clean(body);
    const err = validate(p);
    if (err) return json({ error: err }, 400);
    const base = slugify(p.name);
    let newId = base, n = 1;
    while (list.some((x) => x.id === newId)) newId = `${base}-${n++}`;
    p.id = newId;
    await saveProducts([p, ...list]);
    return json(p, 201);
  }

  if (req.method === "PUT" && id) {
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return json({ error: "Not found" }, 404);
    const p = clean(body, list[i]);
    const err = validate(p);
    if (err) return json({ error: err }, 400);
    list[i] = p;
    await saveProducts(list);
    return json(p);
  }

  if (req.method === "DELETE" && id) {
    await saveProducts(list.filter((x) => x.id !== id));
    return json({ ok: true });
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: ["/api/products", "/api/products/*"] };
