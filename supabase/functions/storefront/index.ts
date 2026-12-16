// Loyal Tech storefront API
// Actions:
//   POST { action: "place_order", customer: {...}, items: [{ product_id, qty }] }
//   POST { action: "contact", name, phone, email, subject, message }
//   POST { action: "request", name, phone, email, item, details, budget, condition, photos: ["uploads/..."] }
//   POST { action: "identify", photo: "uploads/..." }            -> Gemini describes the item in a photo
//   POST { action: "assistant", messages: [{ role, text }] }     -> Gemini shopping assistant over the catalog
//   POST { action: "describe_product", images, name, brand, notes } (admins only) -> Gemini writes name, description, specs
//   POST { action: "check_promo", code, items } -> discount for a promo code
//   POST { action: "track_order", order_number, phone } -> status + history of one order (phone must match)
//   POST { action: "track_request", request_number, phone } -> status of a product request (phone must match)
//   POST { action: "request_status", request_id, status?, quote_price?, note? } (admins only) -> update + email the customer
//   POST { action: "email_test" } (admins only) -> sends a test email to the shop address and reports why it failed
//   POST { action: "order_status", order_id, status, note } (admins only) -> change status, log it, email the customer
//   POST { action: "cloudinary_sign" } (admins only) -> signature for a direct product-photo upload to Cloudinary
// Emails go out through Brevo when BREVO_API_KEY and BREVO_SENDER_EMAIL secrets are set.
// AI features need the GEMINI_API_KEY secret (extra keys GEMINI_API_KEY_2..5 are used when one hits its limit) (optional GEMINI_MODEL, default gemini-3.5-flash-lite).
// Product photos on Cloudinary need CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET secrets.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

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

// Flash sales: while sale_ends_at is in the future, `price` is the sale price. Afterwards the normal price (old_price) applies.
const saleOver = (p: any) => Boolean(p.sale_ends_at) && new Date(p.sale_ends_at).getTime() <= Date.now() && p.old_price != null;
const effPrice = (p: any): number => (saleOver(p) ? p.old_price : p.price);

const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const sameDigits = (a: string, b: string) => a.length >= 8 && b.length >= 8 && a.slice(-9) === b.slice(-9);

const hits = new Map<string, number[]>();
function tooMany(req: Request, limit = 12, windowMs = 10 * 60 * 1000) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > limit;
}

const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
/** Persistent per-visitor limit (shared by all function instances). Returns true when the visitor may go on. */
async function allow(req: Request, action: string, limit: number, windowSeconds: number, extra = ""): Promise<boolean> {
  const { data, error } = await db.rpc("rate_ok", { p_key: `${action}:${extra || clientIp(req)}`, p_limit: limit, p_window_seconds: windowSeconds });
  if (error) { console.error("rate_ok failed", error.message); return true; } // never block real customers because the limiter broke
  return data === true;
}
const slowDown = () => json({ error: "Too many requests from your connection. Please wait a little and try again, or contact us on WhatsApp." }, 429);

async function userIdFrom(req: Request): Promise<string | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || !token.startsWith("ey")) return null;
  const { data } = await db.auth.getUser(token);
  return data.user?.id ?? null;
}

// Up to 5 keys: GEMINI_API_KEY, GEMINI_API_KEY_2 ... GEMINI_API_KEY_5. A key that hits its limit rests for an hour.
const geminiKeys = (): { slot: number; key: string }[] =>
  [["GEMINI_API_KEY", 1], ["GEMINI_API_KEY_2", 2], ["GEMINI_API_KEY_3", 3], ["GEMINI_API_KEY_4", 4], ["GEMINI_API_KEY_5", 5]]
    .map(([n, slot]) => ({ slot: slot as number, key: (Deno.env.get(n as string) ?? "").trim() })).filter((k) => k.key);
const keyRest = new Map<number, number>(); // slot -> time it may be used again
const REST_MS = 60 * 60 * 1000;

async function geminiCall(key: string, body: unknown) {
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
  return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

async function gemini(parts: unknown[], system: string, history: unknown[] = []) {
  const keys = geminiKeys();
  if (!keys.length) throw new Error("AI_NOT_CONFIGURED");
  const now = Date.now();
  const ready = keys.filter((k) => (keyRest.get(k.slot) ?? 0) <= now);
  const order = ready.length ? ready : keys; // if all are resting, try them anyway
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [...history, { role: "user", parts }],
    generationConfig: { responseMimeType: "application/json" },
  };
  for (const k of order) {
    let res: Response;
    try { res = await geminiCall(k.key, body); } catch (e) { console.error("Gemini network", k.slot, String(e)); continue; }
    if (res.ok) {
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
      try { return JSON.parse(text); } catch { return { reply: text }; }
    }
    console.error("Gemini error", "key", k.slot, res.status, (await res.text()).slice(0, 300));
    if ([429, 403, 400, 401].includes(res.status) || res.status >= 500) {
      // 429 = limit reached; 400/401/403 = bad or blocked key; 5xx = Google trouble. Move to the next key.
      keyRest.set(k.slot, Date.now() + (res.status === 429 ? REST_MS : 10 * 60 * 1000));
      continue;
    }
    break;
  }
  throw new Error("AI_FAILED");
}

