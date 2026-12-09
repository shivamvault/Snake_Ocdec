const crypto = require("crypto");
const { getJSON, setJSON, readBody } = require("./_store");

const CHAT_TTL_SEC = 86400; // 24h

module.exports = async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const room = String(url.searchParams.get("room") || "global")
    .trim()
    .toUpperCase()
    .slice(0, 12) || "GLOBAL";
  const key = `serpent:chat:${room}`;

  if (req.method === "GET") {
    const msgs = (await getJSON(key, [])) || [];
    res.status(200).json(msgs.slice(-40));
    return;
  }

  if (req.method === "POST") {
    const data = await readBody(req);
    const msgRoom = String(data.room || room)
      .trim()
      .toUpperCase()
      .slice(0, 12) || "GLOBAL";
    const msgKey = `serpent:chat:${msgRoom}`;
    const text = String(data.text || "").trim().slice(0, 160);
    if (!text) {
      res.status(400).json({ error: "Empty message." });
      return;
    }
    const name = String(data.name || "Player").trim().slice(0, 14) || "Player";
    const uid = String(data.uid || "").slice(0, 64);
    const msgs = (await getJSON(msgKey, [])) || [];
    const msgObj = {
      id: crypto.randomUUID(),
      uid,
      name,
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    if (data.challengeCode) {
      msgObj.challengeCode = String(data.challengeCode).trim().toUpperCase().slice(0, 6);
      msgObj.diff = String(data.diff || "standard").slice(0, 16);
      msgObj.mode = String(data.mode || "rift").slice(0, 16);
    }
    msgs.push(msgObj);
    const trimmed = msgs.slice(-40);
    await setJSON(msgKey, trimmed, CHAT_TTL_SEC);
    res.status(200).json(trimmed);
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
};
