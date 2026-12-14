import crypto from "node:crypto";
import { json, store, isAdmin, unauthorized } from "../lib/util.mjs";

const ALLOWED = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime",
};

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!(await isAdmin(req))) return unauthorized();

  let form;
  try { form = await req.formData(); } catch (e) { return json({ error: "Invalid upload" }, 400); }
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "No file received" }, 400);

  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!ALLOWED[ext]) return json({ error: "File type not allowed" }, 400);
  if (file.size > 5.5 * 1024 * 1024)
    return json({ error: "File is too large (max ~5 MB). For videos, paste a YouTube or direct link instead." }, 413);

  const base = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  const key = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}${base ? "_" + base : ""}.${ext}`;
  await store().set("media/" + key, await file.arrayBuffer(), { metadata: { contentType: ALLOWED[ext] } });
  return json({ url: "/media/" + key });
};

export const config = { path: "/api/upload" };
