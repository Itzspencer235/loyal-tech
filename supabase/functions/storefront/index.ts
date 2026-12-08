// Loyal Tech storefront API
// Actions:
//   POST { action: "place_order", customer: {...}, items: [{ product_id, qty }] }
//   POST { action: "contact", name, phone, email, subject, message }
// Emails go out through Brevo when BREVO_API_KEY and BREVO_SENDER_EMAIL secrets are set.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const rwf = (n: number) => `${n.toLocaleString("en-US")} RWF`;
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const clean = (s: unknown, max = 300) => (typeof s === "string" ? s.trim().slice(0, max) : "");

async function getSettings() {
  const { data } = await db.from("settings").select("*").eq("id", 1).single();
  return data ?? { email: "kwizerayvesmelody@gmail.com", whatsapp: "250783566715", phone: "0783 566 715" };
}

async function sendEmail(to: { email: string; name?: string }[], subject: string, html: string, replyTo?: string) {
  const key = Deno.env.get("BREVO_API_KEY");
  const sender = Deno.env.get("BREVO_SENDER_EMAIL");
  if (!key || !sender) return { skipped: true };
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: sender, name: "Loyal Tech" },
      to,
      subject,
      htmlContent: html,
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
    }),
  });
  if (!res.ok) console.error("Brevo error", res.status, await res.text());
  return { ok: res.ok };
}

const wrap = (title: string, inner: string) => `
<div style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;padding:24px">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:#0b1f3a;color:#fff;padding:20px 24px">
      <div style="font-size:20px;font-weight:700;letter-spacing:1px">LOYAL TECH</div>
      <div style="font-size:13px;color:#93c5fd">${esc(title)}</div>
    </div>
    <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6">${inner}</div>
    <div style="padding:14px 24px;background:#f8fafc;color:#64748b;font-size:12px">Loyal Tech · Rwanda computer solutions</div>
  </div>
</div>`;

async function placeOrder(body: any) {
  const c = body?.customer ?? {};
  const customer = {
    customer_name: clean(c.name, 80),
    phone: clean(c.phone, 30),
    email: clean(c.email, 120) || null,
    fulfilment: c.fulfilment === "delivery" ? "delivery" : "pickup",
    address: clean(c.address, 300) || null,
    notes: clean(c.notes, 1000) || null,
  };
  if (customer.customer_name.length < 2) return json({ error: "Please enter your name." }, 400);
  if (!/^[+0-9 ()-]{9,20}$/.test(customer.phone)) return json({ error: "Please enter a valid phone number." }, 400);
  if (customer.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) return json({ error: "Please enter a valid email." }, 400);
  if (customer.fulfilment === "delivery" && !customer.address) return json({ error: "Please enter a delivery address." }, 400);

  const raw = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
  const qtyById = new Map<number, number>();
  for (const it of raw) {
    const id = Number(it?.product_id);
    const qty = Math.floor(Number(it?.qty));
    if (Number.isInteger(id) && qty > 0 && qty <= 100) qtyById.set(id, (qtyById.get(id) ?? 0) + qty);
  }
  if (!qtyById.size) return json({ error: "Your cart is empty." }, 400);

  const { data: products, error } = await db
    .from("products").select("id,name,price,stock,active").in("id", [...qtyById.keys()]);
  if (error) return json({ error: "Could not load products." }, 500);

  const lines = [];
  for (const [id, qty] of qtyById) {
    const p = products?.find((x) => x.id === id);
    if (!p || !p.active) return json({ error: "A product in your cart is no longer available." }, 409);
    if (p.stock < qty) return json({ error: `Only ${p.stock} left of ${p.name}.` }, 409);
    lines.push({ product_id: p.id, name: p.name, price: p.price, qty });
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  const { data: order, error: oErr } = await db.from("orders").insert({ ...customer, total }).select().single();
  if (oErr || !order) return json({ error: "Could not save your order." }, 500);
  const { error: iErr } = await db.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));
  if (iErr) {
    await db.from("orders").delete().eq("id", order.id);
    return json({ error: "Could not save your order." }, 500);
  }

  const s = await getSettings();
  const rows = lines.map((l) =>
    `<tr><td style="padding:6px 0">${esc(l.name)} × ${l.qty}</td><td style="text-align:right">${rwf(l.price * l.qty)}</td></tr>`
  ).join("");
  const table = `<table style="width:100%;border-collapse:collapse">${rows}
    <tr><td style="padding-top:10px;border-top:1px solid #e2e8f0;font-weight:700">Total</td>
    <td style="padding-top:10px;border-top:1px solid #e2e8f0;text-align:right;font-weight:700">${rwf(total)}</td></tr></table>`;

  await sendEmail([{ email: s.email, name: "Loyal Tech" }], `New order ${order.order_number} — ${rwf(total)}`,
    wrap(`New order ${order.order_number}`, `
      <p><b>${esc(customer.customer_name)}</b> · ${esc(customer.phone)}${customer.email ? " · " + esc(customer.email) : ""}</p>
      <p>${customer.fulfilment === "delivery" ? "Delivery to: " + esc(customer.address) : "Pickup at the shop"}</p>
      ${customer.notes ? `<p>Note: ${esc(customer.notes)}</p>` : ""}
      ${table}
      <p style="margin-top:20px"><a href="https://wa.me/${esc(customer.phone.replace(/\D/g, "").replace(/^0/, "250"))}"
        style="background:#16a34a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Reply on WhatsApp</a></p>`),
    customer.email ?? undefined);

  if (customer.email) {
    await sendEmail([{ email: customer.email, name: customer.customer_name }], `Your Loyal Tech order ${order.order_number}`,
      wrap("Order received", `
        <p>Hi ${esc(customer.customer_name)},</p>
        <p>Thank you for your order! We'll call or WhatsApp you shortly on <b>${esc(customer.phone)}</b> to confirm availability and payment.</p>
        ${table}
        <p>Questions? WhatsApp us at <a href="https://wa.me/${esc(s.whatsapp)}">${esc(s.phone)}</a>.</p>`), s.email);
  }

  return json({ order_number: order.order_number, total, items: lines });
}

async function contact(body: any) {
  const msg = {
    name: clean(body?.name, 80),
    phone: clean(body?.phone, 30) || null,
    email: clean(body?.email, 120) || null,
    subject: clean(body?.subject, 150) || null,
    message: clean(body?.message, 3000),
  };
  if (msg.name.length < 2 || msg.message.length < 5) return json({ error: "Please fill in your name and message." }, 400);
  if (!msg.phone && !msg.email) return json({ error: "Please give a phone number or email so we can reply." }, 400);
  if (msg.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(msg.email)) return json({ error: "Please enter a valid email." }, 400);
  if (typeof body?.website === "string" && body.website) return json({ ok: true }); // honeypot

  const { error } = await db.from("contact_messages").insert(msg);
  if (error) return json({ error: "Could not send your message." }, 500);
  const s = await getSettings();
  await sendEmail([{ email: s.email, name: "Loyal Tech" }], `New message: ${msg.subject ?? "Website enquiry"}`,
    wrap("New website message", `
      <p><b>${esc(msg.name)}</b>${msg.phone ? " · " + esc(msg.phone) : ""}${msg.email ? " · " + esc(msg.email) : ""}</p>
      ${msg.subject ? `<p><b>${esc(msg.subject)}</b></p>` : ""}
      <p style="white-space:pre-wrap">${esc(msg.message)}</p>`), msg.email ?? undefined);
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  try {
    if (body?.action === "place_order") return await placeOrder(body);
    if (body?.action === "contact") return await contact(body);
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try WhatsApp." }, 500);
  }
});