async function geminiStatus(req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can do this." }, 403);
  const have = new Map(geminiKeys().map((k) => [k.slot, k.key]));
  const out = [];
  for (let slot = 1; slot <= 5; slot++) {
    const key = have.get(slot);
    if (!key) { out.push({ slot, status: "empty" }); continue; }
    try {
      const r = await geminiCall(key, { contents: [{ role: "user", parts: [{ text: "Reply with OK" }] }], generationConfig: { maxOutputTokens: 5 } });
      const status = r.ok ? "working" : r.status === 429 ? "limited" : "invalid";
      if (status === "working") keyRest.delete(slot); else if (status === "limited") keyRest.set(slot, Date.now() + REST_MS);
      out.push({ slot, status, code: r.ok ? 200 : r.status, hint: "..." + key.slice(-4) });
      await r.text();
    } catch { out.push({ slot, status: "error" }); }
  }
  return json({ ok: true, keys: out });
}

async function isAdmin(req: Request): Promise<boolean> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token.startsWith("ey")) return false;
  const { data } = await db.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email) return false;
  const { data: row } = await db.from("admins").select("email").eq("email", email).maybeSingle();
  return Boolean(row);
}

async function cloudinarySign(req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can upload photos." }, 403);
  const secret = Deno.env.get("CLOUDINARY_API_SECRET");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  if (!secret || !apiKey) return json({ error: "Cloudinary is not set up yet — add the CLOUDINARY secrets in Supabase." }, 503);
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "loyal-tech/products";
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(`folder=${folder}&timestamp=${timestamp}${secret}`));
  const signature = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return json({ timestamp, signature, api_key: apiKey, folder });
}

const DESCRIBE_PROMPT = `You write product listings for Loyal Tech, a computer and electronics shop in Kigali, Rwanda.
You get photos of one product and the shop owner's rough notes. Write an accurate, professional listing in English.
ACCURACY RULES (most important):
- Only state specifications that are clearly visible in the photos (model labels, stickers, ports, keyboard layout, screen size printed on the device) or written in the owner's notes.
- Never invent processor generation, RAM, storage, battery health or screen resolution. If something is important but unknown, leave it out of specs and add it to "verify".
- If the notes and the photos disagree, trust the notes and add a "verify" line explaining the difference.
- Describe visible wear honestly (scratches, missing keys) when the photos or notes show it.
STYLE: clear and confident, no hype words like "amazing" or "best ever", no emojis, no prices.
Answer as JSON:
{"name": "Brand Model, key spec summary (max 70 characters), e.g. HP EliteBook 840 G5 — Core i5, 8 GB RAM, 256 GB SSD",
 "brand": string or "",
 "category": one of laptops|desktops|phones|storage|networking|accessories|tv-streaming,
 "condition": one of new|refurbished|used (from notes/photos; "used" if unclear),
 "description": 2 to 4 sentences: what it is, who it suits, condition notes,
 "specs": [{"label": "Processor", "value": "Intel Core i5-8350U"}, ...] using labels such as Processor, RAM, Storage, Display, Graphics, Operating system, Ports, Battery, Keyboard, Colour, Condition, Connectivity, Capacity, Interface,
 "verify": [short notes on anything the owner should check before publishing]}`;

async function describeProduct(body: any, req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can use this." }, 403);
  const bases = [`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/product-images/`];
  const cloud = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  if (cloud) bases.push(`https://res.cloudinary.com/${cloud}/image/upload/`);
  const urls = (Array.isArray(body?.images) ? body.images : [])
    .filter((u: unknown) => typeof u === "string" && bases.some((b) => u.startsWith(b))).slice(0, 4)
    .map((u: string) => u.replace("/image/upload/", "/image/upload/f_jpg,q_auto,c_limit,w_1600/"));
  const notes = [
    body?.name ? `Name typed by owner: ${clean(body.name, 160)}` : "",
    body?.brand ? `Brand: ${clean(body.brand, 60)}` : "",
    body?.category ? `Category chosen: ${clean(body.category, 60)}` : "",
    body?.condition ? `Condition chosen: ${clean(body.condition, 30)}` : "",
    body?.notes ? `Owner's notes: ${clean(body.notes, 1500)}` : "",
  ].filter(Boolean).join("\n");
  if (!urls.length && !notes) return json({ error: "Add a photo or a few notes first." }, 400);
  const parts: unknown[] = [{ text: notes || "No notes — use the photos only." }];
  for (const u of urls) {
    const r = await fetch(u);
    if (!r.ok) continue;
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 6 * 1024 * 1024) continue;
    parts.push({ inlineData: { mimeType: r.headers.get("content-type") || "image/jpeg", data: encodeBase64(buf) } });
  }
  try {
    const out = await gemini(parts, DESCRIBE_PROMPT);
    const specs = (Array.isArray(out.specs) ? out.specs : [])
      .filter((s: any) => s && s.label && s.value).slice(0, 16)
      .map((s: any) => `${String(s.label).slice(0, 40)}: ${String(s.value).slice(0, 120)}`);
    const cats = ["laptops", "desktops", "phones", "storage", "networking", "accessories", "tv-streaming"];
    return json({
      name: String(out.name ?? "").slice(0, 120),
      brand: String(out.brand ?? "").slice(0, 60),
      category: cats.includes(out.category) ? out.category : "",
      condition: ["new", "refurbished", "used"].includes(out.condition) ? out.condition : "",
      description: String(out.description ?? "").slice(0, 1200),
      specs: specs.join("\n"),
      verify: (Array.isArray(out.verify) ? out.verify : []).map((v: unknown) => String(v).slice(0, 200)).slice(0, 6),
    });
  } catch (e) {
    const m = (e as Error).message;
    return json({ error: m === "AI_NOT_CONFIGURED" ? "AI is not switched on yet — add the GEMINI_API_KEY secret in Supabase." : "The AI could not write this one. Please try again." }, m === "AI_NOT_CONFIGURED" ? 503 : 502);
  }
}

const validPhoto = (p: unknown) => typeof p === "string" && /^uploads\/[A-Za-z0-9._-]{1,120}$/.test(p);

