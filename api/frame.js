// The chat window for one business, served at /chat/<id> (see vercel.json).
// It opens inside the chat bubble on the business's website, or on its own as
// a chat page you can link to. Browsers only let the websites listed in the
// business's "allowedDomains" show it inside a frame.
import crypto from "node:crypto";
import { loadClient, publicConfig } from "../lib/clients.js";
import { alertsReady } from "../lib/alerts.js";
import renderFrame from "../lib/frame-template.js";

function businessId(req) {
  if (req.query && typeof req.query.b === "string") return req.query.b;
  try {
    const url = new URL(req.url || "/", "http://localhost");
    const fromPath = url.pathname.match(/^\/chat\/([^/]+)\/?$/);
    return url.searchParams.get("b") || (fromPath ? decodeURIComponent(fromPath[1]) : "");
  } catch {
    return "";
  }
}

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Chat not available</title></head>
<body style="margin:0;display:grid;place-items:center;min-height:100vh;font:15px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#16202c;background:#f6f7f9;text-align:center;padding:24px;box-sizing:border-box">
<div><h1 style="font-size:18px;margin:0 0 6px">This chat isn't available right now</h1><p style="margin:0;color:#5b6675">Please contact the business directly.</p></div></body></html>`;

export default function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");

  const client = loadClient(businessId(req).trim().toLowerCase());
  if (!client || !client.enabled) return res.status(404).send(NOT_FOUND);

  const nonce = crypto.randomBytes(16).toString("base64");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'none'",
      `script-src 'nonce-${nonce}'`,
      `style-src 'nonce-${nonce}'`,
      "connect-src 'self'",
      "img-src 'self' data:",
      "base-uri 'none'",
      "form-action 'none'",
      `frame-ancestors ${["'self'"].concat(client.domains).join(" ")}`,
    ].join("; "),
  );
  return res.status(200).send(renderFrame({ nonce, config: publicConfig(client, { alerts: alertsReady(client) }) }));
}
