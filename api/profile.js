const crypto = require("crypto");
const { getJSON, setJSON, parseCookies, readBody, touchDailyStreak } = require("./_store");

module.exports = async (req, res) => {
  const cookies = parseCookies(req);
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET") {
    const uid = url.searchParams.get("uid") || cookies.serpent_uid || crypto.randomUUID();
    const key = `serpent:profile:${uid}`;
    let profile = await getJSON(key);
    if (!profile) {
      profile = {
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
      await setJSON(key, profile);
    }
    res.setHeader("Set-Cookie", `serpent_uid=${encodeURIComponent(uid)}; Path=/; Max-Age=31536000; SameSite=Lax`);
    res.status(200).json(profile);
    return;
  }

  if (req.method === "POST") {
    const data = await readBody(req);
    const uid = String(data.uid || cookies.serpent_uid || crypto.randomUUID()).slice(0, 64);
    const key = `serpent:profile:${uid}`;
    let profile = (await getJSON(key)) || {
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

    if (typeof data.name === "string" && data.name.trim()) {
      profile.name = data.name.trim().slice(0, 14);
    }
    if (data.played) {
      profile.gamesPlayed = (profile.gamesPlayed || 0) + 1;
      touchDailyStreak(profile);
    }
    if (typeof data.score === "number" && data.score > (profile.bestScore || 0)) {
      profile.bestScore = data.score;
    }

    await setJSON(key, profile);
    res.setHeader("Set-Cookie", `serpent_uid=${encodeURIComponent(uid)}; Path=/; Max-Age=31536000; SameSite=Lax`);
    res.status(200).json(profile);
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
};
