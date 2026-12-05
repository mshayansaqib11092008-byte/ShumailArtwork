import { store } from "../lib/util.mjs";

export default async (req) => {
  const key = decodeURIComponent(new URL(req.url).pathname.replace(/^\/media\//, ""));
  if (!key || key.includes("..")) return new Response("Not found", { status: 404 });
  const res = await store().getWithMetadata("media/" + key, { type: "arrayBuffer" });
  if (!res) return new Response("Not found", { status: 404 });
  return new Response(res.data, {
    headers: {
      "Content-Type": res.metadata?.contentType || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};

export const config = { path: "/media/*" };