/** What the file really is, judged by its first bytes (the name and the declared type can be faked). */
function sniffImage(b: Uint8Array): string | null {
  const at = (i: number, t: string) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && at(1, "PNG") && b[4] === 0x0d && b[5] === 0x0a) return "image/png";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (at(4, "ftyp") && ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heif"].some((t) => at(8, t))) return "image/heic";
  return null;
}

async function photoPart(path: string) {
  const { data, error } = await db.storage.from("request-photos").download(path);
  if (error || !data) throw new Error("PHOTO_NOT_FOUND");
  if (data.size > 5 * 1024 * 1024) throw new Error("PHOTO_TOO_LARGE");
  const bytes = new Uint8Array(await data.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) { await db.storage.from("request-photos").remove([path]); throw new Error("NOT_AN_IMAGE"); }
  return { inlineData: { mimeType: mime, data: encodeBase64(bytes) } };
}

/** True when every uploaded file is a real photo; fakes are deleted from storage. */
async function allRealPhotos(paths: string[]): Promise<boolean> {
  let ok = true;
  for (const p of paths) {
    const { data } = await db.storage.from("request-photos").download(p);
    const good = data && data.size <= 5 * 1024 * 1024 && sniffImage(new Uint8Array(await data.slice(0, 16).arrayBuffer()));
    if (!good) { ok = false; await db.storage.from("request-photos").remove([p]); }
  }
  return ok;
}

const IDENTIFY_PROMPT = `You help a computer and electronics shop in Kigali, Rwanda understand what a customer wants from a photo.
Look at the photo and answer in JSON: {"item": short product name with brand and model if visible, "category": one of laptop|desktop|monitor|phone|tablet|storage|networking|accessory|tv|other, "details": one or two sentences listing visible specs, colour, condition or model numbers. Do not guess prices.}
If the photo shows no device, set item to "Unclear photo" and explain briefly in details.`;

async function identify(body: any) {
  if (!validPhoto(body?.photo)) return json({ error: "Invalid photo." }, 400);
  try {
    const out = await gemini([{ text: "What product is this?" }, await photoPart(body.photo)], IDENTIFY_PROMPT);
    return json({ item: String(out.item ?? "").slice(0, 120), category: String(out.category ?? ""), details: String(out.details ?? "").slice(0, 600) });
  } catch (e) {
    const m = (e as Error).message;
    if (m === "NOT_AN_IMAGE") return json({ error: "That file is not a photo. Please upload a JPG, PNG, WebP or HEIC image." }, 400);
    return json({ error: m === "AI_NOT_CONFIGURED" ? "AI is not switched on yet." : "Could not read the photo. Please describe it instead." }, m === "AI_NOT_CONFIGURED" ? 503 : 502);
  }
}

const REQ_WORDS: Record<string, string> = {
  new: "received — we have not started yet, we will reply soon with photos and a price",
  sourcing: "we are searching for the product now",
  quoted: "we found it and have a price for the customer",
  done: "completed",
  declined: "we could not source this product",
};

/** Lets the assistant answer "where is my request RQ-12345?" — but only when the phone number used for the request is also given. */
async function requestContext(text: string, req: Request): Promise<string> {
  const num = text.toUpperCase().match(/RQ\s*-?\s*(\d{4,8})/)?.[1];
  if (!num) return "";
  const rq = `RQ-${num}`;
  const phoneCandidates = [...text.replace(/RQ\s*-?\s*\d{4,8}/gi, " ").matchAll(/\+?\d[\d\s().-]{7,}\d/g)].map((m) => digits(m[0])).filter((d) => d.length >= 9);
  if (tooMany(req, 20)) return `\nPRODUCT REQUEST LOOKUP: too many lookups; ask the customer to try again in a few minutes or use the Track order page.\n`;
  const { data: r } = await db.from("product_requests").select("request_number,item,status,quote_price,admin_note,phone,created_at").eq("request_number", rq).maybeSingle();
  if (!r) return `\nPRODUCT REQUEST LOOKUP: no request ${rq} was found. Ask them to check the number, or suggest the Track order page or WhatsApp.\n`;
  const verified = phoneCandidates.some((p) => sameDigits(digits(r.phone), p));
  if (!verified) {
    // Number alone: status only. Item, price and notes stay private until the phone number matches.
    return `\nPRODUCT REQUEST LOOKUP (number only): request ${rq} was sent ${String(r.created_at).slice(0, 10)}. Status: ${REQ_WORDS[r.status] ?? r.status}. Tell the customer ONLY this status. Do not mention the item, price or any note. If they want the price or details, tell them to type the phone number they used for the request.\n`;
  }
  return `\nPRODUCT REQUEST LOOKUP (verified, safe to share): request ${r.request_number} for "${r.item}", sent ${String(r.created_at).slice(0, 10)}. Status: ${REQ_WORDS[r.status] ?? r.status}.${r.quote_price ? ` Our price: ${rwf(r.quote_price)}.` : ""}${r.admin_note ? ` Note from the shop: ${r.admin_note}.` : ""} Tell the customer this in plain words and mention the Track order page (Track order in the menu) for the full timeline.\n`;
}

