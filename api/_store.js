// Shared storage helper: uses Upstash/Vercel KV REST API when configured,
// and falls back to globalThis in-memory store for local dev / zero-config previews.

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

if (!globalThis.__serpentMem) {
  globalThis.__serpentMem = new Map();
}

async function kvCommand(args) {
  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`KV error ${res.status}`);
  const data = await res.json();
  return data.result;
}

async function getJSON(key, fallback = null) {
  if (KV_URL && KV_TOKEN) {
    try {
      const raw = await kvCommand(["GET", key]);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }
  const hit = globalThis.__serpentMem.get(key);
  return hit !== undefined ? hit : fallback;
}

async function setJSON(key, value, ttlSeconds = null) {
  if (KV_URL && KV_TOKEN) {
    try {
      const args = ttlSeconds
        ? ["SET", key, JSON.stringify(value), "EX", String(ttlSeconds)]
        : ["SET", key, JSON.stringify(value)];
      await kvCommand(args);
      return;
    } catch (_) {}
  }
  globalThis.__serpentMem.set(key, value);
}

function parseCookies(req) {
  const list = {};
  const rc = req.headers.cookie;
  if (!rc) return list;
  rc.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    const key = parts.shift().trim();
    if (key) list[key] = decodeURIComponent(parts.join("="));
  });
  return list;
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 65536) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (_) {
        resolve({});
      }
    });
  });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayStr() {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

function touchDailyStreak(profile) {
  const today = todayStr();
  if (profile.lastPlayDate === today) return;
  if (profile.lastPlayDate === yesterdayStr()) {
    profile.dailyStreak = (profile.dailyStreak || 0) + 1;
  } else {
    profile.dailyStreak = 1;
  }
  profile.lastPlayDate = today;
}

module.exports = {
  getJSON,
  setJSON,
  parseCookies,
  readBody,
  todayStr,
  touchDailyStreak,
};
