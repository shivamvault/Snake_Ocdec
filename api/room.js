const crypto = require("crypto");
const { getJSON, setJSON, readBody, touchDailyStreak } = require("./_store");

const ROOM_TTL_SEC = 1800; // 30 min

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function finishMatchIfReady(room) {
  if (room.status !== "playing") return;
  const alivePlayers = room.players.filter((p) => p.alive);
  if (alivePlayers.length <= 1) {
    room.status = "finished";
    const ranked = [...room.players].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      return b.score - a.score;
    });
    const winner = ranked[0];
    room.winnerUid = winner ? winner.uid : null;
    room.winnerName = winner ? winner.name : "No one";
    room.rankings = ranked.map((p, idx) => ({
      rank: idx + 1,
      uid: p.uid,
      name: p.name,
      score: p.score,
      length: p.length,
      alive: p.alive,
    }));

    for (const p of room.players) {
      const profKey = `serpent:profile:${p.uid}`;
      const prof = (await getJSON(profKey)) || {
        uid: p.uid,
        name: p.name,
        bestScore: 0,
        gamesPlayed: 0,
        wins: 0,
        winStreak: 0,
        bestWinStreak: 0,
        dailyStreak: 0,
        lastPlayDate: "",
      };
      prof.gamesPlayed = (prof.gamesPlayed || 0) + 1;
      touchDailyStreak(prof);
      if (p.score > prof.bestScore) prof.bestScore = p.score;
      if (winner && p.uid === winner.uid) {
        prof.wins = (prof.wins || 0) + 1;
        prof.winStreak = (prof.winStreak || 0) + 1;
        prof.bestWinStreak = Math.max(prof.bestWinStreak || 0, prof.winStreak);
        p.winStreak = prof.winStreak;
      } else {
        prof.winStreak = 0;
        p.winStreak = 0;
      }
      p.ready = false;
      await setJSON(profKey, prof);
    }
  }
}

module.exports = async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET") {
    const code = String(url.searchParams.get("code") || "").trim().toUpperCase();
    const room = await getJSON(`serpent:room:${code}`);
    if (!room) {
      res.status(404).json({ error: "Room not found." });
      return;
    }
    res.status(200).json(room);
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const data = await readBody(req);
  const action = data.action;
  const uid = String(data.uid || crypto.randomUUID()).slice(0, 64);
  const name = String(data.name || "Player").trim().slice(0, 14) || "Player";

  if (action === "create") {
    let code = genCode();
    while (await getJSON(`serpent:room:${code}`)) code = genCode();
    const prof = (await getJSON(`serpent:profile:${uid}`)) || { winStreak: 0 };

    const room = {
      code,
      maxPlayers: 2,
      hostUid: uid,
      diff: data.diff || "standard",
      mode: data.mode || "rift",
      status: "lobby",
      matchId: 0,
      winnerUid: null,
      winnerName: null,
      rankings: [],
      players: [
        {
          uid,
          name,
          ready: true,
          score: 0,
          length: 4,
          combo: 1,
          alive: true,
          winStreak: prof.winStreak || 0,
        },
      ],
    };
    await setJSON(`serpent:room:${code}`, room, ROOM_TTL_SEC);
    res.status(200).json(room);
    return;
  }

  const code = String(data.code || "").trim().toUpperCase();
  const roomKey = `serpent:room:${code}`;
  const room = await getJSON(roomKey);
  if (!room) {
    res.status(404).json({ error: "Room code not found." });
    return;
  }

  if (action === "join") {
    const existing = room.players.find((p) => p.uid === uid);
    if (!existing) {
      if (room.status === "playing") {
        res.status(409).json({ error: "Match already in progress." });
        return;
      }
      if (room.players.length >= 2) {
        res.status(409).json({ error: "1v1 room is full." });
        return;
      }
      const prof = (await getJSON(`serpent:profile:${uid}`)) || { winStreak: 0 };
      room.players.push({
        uid,
        name,
        ready: false,
        score: 0,
        length: 4,
        combo: 1,
        alive: true,
        winStreak: prof.winStreak || 0,
      });
    } else {
      existing.name = name;
    }
    await setJSON(roomKey, room, ROOM_TTL_SEC);
    res.status(200).json(room);
    return;
  }

  const player = room.players.find((p) => p.uid === uid);
  if (!player) {
    res.status(403).json({ error: "Not in this room." });
    return;
  }

  if (action === "ready") {
    if (room.status === "lobby") player.ready = !player.ready;
  } else if (action === "start") {
    if (room.hostUid === uid && room.players.length === 2) {
      room.status = "playing";
      room.matchId = (room.matchId || 0) + 1;
      room.winnerUid = null;
      room.winnerName = null;
      room.rankings = [];
      for (const p of room.players) {
        p.score = 0;
        p.length = 4;
        p.combo = 1;
        p.alive = true;
      }
    }
  } else if (action === "update") {
    if (room.status === "playing") {
      player.score = Math.max(0, Math.floor(Number(data.score) || 0));
      player.length = Math.max(4, Math.floor(Number(data.length) || 4));
      player.combo = Math.max(1, Math.floor(Number(data.combo) || 1));
      if (data.alive === false) player.alive = false;
      await finishMatchIfReady(room);
    }
  } else if (action === "rematch") {
    room.status = "lobby";
    for (const p of room.players) {
      p.ready = p.uid === room.hostUid;
      p.score = 0;
      p.length = 4;
      p.combo = 1;
      p.alive = true;
    }
  } else if (action === "leave") {
    room.players = room.players.filter((p) => p.uid !== uid);
    if (room.players.length > 0 && room.hostUid === uid) {
      room.hostUid = room.players[0].uid;
    }
    if (room.status === "playing") await finishMatchIfReady(room);
  }

  await setJSON(roomKey, room, ROOM_TTL_SEC);
  res.status(200).json(room);
};