async function assistant(body: any, req: Request) {
  const msgs = (Array.isArray(body?.messages) ? body.messages : []).slice(-10)
    .map((m: any) => ({ role: m?.role === "assistant" ? "model" : "user", text: clean(m?.text, 800) }))
    .filter((m: any) => m.text);
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "Ask a question." }, 400);
  const { data: products } = await db.from("products")
    .select("id,name,brand,price,old_price,sale_ends_at,condition,stock,specs,categories(name)").eq("active", true).limit(300);
  const s = await getSettings();
  const catalog = (products ?? []).map((p: any) =>
    `#${p.id} | ${p.name} | ${p.brand ?? "-"} | ${p.categories?.name ?? "-"} | ${effPrice(p)} RWF | ${p.condition} | ${p.stock > 0 ? "in stock" : "sold out"} | ${(p.specs ?? "").replace(/\n/g, "; ").slice(0, 160)}`).join("\n");
  const requestInfo = await requestContext(msgs.filter((m: any) => m.role === "user").map((m: any) => m.text).join("\n"), req);
  const system = `You are the friendly shopping assistant of Loyal Tech, a computer shop in Kigali, Rwanda (WhatsApp ${s.phone}).
Help customers choose laptops, desktops, monitors, accessories, storage, networking and repairs. Answer in the customer's language (English, French or Kinyarwanda), briefly (max 120 words), with prices in RWF.
Only recommend products from this catalogue, by id. Never invent products, prices or stock. If nothing fits, say so and suggest sending a request with a photo on the Request page or asking on WhatsApp. For repairs, suggest the Repairs page or WhatsApp.
If a customer asks where their requested product or request (RQ-number) is, use ONLY the PRODUCT REQUEST LOOKUP section below; never guess a status. If they ask about a request without giving the RQ number, ask for the RQ number (it looks like RQ-12345).
Reply as JSON: {"reply": string, "product_ids": number[] (0 to 4 ids from the catalogue)}.
${requestInfo}
CATALOGUE (id | name | brand | category | price | condition | stock | specs):
${catalog}`;
  const history = msgs.slice(0, -1).map((m: any) => ({ role: m.role, parts: [{ text: m.text }] }));
  try {
    const out = await gemini([{ text: msgs[msgs.length - 1].text }], system, history);
    const ids = (Array.isArray(out.product_ids) ? out.product_ids : []).map(Number).filter((id: number) => products?.some((p: any) => p.id === id)).slice(0, 4);
    return json({ reply: String(out.reply ?? "").slice(0, 1500), product_ids: ids });
  } catch (e) {
    const m = (e as Error).message;
    return json({ error: m === "AI_NOT_CONFIGURED" ? "The AI assistant is not switched on yet. Please ask us on WhatsApp." : "The assistant is busy. Please try again or ask on WhatsApp." }, m === "AI_NOT_CONFIGURED" ? 503 : 502);
  }
}

async function productRequest(body: any, userId: string | null, req: Request) {
  const r = {
    name: clean(body?.name, 80), phone: clean(body?.phone, 30), email: clean(body?.email, 120) || null,
    item: clean(body?.item, 160), details: clean(body?.details, 2000) || null,
    budget: Number.isFinite(Number(body?.budget)) && Number(body?.budget) > 0 ? Math.round(Number(body.budget)) : null,
    condition: ["new", "refurbished", "used", "any"].includes(body?.condition) ? body.condition : "any",
    photos: (Array.isArray(body?.photos) ? body.photos : []).filter(validPhoto).slice(0, 4) as string[],
    ai_summary: clean(body?.ai_summary, 600) || null,
    user_id: userId,
  };
  if (r.name.length < 2) return json({ error: "Please enter your name." }, 400);
  if (!/^[+0-9 ()-]{9,20}$/.test(r.phone)) return json({ error: "Please enter a valid phone number." }, 400);
  if (r.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email)) return json({ error: "Please enter a valid email." }, 400);
  if (r.item.length < 2 && !r.photos.length) return json({ error: "Tell us what you are looking for, or add a photo." }, 400);
  if (!r.item) r.item = "See photo";
  if (typeof body?.website === "string" && body.website) return json({ ok: true });
  if (r.photos.length && !(await allRealPhotos(r.photos))) return json({ error: "One of the files is not a real photo. Please upload JPG, PNG, WebP or HEIC images only." }, 400);

  const { data: saved, error } = await db.from("product_requests").insert(r).select("id,request_number").single();
  if (error || !saved) { console.error(error); return json({ error: "Could not send your request." }, 500); }

  const s = await getSettings();
  const links: string[] = [];
  for (const p of r.photos) {
    const { data } = await db.storage.from("request-photos").createSignedUrl(p, 60 * 60 * 24 * 7);
    if (data?.signedUrl) links.push(data.signedUrl);
  }
  await sendEmail(await shopRecipients(s), `New request ${saved.request_number}: ${r.item}`,
    wrap(`Product request ${saved.request_number}`, `
      <p><b>${esc(r.name)}</b> · ${esc(r.phone)}${r.email ? " · " + esc(r.email) : ""}</p>
      <p style="font-size:16px"><b>${esc(r.item)}</b></p>
      ${r.details ? `<p style="white-space:pre-wrap">${esc(r.details)}</p>` : ""}
      <p>Budget: <b>${r.budget ? rwf(r.budget) : "not given"}</b> · Condition: ${esc(r.condition)}</p>
      ${r.ai_summary ? `<p style="color:#475569">AI reading of the photo: ${esc(r.ai_summary)}</p>` : ""}
      ${links.map((u) => `<p><a href="${esc(u)}"><img src="${esc(u)}" alt="Photo" style="max-width:100%;border-radius:8px"></a></p>`).join("")}
      <p style="margin-top:20px"><a href="https://wa.me/${esc(r.phone.replace(/\D/g, "").replace(/^0/, "250"))}" style="background:#16a34a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Reply on WhatsApp</a></p>`), r.email ?? undefined);
  if (r.email) {
    const site = siteOrigin(req);
    await sendEmail([{ email: r.email, name: r.name }], `We got your request ${saved.request_number}`,
      wrap(`Request ${saved.request_number}`, `
        <p>Hi ${esc(r.name)},</p>
        <p>Thank you! We received your request for <b>${esc(r.item)}</b>. We will look for it and reply with photos and a price — usually the same day.</p>
        <p style="font-size:20px;letter-spacing:2px;background:#f1f5f9;padding:12px 16px;border-radius:8px;display:inline-block"><b>${esc(saved.request_number)}</b></p>
        ${site ? `<p>Follow your request any time: <a href="${esc(site)}/track?request=${encodeURIComponent(saved.request_number)}">${esc(site)}/track</a> (use this request number and your phone number).</p>` : `<p>Keep this number: you can use it to ask us about your request.</p>`}
        <p>Questions? WhatsApp us at <a href="https://wa.me/${esc(s.whatsapp)}">${esc(s.phone)}</a>.</p>`), s.email);
  }
  return json({ ok: true, request_number: saved.request_number });
}

