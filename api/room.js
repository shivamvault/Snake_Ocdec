const crypto = require("crypto");
const { getJSON, setJSON, readBody, touchDailyStreak } = require("./_store");

const ROOM_TTL_SEC = 1800; // 30 min
const MAX_PLAYERS = 10;
const MIN_PLAYERS = 2;

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function playerLiveKey(code, uid) {
  return `serpent:room:${code}:p:${uid}`;
}

async function hydratePlayers(room) {
  const updatedPlayers = await Promise.all(
    room.players.map(async (p) => {
      const live = await getJSON(playerLiveKey(room.code, p.uid));
      if (live && live.matchId === room.matchId) {
        return {
          ...p,
          score: live.score,
          length: live.length,
          combo: live.combo,
          alive: live.alive,
          seq: live.seq || 0,
        };
      }
      return p;
    })
  );
  room.players = updatedPlayers;
  return room;
}

async function resetPlayerLiveStates(room) {
  await Promise.all(
    room.players.map((p) =>
      setJSON(
        playerLiveKey(room.code, p.uid),
        {
          matchId: room.matchId,
          score: 0,
          length: 4,
          combo: 1,
          alive: true,
          seq: 0,
        },
        ROOM_TTL_SEC
      )
    )
  );
}

async function finishMatchIfReady(room) {
  if (room.status !== "playing") return false;
  await hydratePlayers(room);
  const alivePlayers = room.players.filter((p) => p.alive);
  if (alivePlayers.length <= 1) {
    room.status = "finished";
    const ranked = [...room.players].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.length !== a.length) return b.length - a.length;
      return (b.combo || 1) - (a.combo || 1);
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
      combo: p.combo || 1,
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
      if (room.players.length >= MIN_PLAYERS && winner && p.uid === winner.uid) {
        prof.wins = (prof.wins || 0) + 1;
        prof.winStreak = (prof.winStreak || 0) + 1;
        prof.bestWinStreak = Math.max(prof.bestWinStreak || 0, prof.winStreak);
        p.winStreak = prof.winStreak;
      } else {
        prof.winStreak = 0;
        p.winStreak = 0;
      }
      p.ready = p.uid === room.hostUid;
      await setJSON(profKey, prof);
    }
    return true;
  }
  return false;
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
    if (room.status === "playing") {
      await hydratePlayers(room);
    }
    room.serverTime = Date.now();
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
    const allowedSizes = [18, 24, 30];
    const reqSize = Number(data.boardSize);
    const boardSize = allowedSizes.includes(reqSize) ? reqSize : 24;

    const room = {
      code,
      maxPlayers: MAX_PLAYERS,
      minPlayers: MIN_PLAYERS,
      hostUid: uid,
      diff: data.diff || "standard",
      mode: data.mode || "rift",
      boardSize,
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
      serverTime: Date.now(),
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
      if (room.players.length >= MAX_PLAYERS) {
        res.status(409).json({ error: `Room is full (max ${MAX_PLAYERS} players).` });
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
    room.maxPlayers = MAX_PLAYERS;
    room.minPlayers = MIN_PLAYERS;
    room.serverTime = Date.now();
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
    if (room.status === "lobby" && room.hostUid !== uid) {
      player.ready = !player.ready;
      room.serverTime = Date.now();
      await setJSON(roomKey, room, ROOM_TTL_SEC);
    }
    res.status(200).json(room);
    return;
  }

  if (action === "start") {
    if (room.hostUid !== uid) {
      res.status(403).json({ error: "Only the host can start the match." });
      return;
    }
    if (room.status === "playing") {
      res.status(409).json({ error: "Match already in progress." });
      return;
    }
    if (room.players.length < MIN_PLAYERS) {
      res.status(400).json({ error: `Need at least ${MIN_PLAYERS} players to start.` });
      return;
    }
    const allReady = room.players.every((p) => p.uid === room.hostUid || p.ready);
    if (!allReady) {
      res.status(400).json({ error: "All players must be Ready before starting." });
      return;
    }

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
    await resetPlayerLiveStates(room);
    room.serverTime = Date.now();
    await setJSON(roomKey, room, ROOM_TTL_SEC);
    res.status(200).json(room);
    return;
  }

  if (action === "update") {
    if (room.status === "playing") {
      const reqMatchId = Number(data.matchId || 0);
      if (reqMatchId && reqMatchId !== room.matchId) {
        room.serverTime = Date.now();
        res.status(200).json(room);
        return;
      }
      const seq = Math.max(0, Math.floor(Number(data.seq) || 0));
      const pKey = playerLiveKey(code, uid);
      const prevLive = await getJSON(pKey);
      const sameMatch = prevLive && prevLive.matchId === room.matchId;

      // Strict rule: once eliminated in a match, score/alive cannot be reverted
      if (sameMatch && prevLive.alive === false) {
        await hydratePlayers(room);
        room.serverTime = Date.now();
        res.status(200).json(room);
        return;
      }

      if (!sameMatch || seq >= (prevLive.seq || 0)) {
        const prevScore = sameMatch ? prevLive.score || 0 : 0;
        const prevLength = sameMatch ? prevLive.length || 4 : 4;
        const nextLive = {
          matchId: room.matchId,
          score: Math.max(prevScore, Math.floor(Number(data.score) || 0)),
          length: Math.max(prevLength, Math.floor(Number(data.length) || 4)),
          combo: Math.max(1, Math.floor(Number(data.combo) || 1)),
          alive: data.alive === false ? false : true,
          seq,
        };
        await setJSON(pKey, nextLive, ROOM_TTL_SEC);
      }

      await hydratePlayers(room);
      if (data.alive === false) {
        const finished = await finishMatchIfReady(room);
        if (finished) {
          room.serverTime = Date.now();
          await setJSON(roomKey, room, ROOM_TTL_SEC);
        }
      }
    }
    room.serverTime = Date.now();
    res.status(200).json(room);
    return;
  }

  if (action === "rematch") {
    if (room.hostUid !== uid) {
      res.status(403).json({ error: "Only the host can start a rematch." });
      return;
    }
    room.status = "lobby";
    for (const p of room.players) {
      p.ready = p.uid === room.hostUid;
      p.score = 0;
      p.length = 4;
      p.combo = 1;
      p.alive = true;
    }
    await resetPlayerLiveStates(room);
    room.serverTime = Date.now();
    await setJSON(roomKey, room, ROOM_TTL_SEC);
    res.status(200).json(room);
    return;
  }

  if (action === "leave") {
    room.players = room.players.filter((p) => p.uid !== uid);
    if (room.players.length > 0 && room.hostUid === uid) {
      room.hostUid = room.players[0].uid;
      room.players[0].ready = true;
    }
    if (room.status === "playing") {
      await finishMatchIfReady(room);
    }
    room.serverTime = Date.now();
    await setJSON(roomKey, room, ROOM_TTL_SEC);
    res.status(200).json(room);
    return;
  }

  room.serverTime = Date.now();
  res.status(200).json(room);
};
