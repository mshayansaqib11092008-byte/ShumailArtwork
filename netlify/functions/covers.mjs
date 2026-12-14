import {
  json,
  isAdmin,
  unauthorized,
  loadCovers,
  saveCovers,
  DEFAULT_COVERS,
  sanitizeMediaRef,
} from "../lib/util.mjs";

export default async (req) => {
  if (req.method === "GET") {
    const covers = await loadCovers(req);
    return json(covers, 200, { "Cache-Control": "public, max-age=0, must-revalidate" });
  }

  if (req.method === "PUT") {
    if (!(await isAdmin(req))) return unauthorized();
    let body = {};
    try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

    const current = await loadCovers(req);
    const next = { ...current };
    for (const key of Object.keys(DEFAULT_COVERS)) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        const cleaned = sanitizeMediaRef(body[key]);
        if (!cleaned) {
          return json({ error: `Invalid image URL for ${key}` }, 400);
        }
        next[key] = cleaned;
      }
    }
    const saved = await saveCovers(next);
    return json(saved);
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: "/api/covers" };