// Who gets the shop's notification emails: the shop address plus every staff account (deduplicated).
// Several inboxes on purpose: if the sender address is one of them, Gmail may hide the message from that inbox.
async function shopRecipients(s: { email?: string }) {
  const { data } = await db.from("admins").select("email");
  const all = [s.email, ...(data ?? []).map((a: { email: string }) => a.email)].filter(Boolean).map((e) => String(e).toLowerCase());
  return [...new Set(all)].map((email) => ({ email, name: "Loyal Tech" }));
}

async function getSettings() {
  const { data } = await db.from("settings").select("*").eq("id", 1).single();
  return data ?? { email: "kwizerayvesmelody@gmail.com", whatsapp: "250783566715", phone: "0783 566 715" };
}

async function sendEmail(to: { email: string; name?: string }[], subject: string, html: string, replyTo?: string) {
  const key = Deno.env.get("BREVO_API_KEY");
  const sender = Deno.env.get("BREVO_SENDER_EMAIL");
  if (!key || !sender) {
    const reason = !key && !sender ? "BREVO_API_KEY and BREVO_SENDER_EMAIL secrets are missing" : !key ? "BREVO_API_KEY secret is missing" : "BREVO_SENDER_EMAIL secret is missing";
    console.error("Email skipped:", reason);
    return { skipped: true, reason };
  }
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
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    console.error("Brevo error", res.status, detail);
    return { ok: false, status: res.status, reason: `Brevo said (${res.status}): ${detail}` };
  }
  return { ok: true };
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

async function placeOrder(body: any, userId: string | null, req: Request) {
  const c = body?.customer ?? {};
  const customer = {
    customer_name: clean(c.name, 80),
    phone: clean(c.phone, 30),
    email: clean(c.email, 120) || null,
    fulfilment: c.fulfilment === "delivery" ? "delivery" : "pickup",
    address: clean(c.address, 300) || null,
    notes: clean(c.notes, 1000) || null,
    payment_method: PAYMENT_METHODS.includes(c.payment_method) ? c.payment_method : "cash",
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
    .from("products").select("id,name,price,old_price,sale_ends_at,stock,active").in("id", [...qtyById.keys()]);
  if (error) return json({ error: "Could not load products." }, 500);

  const lines = [];
  for (const [id, qty] of qtyById) {
    const p = products?.find((x) => x.id === id);
    if (!p || !p.active) return json({ error: "A product in your cart is no longer available." }, 409);
    if (p.stock < qty) return json({ error: `Only ${p.stock} left of ${p.name}.` }, 409);
    lines.push({ product_id: p.id, name: p.name, price: effPrice(p), qty });
  }
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);

  let discount = 0;
  let promoCode: string | null = null;
  let promoId: number | null = null;
  const rawCode = clean(body?.promo_code, 24).toUpperCase();
  if (rawCode) {
    const r = await checkPromo(rawCode, subtotal);
    if (!r.ok) return json({ error: r.error }, 400);
    // count the use atomically so a limited code can't be used more often than allowed
    const ok = await redeemPromo(r.promo);
    if (!ok) return json({ error: "This promo code has just run out." }, 409);
    discount = r.discount; promoCode = rawCode; promoId = r.promo.id;
  }
  const total = subtotal - discount;

  const { data: order, error: oErr } = await db.from("orders")
    .insert({ ...customer, total, subtotal, discount, promo_code: promoCode, user_id: userId }).select().single();
  if (oErr || !order) {
    if (promoId) await unredeemPromo(promoId);
    return json({ error: "Could not save your order." }, 500);
  }
  await db.from("order_events").insert({ order_id: order.id, status: "new" });
  const { error: iErr } = await db.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));
  if (iErr) {
    await db.from("orders").delete().eq("id", order.id);
    if (promoId) await unredeemPromo(promoId);
    return json({ error: "Could not save your order." }, 500);
  }

  const s = await getSettings();
  const rows = lines.map((l) =>
    `<tr><td style="padding:6px 0">${esc(l.name)} × ${l.qty}</td><td style="text-align:right">${rwf(l.price * l.qty)}</td></tr>`
  ).join("");
  const discountRow = discount
    ? `<tr><td style="padding:6px 0;color:#15803d">Promo code ${esc(promoCode)}</td><td style="text-align:right;color:#15803d">− ${rwf(discount)}</td></tr>` : "";
  const table = `<table style="width:100%;border-collapse:collapse">${rows}${discountRow}
    <tr><td style="padding-top:10px;border-top:1px solid #e2e8f0;font-weight:700">Total</td>
    <td style="padding-top:10px;border-top:1px solid #e2e8f0;text-align:right;font-weight:700">${rwf(total)}</td></tr></table>`;

  await sendEmail(await shopRecipients(s), `New order ${order.order_number} — ${rwf(total)}`,
    wrap(`New order ${order.order_number}`, `
      <p><b>${esc(customer.customer_name)}</b> · ${esc(customer.phone)}${customer.email ? " · " + esc(customer.email) : ""}</p>
      <p>${customer.fulfilment === "delivery" ? "Delivery to: " + esc(customer.address) : "Pickup at the shop"} · Payment: ${esc(PAYMENT_LABEL[customer.payment_method])}</p>
      <p style="color:#475569">Invoice ${esc(order.invoice_no)}</p>
      ${customer.notes ? `<p>Note: ${esc(customer.notes)}</p>` : ""}
      ${table}
      <p style="margin-top:20px"><a href="https://wa.me/${esc(customer.phone.replace(/\D/g, "").replace(/^0/, "250"))}"
        style="background:#16a34a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Reply on WhatsApp</a></p>`),
    customer.email ?? undefined);

  if (customer.email) {
    await sendEmail([{ email: customer.email, name: customer.customer_name }], `Your Loyal Tech order ${order.order_number}`,
      wrap("Order received", `
        <p>Hi ${esc(customer.customer_name)},</p>
        <p>Thank you for your order! Your invoice number is <b>${esc(order.invoice_no)}</b>. We'll call or WhatsApp you shortly on <b>${esc(customer.phone)}</b> to confirm availability and payment.</p>
        ${table}
        ${trackingLine(req, order.order_number)}
        <p>Questions? WhatsApp us at <a href="https://wa.me/${esc(s.whatsapp)}">${esc(s.phone)}</a>.</p>`), s.email);
  }

  return json({ order_number: order.order_number, invoice_no: order.invoice_no, payment_method: customer.payment_method, total, subtotal, discount, promo_code: promoCode, items: lines });
}


