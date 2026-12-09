const crypto = require("crypto");
const { getJSON, setJSON, parseCookies, readBody, todayStr, touchDailyStreak } = require("./_store");

const LB_KEY = "serpent:leaderboard";

module.exports = async (req, res) => {
  if (req.method === "GET") {
    const lb = (await getJSON(LB_KEY, [])) || [];
    res.status(200).json(lb.slice(0, 20));
    return;
  }

  if (req.method === "POST") {
    const data = await readBody(req);
    const cookies = parseCookies(req);
    const uid = String(data.uid || cookies.serpent_uid || crypto.randomUUID()).slice(0, 64);

    const profKey = `serpent:profile:${uid}`;
    const profile = (await getJSON(profKey)) || {
      uid,
      name: "",
      bestScore: 0,
      gamesPlayed: 0,
      wins: 0,
      winStreak: 0,
      bestWinStreak: 0,
      dailyStreak: 0,
      lastPlayDate: "",
    };

    const name = (typeof data.name === "string" && data.name.trim() ? data.name.trim() : profile.name || "Anon").slice(0, 14);
    profile.name = name;
    touchDailyStreak(profile);
    const score = Math.max(0, Math.floor(Number(data.score) || 0));
    if (score > profile.bestScore) profile.bestScore = score;
    await setJSON(profKey, profile);

    const lb = (await getJSON(LB_KEY, [])) || [];
    lb.push({
      uid,
      name,
      score,
      diff: String(data.diff || "Standard").slice(0, 16),
      mode: String(data.mode || "Rift").slice(0, 16),
      combo: Math.max(1, Math.floor(Number(data.combo) || 1)),
      length: Math.max(4, Math.floor(Number(data.length) || 4)),
      winStreak: profile.winStreak || 0,
      dailyStreak: profile.dailyStreak || 1,
      date: todayStr(),
    });
    lb.sort((a, b) => b.score - a.score || b.combo - a.combo);
    const trimmed = lb.slice(0, 30);
    await setJSON(LB_KEY, trimmed);

    res.status(200).json(trimmed.slice(0, 20));
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
};
