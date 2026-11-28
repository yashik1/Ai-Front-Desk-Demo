// Emails the business owner when the website chat takes a booking, order or
// message, or needs a person. Sent through Resend (resend.com).
// Vercel settings:
//   RESEND_API_KEY              required to send
//   ALERT_EMAIL_<ID>            owner email(s) for one business, comma separated.
//                               <ID> is the file name in clients/ in capitals with
//                               dashes as underscores: bella-forno -> ALERT_EMAIL_BELLA_FORNO
//   ALERT_EMAIL                 fallback for businesses without their own
//   ALERT_FROM                  sender, e.g. "Front Desk <alerts@yourdomain.com>".
//                               Without it, Resend's test sender is used, which only
//                               delivers to the email on your Resend account.
const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "AI Front Desk <onboarding@resend.dev>";
const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

const LABELS = {
  booking: "New booking",
  order: "New order",
  message: "New message",
  handoff: "Needs a person now",
};

function envName(id) {
  return `ALERT_EMAIL_${id.toUpperCase().replace(/-/g, "_")}`;
}

export function alertRecipients(client) {
  const raw = process.env[envName(client.id)] || process.env.ALERT_EMAIL || "";
  return [...new Set(raw.split(",").map((s) => s.trim()).filter((s) => EMAIL_RE.test(s)))].slice(0, 5);
}

export function alertsReady(client) {
  return Boolean(process.env.RESEND_API_KEY) && alertRecipients(client).length > 0;
}

function oneLine(s) {
  return String(s || "").replace(/[\r\n]+/g, " ").trim();
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function when(timeZone) {
  try {
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

export function buildAlert({ client, event, greeting, messages, reply }) {
  const label = LABELS[event.type] || "New message";
  const name = client.business.name;
  const subject = oneLine(`${event.type === "handoff" ? "URGENT: " : ""}${label}: ${event.title} (${name})`).slice(0, 180);
  const lines = [{ who: "Assistant", text: greeting }]
    .concat(messages.map((m) => ({ who: m.role === "user" ? "Customer" : "Assistant", text: m.content })))
    .concat(reply ? [{ who: "Assistant", text: reply }] : [])
    .slice(-30);
  const time = when(client.timeZone);
  const tel = event.phone.replace(/[^\d+]/g, "");
  const accent = event.type === "handoff" ? "#b42318" : client.color;

  const rows = [
    ["Customer", esc(event.name) || "Not given"],
    ["Phone", event.phone ? (tel.length >= 7 ? `<a href="tel:${esc(tel)}" style="color:#16202c">${esc(event.phone)}</a>` : esc(event.phone)) : "Not given"],
    ["When", esc(time)],
    ["Details", esc(event.details)],
  ];

  const html = `<!doctype html><html><body style="margin:0;padding:24px 16px;background:#f6f7f9">
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;border-top:5px solid ${accent};padding:20px 22px;color:#16202c">
<div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:${event.type === "handoff" ? "#b42318" : "#5b6675"};font-weight:bold">${esc(label)} · ${esc(name)}</div>
<h1 style="font-size:20px;line-height:1.3;margin:6px 0 16px">${esc(event.title)}</h1>
${event.type === "handoff" ? '<p style="margin:0 0 16px;padding:10px 12px;border-radius:8px;background:#fdecea;color:#8a1c12;font-size:14px">The customer asked for a person or has an urgent problem. Please contact them as soon as you can.</p>' : ""}
<table role="presentation" style="border-collapse:collapse;width:100%;font-size:14px;line-height:1.5">
${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5b6675;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;vertical-align:top">${v}</td></tr>`).join("\n")}
</table>
<h2 style="font-size:14px;margin:22px 0 8px">Conversation</h2>
<div style="font-size:14px;line-height:1.5;background:#f6f7f9;border-radius:8px;padding:12px 14px">
${lines.map((l) => `<p style="margin:0 0 8px"><b>${l.who}:</b> ${esc(l.text)}</p>`).join("\n")}
</div>
<p style="font-size:12px;color:#5b6675;margin:18px 0 0">Sent by the AI assistant on your website chat.</p>
</div></body></html>`;

  const text = [
    `${label}: ${event.title}`,
    `${name}`,
    "",
    `Customer: ${event.name || "Not given"}`,
    `Phone: ${event.phone || "Not given"}`,
    `When: ${time}`,
    `Details: ${event.details}`,
    "",
    "Conversation:",
    ...lines.map((l) => `${l.who}: ${l.text}`),
  ].join("\n");

  return { subject, html, text };
}

// Never throws: a failed email must not break the customer's chat.
export async function sendAlert({ client, event, greeting, messages, reply }) {
  if (!alertsReady(client)) {
    console.warn(`[alerts] ${client.id}: ${event.type} not emailed, email alerts are not set up`);
    return { sent: false, reason: "not_configured" };
  }
  const from = oneLine(process.env.ALERT_FROM) || DEFAULT_FROM;
  const { subject, html, text } = buildAlert({ client, event, greeting, messages, reply });
  try {
    const r = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: alertRecipients(client), subject, html, text }),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => "");
      console.error(`[alerts] ${client.id}: Resend ${r.status} ${detail.slice(0, 300)}`);
      return { sent: false, reason: "send_failed", status: r.status };
    }
    return { sent: true };
  } catch (error) {
    console.error(`[alerts] ${client.id}: ${error && error.message}`);
    return { sent: false, reason: "send_failed" };
  }
}