type Promo = { id: number; code: string; kind: "percent" | "fixed"; value: number; min_total: number; max_uses: number | null; used_count: number; expires_at: string | null; active: boolean };

async function checkPromo(code: string, subtotal: number): Promise<{ ok: true; discount: number; promo: Promo } | { ok: false; error: string }> {
  const { data } = await db.from("promo_codes").select("*").eq("code", code).maybeSingle();
  const p = data as Promo | null;
  if (!p || !p.active) return { ok: false, error: "This promo code is not valid." };
  if (p.expires_at && new Date(p.expires_at).getTime() <= Date.now()) return { ok: false, error: "This promo code has expired." };
  if (p.max_uses != null && p.used_count >= p.max_uses) return { ok: false, error: "This promo code has already been used up." };
  if (subtotal < p.min_total) return { ok: false, error: `This code needs an order of at least ${rwf(p.min_total)}.` };
  const raw = p.kind === "percent" ? Math.floor((subtotal * Math.min(p.value, 100)) / 100) : p.value;
  return { ok: true, discount: Math.max(0, Math.min(raw, subtotal)), promo: p };
}

async function redeemPromo(p: Promo): Promise<boolean> {
  // The update itself is the check: it only matches while the counter and the limit still allow one more use.
  let cur: Promo | null = p;
  for (let i = 0; i < 3 && cur; i++) {
    if (cur.max_uses != null && cur.used_count >= cur.max_uses) return false;
    const { data } = await db.from("promo_codes").update({ used_count: cur.used_count + 1 })
      .eq("id", cur.id).eq("used_count", cur.used_count).select("id");
    if (data?.length) return true;
    const { data: fresh } = await db.from("promo_codes").select("*").eq("id", cur.id).maybeSingle();
    cur = fresh as Promo | null;
  }
  return false;
}
async function unredeemPromo(id: number) {
  const { data } = await db.from("promo_codes").select("used_count").eq("id", id).maybeSingle();
  if (data && data.used_count > 0) await db.from("promo_codes").update({ used_count: data.used_count - 1 }).eq("id", id);
}

async function cartSubtotal(rawItems: unknown) {
  const qtyById = new Map<number, number>();
  for (const it of (Array.isArray(rawItems) ? rawItems : []).slice(0, 50) as any[]) {
    const id = Number(it?.product_id), qty = Math.floor(Number(it?.qty));
    if (Number.isInteger(id) && qty > 0 && qty <= 100) qtyById.set(id, (qtyById.get(id) ?? 0) + qty);
  }
  if (!qtyById.size) return 0;
  const { data } = await db.from("products").select("id,price,old_price,sale_ends_at").eq("active", true).in("id", [...qtyById.keys()]);
  return (data ?? []).reduce((s: number, p: any) => s + effPrice(p) * (qtyById.get(p.id) ?? 0), 0);
}

async function promoAction(body: any) {
  const code = clean(body?.code, 24).toUpperCase();
  if (!code) return json({ error: "Enter a promo code." }, 400);
  const subtotal = await cartSubtotal(body?.items);
  if (!subtotal) return json({ error: "Your cart is empty." }, 400);
  const r = await checkPromo(code, subtotal);
  if (!r.ok) return json({ error: r.error }, 400);
  return json({ code, discount: r.discount, subtotal, total: subtotal - r.discount,
    label: r.promo.kind === "percent" ? `${r.promo.value}% off` : `${rwf(r.promo.value)} off` });
}

const PAYMENT_METHODS = ["cash", "momo_mtn", "momo_airtel", "card", "bank"];
const PAYMENT_LABEL: Record<string, string> = { cash: "Cash (on pickup / delivery)", momo_mtn: "MTN Mobile Money", momo_airtel: "Airtel Money", card: "Card", bank: "Bank transfer" };

