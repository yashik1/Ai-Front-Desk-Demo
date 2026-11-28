// Per-business settings for the website chat bubble.
// Each business is one file: clients/<id>.json (see clients/_template.json).
// The repo is public, so these files hold only what's already public on the
// business's website. Owner email addresses go in Vercel settings instead.
import fs from "node:fs";
import path from "node:path";

const ID_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const HOST_RE = /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*(:\d{1,5})?$/;
const DEFAULT_COLOR = "#0b7a83";
const DEFAULT_TIME_ZONE = "America/Toronto";

export const LIMITS = { name: 120, type: 160, hours: 2000, services: 4000, policies: 4000, handoff: 200, site: 12000 };

const cache = new Map();

export function validId(id) {
  return typeof id === "string" && ID_RE.test(id);
}

// Strings or arrays of lines (easier to write in JSON) become one trimmed string.
function text(value, max) {
  const s = Array.isArray(value) ? value.filter((v) => typeof v === "string").join("\n") : value;
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

function channel(hex) {
  const v = parseInt(hex, 16) / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function luminance(color) {
  return 0.2126 * channel(color.slice(1, 3)) + 0.7152 * channel(color.slice(3, 5)) + 0.0722 * channel(color.slice(5, 7));
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// "bellaforno.com" also allows "www.bellaforno.com". "*.bellaforno.com" allows every subdomain.
// Full origins ("http://localhost:8080") are kept as they are.
function readDomains(raw) {
  const out = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (typeof entry !== "string") continue;
    let value = entry.trim().toLowerCase().replace(/\/+$/, "");
    let scheme = "https";
    const m = value.match(/^(https?):\/\/(.*)$/);
    if (m) {
      scheme = m[1];
      value = m[2];
    }
    if (!HOST_RE.test(value)) continue;
    out.push(`${scheme}://${value}`);
    if (!m && !value.startsWith("*.") && !value.startsWith("www.") && !value.includes(":") && value.includes(".")) {
      out.push(`${scheme}://www.${value}`);
    }
  }
  return [...new Set(out)].slice(0, 20);
}

function readTimeZone(tz) {
  if (typeof tz !== "string" || !tz) return DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

function initials(name) {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join("") || "AI").toUpperCase();
}

function normalize(id, raw) {
  const name = text(raw.name, LIMITS.name) || id;
  const color = COLOR_RE.test(raw.color || "") ? raw.color.toLowerCase() : DEFAULT_COLOR;
  return {
    id,
    enabled: raw.enabled !== false,
    business: {
      name,
      type: text(raw.type, LIMITS.type) || "small business",
      hours: text(raw.hours, LIMITS.hours),
      services: text(raw.services, LIMITS.services),
      policies: text(raw.policies, LIMITS.policies),
      handoff: text(raw.handoff, LIMITS.handoff) || "the owner",
      site: text(raw.site, LIMITS.site),
    },
    greeting: text(raw.greeting, 300) || `Hi! I'm the virtual assistant for ${name}. How can I help you today?`,
    quickReplies: (Array.isArray(raw.quickReplies) ? raw.quickReplies : []).map((q) => text(q, 80)).filter(Boolean).slice(0, 4),
    phone: text(raw.phone, 40),
    color,
    onColor: contrast(color, "#ffffff") >= contrast(color, "#111111") ? "#ffffff" : "#111111",
    brandText: contrast(color, "#ffffff") >= 4.5 ? color : "#16202c",
    initials: initials(name),
    domains: readDomains(raw.allowedDomains),
    timeZone: readTimeZone(raw.timeZone),
  };
}

export function loadClient(id) {
  if (!validId(id)) return null;
  if (cache.has(id)) return cache.get(id);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "clients", `${id}.json`), "utf8"));
  } catch (error) {
    if (error && error.code !== "ENOENT") console.error(`[clients] ${id}.json could not be read:`, error.message);
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const client = normalize(id, raw);
  cache.set(id, client);
  return client;
}

// What the chat bubble and chat window may see. No email addresses.
export function publicConfig(client, { alerts = false } = {}) {
  return {
    id: client.id,
    enabled: client.enabled,
    name: client.business.name,
    greeting: client.greeting,
    quickReplies: client.quickReplies,
    phone: client.phone,
    color: client.color,
    onColor: client.onColor,
    brandText: client.brandText,
    initials: client.initials,
    domains: client.domains,
    alerts,
  };
}
