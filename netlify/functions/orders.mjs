import crypto from "node:crypto";
import { json, store, isAdmin, unauthorized, sanitizeMediaRef } from "../lib/util.mjs";

const STATUSES = ["pending", "confirmed", "shipped", "delivered"];
const str = (v, max = 500) => String(v ?? "").trim().slice(0, max);

export default async (req) => {
  const s = store();
  const url = new URL(req.url);
  const id = decodeURIComponent(url.pathname.replace(/^\/api\/orders\/?/, ""));

  /* Public: customer places an order */
  if (req.method === "POST") {
    let data;
    try { data = await req.json(); } catch (e) { return json({ success: false, error: "Invalid JSON body" }, 400); }
    const c = data.customer || {};
    const items = Array.isArray(data.items) ? data.items : [];
    if (!str(c.name) || !str(c.phone) || !str(c.city) || !str(c.address))
      return json({ success: false, error: "Missing required customer fields" }, 400);
    if (!items.length || items.length > 50) return json({ success: false, error: "Cart is empty" }, 400);

    const cleanItems = items.map((i) => ({
      id: str(i.id, 100), name: str(i.name, 200),
      price: Math.max(0, Number(i.price) || 0),
      quantity: Math.max(1, Math.min(99, parseInt(i.quantity, 10) || 1)),
      image: sanitizeMediaRef(i.image),
    }));
    const orderId = "SB-" + crypto.randomBytes(4).toString("hex").toUpperCase();
    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      status: "pending",
      customer: { name: str(c.name, 120), phone: str(c.phone, 40), city: str(c.city, 80), address: str(c.address, 400), notes: str(c.notes, 600) },
      items: cleanItems,
      total: cleanItems.reduce((t, i) => t + i.price * i.quantity, 0), // recomputed server-side
    };
    await s.setJSON("orders/" + orderId, order);
    return json({ success: true, orderId, message: "Order placed successfully" }, 201);
  }

  /* Everything else is admin-only */
  if (!(await isAdmin(req))) return unauthorized();

  if (req.method === "GET") {
    const { blobs } = await s.list({ prefix: "orders/" });
    const orders = (await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })))).filter(Boolean);
    orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json(orders);
  }

  if (req.method === "PATCH" && id) {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    if (!STATUSES.includes(body.status)) return json({ error: "Invalid status" }, 400);
    const order = await s.get("orders/" + id, { type: "json" });
    if (!order) return json({ error: "Not found" }, 404);
    order.status = body.status;
    await s.setJSON("orders/" + id, order);
    return json(order);
  }

  if (req.method === "DELETE" && id) {
    await s.delete("orders/" + id);
    return json({ ok: true });
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: ["/api/orders", "/api/orders/*"] };