const STEP_TEXT: Record<string, { title: string; text: (o: any, s: any) => string }> = {
  confirmed: { title: "Order confirmed", text: () => "Good news — your order is confirmed. We are preparing it now." },
  ready: { title: "Order ready", text: (o, s) => o.fulfilment === "delivery"
    ? "Your order is packed and on its way to you. Please keep your phone nearby."
    : `Your order is ready for pickup at ${s.address}. Please bring your phone so we can find your order.` },
  completed: { title: "Order completed", text: (o) => o.fulfilment === "delivery"
    ? "Your order has been delivered. Thank you for shopping with Loyal Tech!" : "Thank you for collecting your order. Enjoy, and tell us how it goes!" },
  cancelled: { title: "Order cancelled", text: () => "Your order has been cancelled. If this is a surprise, please contact us and we will sort it out." },
};

function siteOrigin(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return /^https:\/\/[a-z0-9.-]+$/i.test(o) ? o : (Deno.env.get("SITE_URL") ?? "");
}
function trackingLine(req: Request, orderNumber: string) {
  const site = siteOrigin(req);
  return site ? `<p>Follow your order any time: <a href="${esc(site)}/track?order=${encodeURIComponent(orderNumber)}">${esc(site)}/track</a> (use order number <b>${esc(orderNumber)}</b> and your phone number).</p>` : "";
}

async function trackOrder(body: any, req: Request) {
  if (tooMany(req)) return json({ error: "Too many tries. Please wait a few minutes and try again." }, 429);
  const num = clean(body?.order_number, 20).toUpperCase().replace(/\s+/g, "");
  const phone = digits(body?.phone);
  const notFound = json({ error: "We couldn't find an order with these details. Check the order number and the phone number used when ordering." }, 404);
  if (!/^LT-\d{3,8}$/.test(num) || phone.length < 8) return notFound;
  const { data: o } = await db.from("orders")
    .select("id,order_number,invoice_no,payment_method,customer_name,phone,email,fulfilment,address,notes,total,subtotal,discount,promo_code,status,created_at,order_items(name,price,qty)")
    .eq("order_number", num).maybeSingle();
  if (!o || !sameDigits(digits(o.phone), phone)) return notFound;
  const { data: events } = await db.from("order_events").select("status,note,created_at").eq("order_id", o.id).order("created_at");
  const s = await getSettings();
  const { id: _id, ...order } = o as any;
  return json({ order, events: events ?? [], shop: { name: "Loyal Tech", phone: s.phone, whatsapp: s.whatsapp, email: s.email, address: s.address } });
}

