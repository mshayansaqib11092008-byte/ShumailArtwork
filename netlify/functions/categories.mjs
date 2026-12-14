import {
  json,
  isAdmin,
  unauthorized,
  loadCategories,
  saveCategories,
  sanitizeMediaRef,
} from "../lib/util.mjs";

export default async (req) => {
  const url = new URL(req.url);
  const id = decodeURIComponent(url.pathname.replace(/^\/api\/categories\/?/, ""));

  if (req.method === "GET") {
    const list = await loadCategories(req);
    return json(list, 200, { "Cache-Control": "public, max-age=0, must-revalidate" });
  }

  if (req.method === "PUT" && id) {
    if (!(await isAdmin(req))) return unauthorized();
    let body = {};
    try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

    const list = await loadCategories(req);
    const idx = list.findIndex((c) => c.id === id);
    if (idx < 0) return json({ error: "Collection not found" }, 404);

    const img = sanitizeMediaRef(body.image);
    if (!img) return json({ error: "Please provide a valid cover image path or URL." }, 400);

    const updated = { ...list[idx], image: img };
    if (typeof body.name === "string" && body.name.trim()) {
      updated.name = body.name.trim().slice(0, 120);
    }
    if (typeof body.description === "string" && body.description.trim()) {
      updated.description = body.description.trim().slice(0, 400);
    }
    list[idx] = updated;
    await saveCategories(list);
    return json(updated);
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: ["/api/categories", "/api/categories/*"] };
