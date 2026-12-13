const TELEGRAM_API = "https://api.telegram.org";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS },
  });

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost({ request, env }) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    return json({ ok: false, error: "Telegram is not configured." }, 503);
  }

  let data = {};
  try {
    const type = request.headers.get("content-type") || "";
    data = type.includes("application/json")
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());
  } catch {
    return json({ ok: false, error: "Invalid payload." }, 400);
  }

  if (data.company_website) return json({ ok: true }); // honeypot

  const name = String(data.name || "").trim().slice(0, 200);
  const contact = String(data.email || data.contact || "").trim().slice(0, 200);
  const message = String(data.message || "").trim().slice(0, 2000);

  if (!name || !contact) {
    return json({ ok: false, error: "Name and contact are required." }, 400);
  }

  const text = [
    "🐕 <b>New lead — underdog-ekb</b>",
    "",
    `<b>Name:</b> ${esc(name)}`,
    `<b>Contact:</b> ${esc(contact)}`,
    ...(message ? [`<b>Message:</b> ${esc(message)}`] : []),
    "",
    `<i>${new Date().toISOString()}</i>`,
  ].join("\n");

  const res = await fetch(`${TELEGRAM_API}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.ok) {
    return json({ ok: false, error: result.description || "Telegram rejected the message." }, 502);
  }
  return json({ ok: true });
}