/** Public invoice check (QR code on the PDF). Shows only whether the invoice is real plus basic facts, never names or contact details. */
async function verifyInvoice(body: any, req: Request) {
  if (tooMany(req, 30)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const no = clean(body?.invoice_no, 30).toUpperCase().replace(/\s+/g, "");
  if (!/^INV-\d{4}-\d{5}-[A-Z0-9]{4}$/.test(no)) return json({ valid: false });
  const { data: o } = await db.from("orders").select("invoice_no,created_at,total,status,payment_method,order_items(qty)").eq("invoice_no", no).maybeSingle();
  if (!o) return json({ valid: false });
  const s = await getSettings();
  return json({ valid: true, invoice_no: o.invoice_no, date: o.created_at, total: o.total, status: o.status, payment_method: o.payment_method,
    items: (o.order_items ?? []).reduce((n: number, i: any) => n + i.qty, 0), shop: { name: "Loyal Tech", phone: s.phone } });
}

async function orderStatus(body: any, req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can do this." }, 403);
  const status = String(body?.status ?? "");
  if (!["new", "confirmed", "ready", "completed", "cancelled"].includes(status)) return json({ error: "Unknown status." }, 400);
  const id = clean(body?.order_id, 60);
  const { data: o } = await db.from("orders").select("id,order_number,customer_name,email,fulfilment,status").eq("id", id).maybeSingle();
  if (!o) return json({ error: "Order not found." }, 404);
  if (o.status === status) return json({ ok: true, unchanged: true });
  const { error } = await db.from("orders").update({ status }).eq("id", o.id);
  if (error) return json({ error: "Could not update the order." }, 500);
  await db.from("order_events").insert({ order_id: o.id, status, note: clean(body?.note, 300) || null });
  let emailed = false;
  const step = STEP_TEXT[status];
  if (step && o.email) {
    const s = await getSettings();
    const note = clean(body?.note, 300);
    const r = await sendEmail([{ email: o.email, name: o.customer_name }], `${step.title} — ${o.order_number}`,
      wrap(`${step.title} · ${o.order_number}`, `
        <p>Hi ${esc(o.customer_name)},</p>
        <p>${esc(step.text(o, s))}</p>
        ${note ? `<p style="background:#f1f5f9;padding:10px 14px;border-radius:8px">${esc(note)}</p>` : ""}
        ${trackingLine(req, o.order_number)}
        <p>Questions? WhatsApp us at <a href="https://wa.me/${esc(s.whatsapp)}">${esc(s.phone)}</a>.</p>`), s.email);
    emailed = Boolean((r as any).ok);
    if (!emailed) console.error("order status email failed", (r as any).reason);
  }
  return json({ ok: true, emailed });
}

const REQ_STEP: Record<string, { title: string; text: (r: any) => string }> = {
  sourcing: { title: "We are looking for it", text: () => "Good news — we have started searching for your product. We will contact you as soon as we have a price." },
  quoted: { title: "We found it — here is our price", text: (r) => `We found what you asked for.${r.quote_price ? ` Our price: ${rwf(r.quote_price)}.` : ""} Reply to us on WhatsApp to reserve it.` },
  done: { title: "Request completed", text: () => "Your request is now complete. Thank you for choosing Loyal Tech!" },
  declined: { title: "We could not find it", text: () => "Sorry — we could not source this product right now. Tell us if you would like us to look for an alternative." },
};

async function trackRequest(body: any, req: Request) {
  if (tooMany(req)) return json({ error: "Too many tries. Please wait a few minutes and try again." }, 429);
  const num = clean(body?.request_number, 20).toUpperCase().replace(/\s+/g, "");
  const phone = digits(body?.phone);
  const notFound = json({ error: "We couldn't find a request with these details. Check the request number and the phone number you gave." }, 404);
  if (!/^RQ-\d{4,8}$/.test(num) || phone.length < 8) return notFound;
  const { data: r } = await db.from("product_requests").select("request_number,name,phone,item,budget,condition,status,quote_price,admin_note,created_at").eq("request_number", num).maybeSingle();
  if (!r || !sameDigits(digits(r.phone), phone)) return notFound;
  const s = await getSettings();
  const { phone: _p, ...request } = r as any;
  return json({ request, shop: { name: "Loyal Tech", phone: s.phone, whatsapp: s.whatsapp, email: s.email, address: s.address } });
}

async function requestStatus(body: any, req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can do this." }, 403);
  const id = clean(body?.request_id, 60);
  const { data: r } = await db.from("product_requests").select("id,request_number,name,email,item,status,quote_price,admin_note").eq("id", id).maybeSingle();
  if (!r) return json({ error: "Request not found." }, 404);
  const patch: Record<string, unknown> = {};
  if (body?.status !== undefined) {
    if (!["new", "sourcing", "quoted", "done", "declined"].includes(body.status)) return json({ error: "Unknown status." }, 400);
    patch.status = body.status;
  }
  if (body?.quote_price !== undefined) patch.quote_price = Number(body.quote_price) > 0 ? Math.round(Number(body.quote_price)) : null;
  const note = clean(body?.note, 300);
  if (note) patch.admin_note = note;
  if (!Object.keys(patch).length) return json({ ok: true, unchanged: true });
  const { error } = await db.from("product_requests").update(patch).eq("id", r.id);
  if (error) return json({ error: "Could not update the request." }, 500);
  const next = { ...r, ...patch } as any;
  let emailed = false, reason = "";
  const statusChanged = patch.status && patch.status !== r.status;
  const step = REQ_STEP[next.status];
  if (statusChanged && step && r.email) {
    const s = await getSettings();
    const site = siteOrigin(req);
    const out: any = await sendEmail([{ email: r.email, name: r.name }], `${step.title} — ${r.request_number}`,
      wrap(`${step.title} · ${r.request_number}`, `
        <p>Hi ${esc(r.name)},</p>
        <p><b>${esc(r.item)}</b></p>
        <p>${esc(step.text(next))}</p>
        ${note ? `<p style="background:#f1f5f9;padding:10px 14px;border-radius:8px">${esc(note)}</p>` : ""}
        ${site ? `<p>Follow your request: <a href="${esc(site)}/track?request=${encodeURIComponent(r.request_number)}">${esc(site)}/track</a></p>` : ""}
        <p>Questions? WhatsApp us at <a href="https://wa.me/${esc(s.whatsapp)}">${esc(s.phone)}</a>.</p>`), s.email);
    emailed = Boolean(out.ok); reason = out.reason ?? "";
  }
  return json({ ok: true, emailed, reason, hasEmail: Boolean(r.email) });
}

async function emailTest(req: Request) {
  if (!(await isAdmin(req))) return json({ error: "Only shop admins can do this." }, 403);
  const s = await getSettings();
  const to = await shopRecipients(s);
  const out: any = await sendEmail(to, "Loyal Tech test email",
    wrap("Email test", `<p>If you can read this, order and request emails are working. 🎉</p><p>Sent to: <b>${esc(to.map((t) => t.email).join(", "))}</b></p>`));
  return json({ ok: Boolean(out.ok), to: to.map((t) => t.email).join(", "), reason: out.reason ?? "" });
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
  await sendEmail(await shopRecipients(s), `New message: ${msg.subject ?? "Website enquiry"}`,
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
    const gates: Record<string, [number, number]> = { place_order: [10, 3600], request: [6, 3600], contact: [6, 3600], identify: [15, 3600], assistant: [60, 3600], verify_invoice: [40, 600], track_order: [30, 600], track_request: [30, 600] };
    const gate = gates[String(body?.action)];
    if (gate && !(await allow(req, String(body.action), gate[0], gate[1]))) return slowDown();
    // The same email address can't be used to flood one person's inbox with our emails.
    const mailTo = clean(body?.customer?.email ?? body?.email, 120).toLowerCase();
    if (mailTo && ["place_order", "request"].includes(String(body?.action)) && !(await allow(req, "mail", 5, 3600, mailTo))) return slowDown();
    if (body?.action === "place_order") return await placeOrder(body, await userIdFrom(req), req);
    if (body?.action === "check_promo") return await promoAction(body);
    if (body?.action === "track_order") return await trackOrder(body, req);
    if (body?.action === "track_request") return await trackRequest(body, req);
    if (body?.action === "request_status") return await requestStatus(body, req);
    if (body?.action === "email_test") return await emailTest(req);
    if (body?.action === "gemini_status") return await geminiStatus(req);
    if (body?.action === "verify_invoice") return await verifyInvoice(body, req);
    if (body?.action === "order_status") return await orderStatus(body, req);
    if (body?.action === "contact") return await contact(body);
    if (body?.action === "request") return await productRequest(body, await userIdFrom(req), req);
    if (body?.action === "identify") return await identify(body);
    if (body?.action === "assistant") return await assistant(body, req);
    if (body?.action === "describe_product") return await describeProduct(body, req);
    if (body?.action === "cloudinary_sign") return await cloudinarySign(req);
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try WhatsApp." }, 500);
  }
});
