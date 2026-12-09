(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const bgCanvas = document.getElementById("bgCanvas");
  const bgCtx = bgCanvas.getContext("2d");

  // HUD elements
  const hudModeLabel = document.getElementById("hudModeLabel");
  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const comboVal = document.getElementById("comboVal");
  const comboFill = document.getElementById("comboFill");
  const lengthVal = document.getElementById("lengthVal");
  const speedVal = document.getElementById("speedVal");
  const phaseFill = document.getElementById("phaseFill");
  const phaseStatus = document.getElementById("phaseStatus");
  const liveRoomBar = document.getElementById("liveRoomBar");
  const multiplayerBtn = document.getElementById("multiplayerBtn");
  const surfaceBtn = document.getElementById("surfaceBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");
  const soundBtn = document.getElementById("soundBtn");
  const soundOnIcon = document.getElementById("soundOnIcon");
  const soundOffIcon = document.getElementById("soundOffIcon");
  const pauseBtn = document.getElementById("pauseBtn");

  // Overlay elements
  const overlay = document.getElementById("overlay");
  const overlayBadge = document.getElementById("overlayBadge");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const finalStats = document.getElementById("finalStats");
  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalCombo = document.getElementById("finalCombo");
  const finalLength = document.getElementById("finalLength");
  const saveScoreBox = document.getElementById("saveScoreBox");
  const playerNameInput = document.getElementById("playerNameInput");
  const saveScoreBtn = document.getElementById("saveScoreBtn");
  const setupPanel = document.getElementById("setupPanel");
  const leaderboardPanel = document.getElementById("leaderboardPanel");
  const leaderboardList = document.getElementById("leaderboardList");
  const clearLbBtn = document.getElementById("clearLbBtn");
  const legendGrid = document.getElementById("legendGrid");
  const startBtn = document.getElementById("startBtn");
  const backToMenuBtn = document.getElementById("backToMenuBtn");
  const profileStrip = document.getElementById("profileStrip");
  const quickNameInput = document.getElementById("quickNameInput");
  const dailyStreakBadge = document.getElementById("dailyStreakBadge");
  const winStreakBadge = document.getElementById("winStreakBadge");
  const lbTitleLabel = document.getElementById("lbTitleLabel");
  const mpPanel = document.getElementById("mpPanel");
  const mpJoinCreate = document.getElementById("mpJoinCreate");
  const mpLobby = document.getElementById("mpLobby");
  const create1v1Btn = document.getElementById("create1v1Btn");
  const roomCodeInput = document.getElementById("roomCodeInput");
  const joinRoomBtn = document.getElementById("joinRoomBtn");
  const mpError = document.getElementById("mpError");
  const mpModeBadge = document.getElementById("mpModeBadge");
  const mpCodeVal = document.getElementById("mpCodeVal");
  const copyCodeBtn = document.getElementById("copyCodeBtn");
  const mpPlayersList = document.getElementById("mpPlayersList");
  const mpReadyBtn = document.getElementById("mpReadyBtn");
  const mpStartBtn = document.getElementById("mpStartBtn");
  const mpLeaveBtn = document.getElementById("mpLeaveBtn");
  const sideLeaderboardCard = document.getElementById("sideLeaderboardCard");
  const sideLbBadge = document.getElementById("sideLbBadge");
  const sideLbList = document.getElementById("sideLbList");
  const chatChannelBadge = document.getElementById("chatChannelBadge");
  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const challengeChatBtn = document.getElementById("challengeChatBtn");

  const LOGICAL_SIZE = 600;
  let GRID_SIZE = 24;
  let CELL = LOGICAL_SIZE / GRID_SIZE;

  function resizeHiDPI() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bgCanvas.width = window.innerWidth * dpr;
    bgCanvas.height = window.innerHeight * dpr;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeHiDPI();
  window.addEventListener("resize", resizeHiDPI);

  // --- Ambient Moving Snake Background ---
  const BG_CELL = 28;
  const BG_DIRS = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  const bgSnakes = Array.from({ length: 4 }, (_, idx) => {
    const d = BG_DIRS[idx % BG_DIRS.length];
    const startX = Math.floor(Math.random() * 30);
    const startY = Math.floor(Math.random() * 20);
    const len = 10 + idx * 3;
    return {
      dir: d,
      segs: Array.from({ length: len }, (__, k) => ({ x: startX - d.x * k, y: startY - d.y * k })),
      prev: Array.from({ length: len }, (__, k) => ({ x: startX - d.x * k, y: startY - d.y * k })),
      timer: idx * 70,
      stepMs: 180 + idx * 35,
    };
  });

  function updateAndRenderBg(dt) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cols = Math.max(10, Math.ceil(w / BG_CELL));
    const rows = Math.max(10, Math.ceil(h / BG_CELL));
    const theme = getActivePalette();

    bgCtx.clearRect(0, 0, w, h);

    for (const s of bgSnakes) {
      s.timer += dt;
      while (s.timer >= s.stepMs) {
        s.timer -= s.stepMs;
        s.prev = s.segs.map((p) => ({ ...p }));

        if (Math.random() < 0.22) {
          const turns = BG_DIRS.filter((d) => !(d.x === -s.dir.x && d.y === -s.dir.y));
          s.dir = turns[Math.floor(Math.random() * turns.length)];
        }

        const nx = (s.segs[0].x + s.dir.x + cols) % cols;
        const ny = (s.segs[0].y + s.dir.y + rows) % rows;
        s.segs.unshift({ x: nx, y: ny });
        s.segs.pop();
      }

      const tAlpha = s.timer / s.stepMs;
      bgCtx.save();
      bgCtx.globalAlpha = selectedSurface === "light" ? 0.12 : 0.095;
      bgCtx.strokeStyle = theme.head;
      bgCtx.fillStyle = theme.head;
      bgCtx.lineCap = "round";

      for (let i = s.segs.length - 1; i >= 0; i--) {
        const curr = s.segs[i];
        const prev = s.prev[i] || curr;
        const jumped = Math.abs(curr.x - prev.x) > 1 || Math.abs(curr.y - prev.y) > 1;
        const ix = (jumped ? curr.x : prev.x + (curr.x - prev.x) * tAlpha) + 0.5;
        const iy = (jumped ? curr.y : prev.y + (curr.y - prev.y) * tAlpha) + 0.5;
        const x = ix * BG_CELL;
        const y = iy * BG_CELL;
        const r = BG_CELL * (0.28 - (i / s.segs.length) * 0.14);

        bgCtx.beginPath();
        bgCtx.arc(x, y, r, 0, Math.PI * 2);
        bgCtx.fill();

        if (i > 0) {
          const next = s.segs[i - 1];
          const nPrev = s.prev[i - 1] || next;
          const nJumped = Math.abs(next.x - nPrev.x) > 1 || Math.abs(next.y - nPrev.y) > 1;
          const nix = (nJumped ? next.x : nPrev.x + (next.x - nPrev.x) * tAlpha) + 0.5;
          const niy = (nJumped ? next.y : nPrev.y + (next.y - nPrev.y) * tAlpha) + 0.5;
          const nx = nix * BG_CELL;
          const ny = niy * BG_CELL;
          if (Math.hypot(nx - x, ny - y) < BG_CELL * 1.8) {
            bgCtx.lineWidth = r * 2;
            bgCtx.beginPath();
            bgCtx.moveTo(x, y);
            bgCtx.lineTo(nx, ny);
            bgCtx.stroke();
          }
        }
      }
      bgCtx.restore();
    }
  }
  const STORAGE_BEST = "chrono_serpent_best_v1";
  const STORAGE_LB = "chrono_serpent_leaderboard_v1";
  const STORAGE_PREFS = "chrono_serpent_prefs_v1";

  const DIFFICULTIES = {
    chill: { label: "Chill", baseMs: 138, minMs: 85, ramp: 0.8, obstacles: 0, scoreMult: 0.8 },
    standard: { label: "Standard", baseMs: 110, minMs: 62, ramp: 1.1, obstacles: 0, scoreMult: 1.0 },
    hard: { label: "Hard", baseMs: 88, minMs: 50, ramp: 1.35, obstacles: 4, scoreMult: 1.3 },
    insane: { label: "Insane", baseMs: 70, minMs: 42, ramp: 1.6, obstacles: 7, scoreMult: 1.75 },
  };

  const MODES = {
    rift: { label: "Rift", wallWrap: false, portals: true, specials: true, phase: true },
    zen: { label: "Zen", wallWrap: true, portals: true, specials: true, phase: true },
    classic: { label: "Classic", wallWrap: false, portals: false, specials: false, phase: false },
  };

  const THEMES = {
    emerald: { bg: "#090a0e", feverBg: "#120a10", head: "#10b981", core: "#10b981", chrono: "#38bdf8", nova: "#f43f5e", portal: "#a78bfa", hueBase: 160 },
    cobalt: { bg: "#090a0e", feverBg: "#120a10", head: "#3b82f6", core: "#3b82f6", chrono: "#22d3ee", nova: "#f43f5e", portal: "#c084fc", hueBase: 215 },
    amber: { bg: "#090a0e", feverBg: "#140b0b", head: "#f59e0b", core: "#f59e0b", chrono: "#fb7185", nova: "#ef4444", portal: "#38bdf8", hueBase: 36 },
  };

  // --- Procedural Web Audio Synthesizer ---
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() { this.playTone(420, 0.04, "sine", 0.04, 520); }
    start() {
      this.playTone(360, 0.08, "triangle", 0.07, 540);
      setTimeout(() => this.playTone(540, 0.12, "triangle", 0.07, 720), 70);
    }
    eatCore() { this.playTone(520, 0.09, "triangle", 0.09, 780); }
    eatChrono() { this.playTone(620, 0.14, "sine", 0.09, 1040); }
    eatNova() {
      this.playTone(440, 0.12, "sawtooth", 0.07, 880);
      setTimeout(() => this.playTone(880, 0.18, "triangle", 0.08, 1320), 60);
    }
    portal() { this.playTone(300, 0.18, "sine", 0.09, 920); }
    phaseStart() { this.playTone(260, 0.22, "sawtooth", 0.06, 680); }
    graze() { this.playTone(920, 0.05, "sine", 0.035, 1180); }
    newBest() {
      this.playTone(523, 0.1, "triangle", 0.08);
      setTimeout(() => this.playTone(659, 0.1, "triangle", 0.08), 90);
      setTimeout(() => this.playTone(784, 0.18, "triangle", 0.09), 180);
    }
    crash() { this.playTone(180, 0.35, "sawtooth", 0.12, 42); }
  }

  const sfx = new SoundEngine();

  // --- Preferences & Persistent Storage ---
  let prefs = {
    diff: "standard",
    mode: "rift",
    theme: "emerald",
    surface: "dark",
    skin: "smooth",
    size: 24,
    turf: "checker",
    muted: false,
    lastName: "",
  };
  try {
    const savedPrefs = JSON.parse(localStorage.getItem(STORAGE_PREFS) || "null");
    if (savedPrefs) prefs = { ...prefs, ...savedPrefs };
  } catch (_) {}

  let selectedDiff = DIFFICULTIES[prefs.diff] ? prefs.diff : "standard";
  let selectedMode = MODES[prefs.mode] ? prefs.mode : "rift";
  let selectedTheme = THEMES[prefs.theme] ? prefs.theme : "emerald";
  let selectedSurface = ["dark", "light", "snake"].includes(prefs.surface) ? prefs.surface : "dark";
  let selectedSkin = ["smooth", "viper", "outline"].includes(prefs.skin) ? prefs.skin : "smooth";
  let selectedSize = [18, 24, 30].includes(Number(prefs.size)) ? Number(prefs.size) : 24;
  let selectedTurf = ["checker", "dots", "clean"].includes(prefs.turf) ? prefs.turf : "checker";
  GRID_SIZE = selectedSize;
  CELL = LOGICAL_SIZE / GRID_SIZE;
  sfx.muted = Boolean(prefs.muted);
  function syncSoundIcon() {
    soundOnIcon.classList.toggle("hidden", sfx.muted);
    soundOffIcon.classList.toggle("hidden", !sfx.muted);
  }
  syncSoundIcon();
  playerNameInput.value = prefs.lastName || "";
  document.body.dataset.theme = selectedTheme;
  document.body.dataset.surface = selectedSurface;

  function savePrefs() {
    localStorage.setItem(
      STORAGE_PREFS,
      JSON.stringify({
        diff: selectedDiff,
        mode: selectedMode,
        theme: selectedTheme,
        surface: selectedSurface,
        skin: selectedSkin,
        size: selectedSize,
        turf: selectedTurf,
        muted: sfx.muted,
        lastName: playerNameInput.value.trim(),
      })
    );
  }

  function getActivePalette() {
    const base = THEMES[selectedTheme];
    if (selectedSurface === "snake") {
      return {
        ...base,
        bg: "#0a2212",
        feverBg: "#122a10",
        checker: "rgba(34, 197, 94, 0.08)",
        wall: "rgba(74, 222, 128, 0.25)",
        head: "#22c55e",
        hueBase: 142,
        toastBg: "rgba(14, 41, 23, 0.94)",
        toastText: "#ecfdf5",
      };
    }
    if (selectedSurface === "light") {
      return {
        ...base,
        bg: "#f8fafc",
        feverBg: "#fff1f2",
        checker: "rgba(15, 23, 42, 0.04)",
        wall: "rgba(15, 23, 42, 0.16)",
        toastBg: "rgba(255, 255, 255, 0.94)",
        toastText: "#0f172a",
      };
    }
    return {
      ...base,
      checker: "rgba(255, 255, 255, 0.022)",
      wall: "rgba(255, 255, 255, 0.1)",
      toastBg: "rgba(19, 21, 27, 0.92)",
      toastText: "#f4f4f5",
    };
  }

  function getCookie(name) {
    const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
    return match ? decodeURIComponent(match[2]) : "";
  }

  function setCookie(name, val, days = 365) {
    const maxAge = days * 86400;
    document.cookie = `${name}=${encodeURIComponent(val)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
  }

  function getOrCreateUid() {
    let uid = getCookie("serpent_uid") || localStorage.getItem("serpent_uid");
    if (!uid) {
      uid = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
    }
    setCookie("serpent_uid", uid);
    localStorage.setItem("serpent_uid", uid);
    return uid;
  }

  let playerUid = getOrCreateUid();
  let playerProfile = {
    uid: playerUid,
    name: getCookie("serpent_name") || prefs.lastName || "",
    bestScore: Number(localStorage.getItem(STORAGE_BEST) || 0),
    dailyStreak: Number(localStorage.getItem("serpent_daily_streak") || 0),
    winStreak: Number(localStorage.getItem("serpent_win_streak") || 0),
    lastPlayDate: localStorage.getItem("serpent_last_play") || "",
  };

  function syncStreakUI() {
    dailyStreakBadge.textContent = `${playerProfile.dailyStreak || 0}d streak`;
    winStreakBadge.textContent = `${playerProfile.winStreak || 0}W`;
    if (playerProfile.name && !quickNameInput.value) quickNameInput.value = playerProfile.name;
    if (playerProfile.name && !playerNameInput.value) playerNameInput.value = playerProfile.name;
  }

  function bumpLocalDailyStreak() {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (playerProfile.lastPlayDate !== today) {
      playerProfile.dailyStreak = playerProfile.lastPlayDate === yesterday ? (playerProfile.dailyStreak || 0) + 1 : 1;
      playerProfile.lastPlayDate = today;
      localStorage.setItem("serpent_daily_streak", String(playerProfile.dailyStreak));
      localStorage.setItem("serpent_last_play", today);
      syncStreakUI();
    }
  }

  const IS_HTTP = location.protocol === "http:" || location.protocol === "https:";

  async function fetchProfileFromServer() {
    if (!IS_HTTP) return;
    try {
      const res = await fetch(`/api/profile?uid=${encodeURIComponent(playerUid)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.uid) {
        playerUid = data.uid;
        setCookie("serpent_uid", playerUid);
        localStorage.setItem("serpent_uid", playerUid);
        playerProfile = { ...playerProfile, ...data };
        if (data.bestScore > bestScore) {
          bestScore = data.bestScore;
          localStorage.setItem(STORAGE_BEST, String(bestScore));
          bestVal.textContent = bestScore;
        }
        if (data.name) {
          setCookie("serpent_name", data.name);
          quickNameInput.value = data.name;
          playerNameInput.value = data.name;
        }
        syncStreakUI();
      }
    } catch (_) {}
  }

  async function syncProfileToServer(played = false, runScore = 0) {
    const name = (quickNameInput.value || playerNameInput.value || playerProfile.name || "").trim();
    if (name) {
      playerProfile.name = name;
      setCookie("serpent_name", name);
    }
    if (played) bumpLocalDailyStreak();
    if (!IS_HTTP) return;
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: playerUid, name, played, score: runScore }),
      });
      if (res.ok) {
        const data = await res.json();
        playerProfile = { ...playerProfile, ...data };
        syncStreakUI();
      }
    } catch (_) {}
  }

  function loadLeaderboard() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_LB) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (_) {
      return [];
    }
  }

  function saveLeaderboardEntry(entry) {
    const lb = loadLeaderboard();
    lb.push(entry);
    lb.sort((a, b) => b.score - a.score || b.combo - a.combo);
    const trimmed = lb.slice(0, 10);
    localStorage.setItem(STORAGE_LB, JSON.stringify(trimmed));
    return trimmed;
  }

  async function renderLeaderboard() {
    let lb = loadLeaderboard();
    let isGlobal = false;
    if (IS_HTTP) {
      try {
        const res = await fetch("/api/leaderboard");
        if (res.ok) {
          lb = await res.json();
          isGlobal = true;
        }
      } catch (_) {}
    }
    lbTitleLabel.textContent = isGlobal ? "Global Leaderboard" : "Local Leaderboard";
    clearLbBtn.classList.toggle("hidden", isGlobal);
    sideLbBadge.textContent = isGlobal ? "Global" : "Local";

    const emptyHtml = `<div class="lb-empty">No runs recorded yet. Enter your name and set a record!</div>`;
    const rowsHtml = (lb || [])
      .slice(0, 15)
      .map(
        (item, idx) => `
      <div class="lb-row">
        <span class="lb-rank">#${idx + 1}</span>
        <span class="lb-name">${escapeHtml(item.name)}${item.winStreak ? ` · ${item.winStreak}W` : item.dailyStreak > 1 ? ` · ${item.dailyStreak}d` : ""}</span>
        <span class="lb-meta">${escapeHtml(item.mode)} · ${escapeHtml(item.diff)}</span>
        <span class="lb-score">${item.score}</span>
      </div>`
      )
      .join("");

    leaderboardList.innerHTML = lb && lb.length ? rowsHtml : emptyHtml;
    sideLbList.innerHTML = lb && lb.length
      ? (lb.slice(0, 8).map((item, idx) => `
      <div class="lb-row">
        <span class="lb-rank">#${idx + 1}</span>
        <span class="lb-name">${escapeHtml(item.name)}</span>
        <span class="lb-meta">${escapeHtml(item.diff)}</span>
        <span class="lb-score">${item.score}</span>
      </div>`).join(""))
      : emptyHtml;
  }

  async function submitScoreToOnlineLeaderboard(entry) {
    saveLeaderboardEntry(entry);
    if (IS_HTTP) {
      try {
        await fetch("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...entry, uid: playerUid }),
        });
      } catch (_) {}
    }
    renderLeaderboard();
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // --- Game State ---
  let state = "MENU"; // MENU, PLAYING, PAUSED, GAMEOVER, LEADERBOARD
  let prevStateBeforeLb = "MENU";
  let snake = [];
  let prevSnake = [];
  let dir = { x: 1, y: 0 };
  let turnQueue = [];
  let foods = [];
  let portals = [];
  let obstacles = [];
  let particles = [];
  let floatingTexts = [];
  let gulps = [];
  let toast = null; // { text, life }
  let beatBestNotified = false;

  let score = 0;
  let bestScore = Number(localStorage.getItem(STORAGE_BEST) || 0);
  let scoreSavedForRun = false;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let feverTimer = 0;
  let phaseEnergy = 100;
  let phaseActive = false;
  let phaseGraceTicks = 0;
  let grazeCooldown = 0;
  let portalCooldown = 0;
  let shakeTime = 0;

  let stepMs = DIFFICULTIES[selectedDiff].baseMs;
  let lastFrameTime = 0;
  let accumulator = 0;
  let globalTime = 0;

  bestVal.textContent = bestScore;

  // --- Helpers ---
  function randInt(max) {
    return Math.floor(Math.random() * max);
  }

  function isOccupied(x, y) {
    if (snake.some((s) => s.x === x && s.y === y)) return true;
    if (obstacles.some((o) => o.x === x && o.y === y)) return true;
    if (foods.some((f) => f.x === x && f.y === y)) return true;
    if (portals.some((p) => (p.a.x === x && p.a.y === y) || (p.b.x === x && p.b.y === y))) return true;
    return false;
  }

  function findFreeCell(avoidCenterLane = false) {
    const midY = Math.floor(GRID_SIZE / 2);
    for (let tries = 0; tries < 250; tries++) {
      const x = randInt(GRID_SIZE);
      const y = randInt(GRID_SIZE);
      if (avoidCenterLane && y === midY) continue;
      if (!isOccupied(x, y)) return { x, y };
    }
    return { x: 0, y: 0 };
  }

  function spawnParticles(gx, gy, color, count = 14) {
    const cx = (gx + 0.5) * CELL;
    const cy = (gy + 0.5) * CELL;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.2 + Math.random() * 3.4;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.025 + Math.random() * 0.025,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  function addFloatingText(gx, gy, text, color = "#38f2ff") {
    floatingTexts.push({
      x: (gx + 0.5) * CELL,
      y: gy * CELL,
      text,
      color,
      life: 1,
    });
  }

  function spawnFood(type = "core") {
    const pos = findFreeCell();
    const ttl = type === "nova" ? 9000 : type === "chrono" ? 11000 : Infinity;
    foods.push({ x: pos.x, y: pos.y, type, ttl });
  }

  function spawnPortalPair() {
    const a = findFreeCell(true);
    let b = findFreeCell(true);
    let guard = 0;
    while (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 6 && guard < 20) {
      b = findFreeCell(true);
      guard++;
    }
    const color = THEMES[selectedTheme].portal;
    portals.push({ a, b, color, ttl: 18000 });
    spawnParticles(a.x, a.y, color, 10);
    spawnParticles(b.x, b.y, color, 10);
  }

  function syncPickerUI() {
    document.querySelectorAll("#difficultyPicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === selectedDiff);
    });
    document.querySelectorAll("#modePicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === selectedMode);
    });
    document.querySelectorAll("#themePicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.theme === selectedTheme);
    });
    document.querySelectorAll("#surfacePicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.surface === selectedSurface);
    });
    document.querySelectorAll("#skinPicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.skin === selectedSkin);
    });
    document.querySelectorAll("#sizePicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.size) === selectedSize);
    });
    document.querySelectorAll("#turfPicker .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.turf === selectedTurf);
    });
    hudModeLabel.textContent = `${MODES[selectedMode].label} · ${DIFFICULTIES[selectedDiff].label}`;
  }

  function resetGame() {
    GRID_SIZE = selectedSize;
    CELL = LOGICAL_SIZE / GRID_SIZE;
    const diffCfg = DIFFICULTIES[selectedDiff];
    const modeCfg = MODES[selectedMode];

    const startX = Math.floor(GRID_SIZE / 2);
    const startY = Math.floor(GRID_SIZE / 2);
    snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
      { x: startX - 3, y: startY },
    ];
    prevSnake = snake.map((s) => ({ ...s }));
    dir = { x: 1, y: 0 };
    turnQueue = [];
    foods = [];
    portals = [];
    obstacles = [];
    particles = [];
    floatingTexts = [];
    gulps = [];
    toast = null;
    beatBestNotified = false;

    score = 0;
    scoreSavedForRun = false;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    feverTimer = 0;
    phaseEnergy = modeCfg.phase ? 100 : 0;
    phaseActive = false;
    phaseGraceTicks = 0;
    grazeCooldown = 0;
    portalCooldown = 0;
    shakeTime = 0;
    stepMs = diffCfg.baseMs;
    accumulator = 0;

    for (let i = 0; i < diffCfg.obstacles; i++) {
      obstacles.push(findFreeCell(true));
    }

    spawnFood("core");
    if (modeCfg.specials) spawnFood("chrono");
    if (modeCfg.portals) {
      const pairs = selectedDiff === "insane" ? 2 : 1;
      for (let i = 0; i < pairs; i++) spawnPortalPair();
    }
    syncPickerUI();
    updateHUD();
    if (activeRoom) sendRoomUpdate(true);
  }

  function updateHUD() {
    scoreVal.textContent = score;
    bestVal.textContent = bestScore;
    const feverMult = feverTimer > 0 ? 3 : 1;
    comboVal.textContent = `${combo * feverMult}x`;
    comboFill.style.width = `${combo > 1 ? Math.max(0, (comboTimer / 4200) * 100) : 0}%`;
    lengthVal.textContent = snake.length;
    const activeMs = phaseActive ? stepMs * 0.78 : stepMs;
    speedVal.textContent = `${(DIFFICULTIES[selectedDiff].baseMs / activeMs).toFixed(1)}x`;

    if (!MODES[selectedMode].phase) {
      phaseFill.style.width = "0%";
      phaseStatus.textContent = "Classic";
      phaseStatus.classList.remove("active");
      return;
    }

    phaseFill.style.width = `${Math.max(0, Math.min(100, phaseEnergy))}%`;
    if (phaseActive) {
      phaseStatus.textContent = "Phasing";
      phaseStatus.classList.add("active");
    } else if (phaseEnergy >= 25) {
      phaseStatus.textContent = feverTimer > 0 ? "Fever 3x" : "Ready";
      phaseStatus.classList.toggle("active", feverTimer > 0);
    } else {
      phaseStatus.textContent = "Charging";
      phaseStatus.classList.remove("active");
    }
  }

  function triggerPhase() {
    if (state !== "PLAYING" || !MODES[selectedMode].phase) return;
    if (!phaseActive && phaseEnergy >= 25) {
      phaseActive = true;
      sfx.phaseStart();
      spawnParticles(snake[0].x, snake[0].y, THEMES[selectedTheme].nova, 16);
      addFloatingText(snake[0].x, snake[0].y, "PHASE!", THEMES[selectedTheme].nova);
    }
  }

  function queueDirection(nx, ny) {
    if (state !== "PLAYING") return;
    const last = turnQueue.length > 0 ? turnQueue[turnQueue.length - 1] : dir;
    if (last.x === -nx && last.y === -ny) return;
    if (last.x === nx && last.y === ny) return;
    if (turnQueue.length < 2) {
      turnQueue.push({ x: nx, y: ny });
    }
  }

  function showMenu() {
    state = "MENU";
    overlayBadge.textContent = "Arcade";
    overlayTitle.textContent = "Serpent";
    overlayDesc.innerHTML =
      'Use portals to cross the board, graze your tail to build combo, and press <kbd>Space</kbd> to phase through yourself.';
    profileStrip.classList.remove("hidden");
    finalStats.classList.add("hidden");
    saveScoreBox.classList.add("hidden");
    leaderboardPanel.classList.add("hidden");
    mpPanel.classList.add("hidden");
    setupPanel.classList.remove("hidden");
    legendGrid.classList.remove("hidden");
    backToMenuBtn.classList.add("hidden");
    startBtn.classList.remove("hidden");
    startBtn.textContent = "Start Game";
    overlay.classList.add("visible");
  }

  function showLeaderboard() {
    if (state === "PLAYING") togglePause();
    prevStateBeforeLb = state === "PAUSED" ? "PAUSED" : "MENU";
    state = "LEADERBOARD";
    renderLeaderboard();
    overlayBadge.textContent = "Top Runs";
    overlayTitle.textContent = "Leaderboard";
    overlayDesc.textContent = "Real-time global & local scores. No login required.";
    profileStrip.classList.add("hidden");
    finalStats.classList.add("hidden");
    saveScoreBox.classList.add("hidden");
    setupPanel.classList.add("hidden");
    mpPanel.classList.add("hidden");
    legendGrid.classList.add("hidden");
    leaderboardPanel.classList.remove("hidden");
    startBtn.classList.add("hidden");
    backToMenuBtn.classList.remove("hidden");
    backToMenuBtn.textContent = prevStateBeforeLb === "PAUSED" ? "Back" : "Menu";
    overlay.classList.add("visible");
  }

  function showMultiplayer() {
    if (state === "PLAYING") togglePause();
    state = "MULTIPLAYER";
    overlayBadge.textContent = "Real-Time";
    overlayTitle.textContent = "Online Rooms";
    overlayDesc.textContent = "Play a real-time 1v1 match with a shared room code.";
    profileStrip.classList.remove("hidden");
    finalStats.classList.add("hidden");
    saveScoreBox.classList.add("hidden");
    setupPanel.classList.add("hidden");
    leaderboardPanel.classList.add("hidden");
    legendGrid.classList.add("hidden");
    mpPanel.classList.remove("hidden");
    startBtn.classList.add("hidden");
    backToMenuBtn.classList.remove("hidden");
    backToMenuBtn.textContent = "Menu";
    mpError.classList.add("hidden");
    overlay.classList.add("visible");
  }

  function startRun() {
    sfx.init();
    sfx.start();
    resetGame();
    syncProfileToServer(true, 0);
    state = "PLAYING";
    overlay.classList.remove("visible");
    lastFrameTime = performance.now();
  }

  function isInActiveMpMatch() {
    return Boolean(activeRoom && activeRoom.status === "playing");
  }

  function togglePause() {
    if (isInActiveMpMatch()) {
      toast = { text: "Pause disabled in Room Match", life: 1500 };
      return;
    }
    if (state === "PLAYING") {
      state = "PAUSED";
      overlayBadge.textContent = "Paused";
      overlayTitle.textContent = "Game Paused";
      overlayDesc.textContent = "Press P or click Resume to continue.";
      finalStats.classList.add("hidden");
      saveScoreBox.classList.add("hidden");
      setupPanel.classList.add("hidden");
      leaderboardPanel.classList.add("hidden");
      legendGrid.classList.add("hidden");
      startBtn.classList.remove("hidden");
      startBtn.textContent = "Resume";
      backToMenuBtn.classList.remove("hidden");
      backToMenuBtn.textContent = "Menu";
      overlay.classList.add("visible");
    } else if (state === "PAUSED") {
      state = "PLAYING";
      overlay.classList.remove("visible");
      lastFrameTime = performance.now();
    }
  }

  function gameOver() {
    state = "GAMEOVER";
    sfx.crash();
    shakeTime = 260;

    const isNewBest = score > bestScore;
    if (isNewBest) {
      bestScore = score;
      localStorage.setItem(STORAGE_BEST, String(bestScore));
      setTimeout(() => sfx.newBest(), 220);
    }
    updateHUD();
    syncProfileToServer(false, score);

    if (activeRoom) {
      sendRoomUpdate(false);
      overlayBadge.textContent = "You Got Out";
      overlayTitle.textContent = `Score: ${score}`;
      overlayDesc.textContent = "Game paused. Live room scorecards below — match ends when 1 player remains.";
      profileStrip.classList.add("hidden");
      finalStats.classList.remove("hidden");
      finalScore.textContent = score;
      finalBest.textContent = bestScore;
      finalCombo.textContent = `${maxCombo}x`;
      finalLength.textContent = snake.length;
      saveScoreBox.classList.add("hidden");
      setupPanel.classList.add("hidden");
      leaderboardPanel.classList.add("hidden");
      mpPanel.classList.remove("hidden");
      legendGrid.classList.add("hidden");
      startBtn.classList.add("hidden");
      backToMenuBtn.classList.add("hidden");
      renderRoomLobby();
      overlay.classList.add("visible");
      return;
    }

    overlayBadge.textContent = isNewBest ? "New High Score" : "Run Complete";
    overlayTitle.textContent = "Game Over";
    overlayDesc.textContent = "Save your run to the global leaderboard or adjust settings for the next round.";
    profileStrip.classList.add("hidden");
    finalScore.textContent = score;
    finalBest.textContent = bestScore;
    finalCombo.textContent = `${maxCombo}x`;
    finalLength.textContent = snake.length;

    finalStats.classList.remove("hidden");
    saveScoreBox.classList.toggle("hidden", score === 0);
    if (playerProfile.name && !playerNameInput.value) playerNameInput.value = playerProfile.name;
    saveScoreBtn.disabled = false;
    saveScoreBtn.textContent = "Save";
    setupPanel.classList.remove("hidden");
    leaderboardPanel.classList.add("hidden");
    mpPanel.classList.add("hidden");
    legendGrid.classList.add("hidden");
    backToMenuBtn.classList.add("hidden");
    startBtn.classList.remove("hidden");
    startBtn.textContent = "Play Again";
    overlay.classList.add("visible");
  }

  // --- Simulation Step ---
  function stepTick() {
    const diffCfg = DIFFICULTIES[selectedDiff];
    const modeCfg = MODES[selectedMode];
    const theme = THEMES[selectedTheme];

    prevSnake = snake.map((s) => ({ ...s }));

    if (turnQueue.length > 0) {
      dir = turnQueue.shift();
    }

    let nextX = snake[0].x + dir.x;
    let nextY = snake[0].y + dir.y;

    // Wall check vs wrap
    const canWrap = modeCfg.wallWrap || phaseActive;
    if (nextX < 0 || nextX >= GRID_SIZE || nextY < 0 || nextY >= GRID_SIZE) {
      if (canWrap) {
        nextX = (nextX + GRID_SIZE) % GRID_SIZE;
        nextY = (nextY + GRID_SIZE) % GRID_SIZE;
        spawnParticles(nextX, nextY, theme.head, 6);
      } else {
        gameOver();
        return;
      }
    }

    // Obstacle check (skip when phasing)
    if (!phaseActive && obstacles.some((o) => o.x === nextX && o.y === nextY)) {
      gameOver();
      return;
    }

    // Portal warp
    if (portalCooldown > 0) portalCooldown--;
    if (modeCfg.portals && portalCooldown === 0) {
      for (const p of portals) {
        if (nextX === p.a.x && nextY === p.a.y) {
          nextX = (p.b.x + dir.x + GRID_SIZE) % GRID_SIZE;
          nextY = (p.b.y + dir.y + GRID_SIZE) % GRID_SIZE;
          portalCooldown = 2;
          sfx.portal();
          spawnParticles(p.a.x, p.a.y, p.color, 14);
          spawnParticles(p.b.x, p.b.y, p.color, 14);
          addFloatingText(nextX, nextY, "WARP!", p.color);
          break;
        } else if (nextX === p.b.x && nextY === p.b.y) {
          nextX = (p.a.x + dir.x + GRID_SIZE) % GRID_SIZE;
          nextY = (p.a.y + dir.y + GRID_SIZE) % GRID_SIZE;
          portalCooldown = 2;
          sfx.portal();
          spawnParticles(p.b.x, p.b.y, p.color, 14);
          spawnParticles(p.a.x, p.a.y, p.color, 14);
          addFloatingText(nextX, nextY, "WARP!", p.color);
          break;
        }
      }
    }

    // Self-collision check
    const hitSelf = snake.some((seg, idx) => idx > 0 && seg.x === nextX && seg.y === nextY);
    if (hitSelf && !phaseActive && phaseGraceTicks === 0) {
      gameOver();
      return;
    }
    if (phaseGraceTicks > 0) phaseGraceTicks--;

    snake.unshift({ x: nextX, y: nextY });

    // Food check
    let grew = false;
    const foodIdx = foods.findIndex((f) => f.x === nextX && f.y === nextY);
    if (foodIdx !== -1) {
      const f = foods[foodIdx];
      foods.splice(foodIdx, 1);
      grew = true;
      gulps.push({ idx: 0 });

      const feverMult = feverTimer > 0 ? 3 : 1;
      combo = Math.min(8, combo + 1);
      maxCombo = Math.max(maxCombo, combo);
      comboTimer = 4200;

      if (f.type === "core") {
        const pts = Math.round(10 * combo * feverMult * diffCfg.scoreMult);
        score += pts;
        if (modeCfg.phase) phaseEnergy = Math.min(100, phaseEnergy + 12);
        stepMs = Math.max(diffCfg.minMs, stepMs - diffCfg.ramp);
        sfx.eatCore();
        spawnParticles(nextX, nextY, theme.core, 16);
        addFloatingText(nextX, nextY, `+${pts}`, theme.core);
        spawnFood("core");
        if (modeCfg.specials) {
          if (Math.random() < 0.28 && !foods.some((item) => item.type === "nova")) spawnFood("nova");
          if (Math.random() < 0.35 && !foods.some((item) => item.type === "chrono")) spawnFood("chrono");
        }
      } else if (f.type === "chrono") {
        const pts = Math.round(20 * combo * feverMult * diffCfg.scoreMult);
        score += pts;
        phaseEnergy = Math.min(100, phaseEnergy + 45);
        stepMs = Math.min(diffCfg.baseMs, stepMs + 6);
        sfx.eatChrono();
        spawnParticles(nextX, nextY, theme.chrono, 18);
        addFloatingText(nextX, nextY, `+PHASE`, theme.chrono);
      } else if (f.type === "nova") {
        const pts = Math.round(50 * combo * feverMult * diffCfg.scoreMult);
        score += pts;
        feverTimer = 6500;
        phaseEnergy = 100;
        sfx.eatNova();
        shakeTime = 140;
        spawnParticles(nextX, nextY, theme.nova, 26);
        addFloatingText(nextX, nextY, `FEVER 3X!`, theme.nova);
      }
    }

    if (!grew) {
      snake.pop();
    }

    // Advance digestive gulp waves down the body
    for (let i = gulps.length - 1; i >= 0; i--) {
      gulps[i].idx++;
      if (gulps[i].idx >= snake.length) gulps.splice(i, 1);
    }

    // Tail-graze check
    if (grazeCooldown > 0) grazeCooldown--;
    if (modeCfg.phase && !phaseActive && grazeCooldown === 0) {
      const grazed = snake.some(
        (seg, idx) => idx >= 3 && Math.abs(seg.x - nextX) + Math.abs(seg.y - nextY) === 1
      );
      if (grazed) {
        grazeCooldown = 4;
        const pts = Math.round(5 * combo * (feverTimer > 0 ? 3 : 1) * diffCfg.scoreMult);
        score += pts;
        phaseEnergy = Math.min(100, phaseEnergy + 5);
        comboTimer = Math.max(comboTimer, 2500);
        sfx.graze();
        addFloatingText(nextX, nextY, `GRAZE +${pts}`, "#ffd166");
      }
    }

    // Phase drain/recharge
    if (modeCfg.phase) {
      if (phaseActive) {
        phaseEnergy -= 5.5;
        if (phaseEnergy <= 0) {
          phaseEnergy = 0;
          phaseActive = false;
          phaseGraceTicks = 2;
        }
      } else {
        phaseEnergy = Math.min(100, phaseEnergy + 0.6);
      }
    }

    if (score > bestScore) {
      if (bestScore > 0 && !beatBestNotified) {
        beatBestNotified = true;
        toast = { text: "New Personal Best!", life: 2200 };
        sfx.newBest();
      }
      bestScore = score;
      localStorage.setItem(STORAGE_BEST, String(bestScore));
    }

    updateHUD();
    if (activeRoom) sendRoomUpdate(true);
  }

  // --- Render Loop with 60fps Sub-Cell Interpolation ---
  function render(alpha) {
    const theme = getActivePalette();
    ctx.save();

    if (shakeTime > 0) {
      const mag = (shakeTime / 260) * 6;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.fillStyle = feverTimer > 0 ? theme.feverBg : theme.bg;
    ctx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    // Turf rendering (Checker, Dots, or Clean)
    if (selectedTurf === "checker") {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if ((r + c) % 2 === 0) {
            ctx.fillStyle = feverTimer > 0
              ? "rgba(244, 63, 94, 0.045)"
              : phaseActive
              ? "rgba(56, 189, 248, 0.045)"
              : theme.checker;
            ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          }
        }
      }
    } else if (selectedTurf === "dots") {
      ctx.fillStyle = theme.wall;
      for (let r = 1; r < GRID_SIZE; r++) {
        for (let c = 1; c < GRID_SIZE; c++) {
          ctx.beginPath();
          ctx.arc(c * CELL, r * CELL, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Wall mode indicator (solid = lethal walls, dashed = wrap-around)
    const wallsWrap = MODES[selectedMode].wallWrap || phaseActive;
    ctx.save();
    ctx.strokeStyle = wallsWrap ? "rgba(34, 197, 94, 0.45)" : theme.wall;
    ctx.lineWidth = 2;
    if (wallsWrap) ctx.setLineDash([8, 6]);
    ctx.strokeRect(1, 1, LOGICAL_SIZE - 2, LOGICAL_SIZE - 2);
    ctx.restore();

    // Obstacles (Hard / Insane)
    for (const o of obstacles) {
      const x = o.x * CELL + 3;
      const y = o.y * CELL + 3;
      const s = CELL - 6;
      ctx.save();
      ctx.fillStyle = "rgba(255, 75, 110, 0.24)";
      ctx.strokeStyle = "#ff4b6e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, s, s, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Portals
    for (const p of portals) {
      [p.a, p.b].forEach((pt, idx) => {
        const cx = (pt.x + 0.5) * CELL;
        const cy = (pt.y + 0.5) * CELL;
        const pulse = 0.72 + Math.sin(globalTime * 0.006 + idx) * 0.15;
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, CELL * 0.4 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, CELL * 0.2, globalTime * 0.005, globalTime * 0.005 + Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Foods (Apple for core, Diamond for chrono, Star for nova)
    for (const f of foods) {
      const cx = (f.x + 0.5) * CELL;
      const cy = (f.y + 0.5) * CELL;
      const bob = Math.sin(globalTime * 0.006 + f.x) * 1.6;

      ctx.save();
      if (f.type === "core") {
        // Stylized Apple
        const r = CELL * 0.33;
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(cx, cy + bob + 1.5, r, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.arc(cx - r * 0.32, cy + bob - r * 0.15, r * 0.24, 0, Math.PI * 2);
        ctx.fill();

        // Stem
        ctx.strokeStyle = "#a16207";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx, cy + bob - r * 0.65);
        ctx.lineTo(cx + 1.5, cy + bob - r * 1.15);
        ctx.stroke();

        // Leaf
        ctx.fillStyle = "#22c55e";
        ctx.beginPath();
        ctx.ellipse(cx + 4, cy + bob - r * 0.95, 4, 2.2, -0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.type === "chrono") {
        // Phase Crystal Diamond
        const r = CELL * 0.32;
        ctx.translate(cx, cy + bob);
        ctx.rotate(Math.sin(globalTime * 0.003) * 0.18);
        ctx.fillStyle = theme.chrono;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.8, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath();
        ctx.arc(-1.5, -2, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Nova 4-point Star
        const outer = CELL * 0.38;
        const inner = CELL * 0.17;
        ctx.translate(cx, cy + bob);
        ctx.rotate(globalTime * 0.0025);
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? outer : inner;
          const ang = (Math.PI / 4) * k;
          if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Snake (smoothly interpolated, connected organic body + eyes + forked tongue)
    const interpAlpha = state === "PLAYING" ? alpha : 1;
    const pts = snake.map((curr, i) => {
      const prev = prevSnake[i] || curr;
      const jumped = Math.abs(curr.x - prev.x) > 1 || Math.abs(curr.y - prev.y) > 1;
      const ix = jumped ? curr.x : prev.x + (curr.x - prev.x) * interpAlpha;
      const iy = jumped ? curr.y : prev.y + (curr.y - prev.y) * interpAlpha;
      return { x: (ix + 0.5) * CELL, y: (iy + 0.5) * CELL, jumped };
    });

    ctx.save();
    if (phaseActive) ctx.globalAlpha = 0.62;

    // Draw connected body segments from tail to head (Smooth, Viper, or Wire skin)
    for (let i = pts.length - 1; i >= 1; i--) {
      const a = pts[i];
      const b = pts[i - 1];
      const t = i / Math.max(1, pts.length - 1);
      const hasGulp = gulps.some((g) => g.idx === i);
      const radius = CELL * (0.4 - t * 0.16) * (hasGulp ? 1.24 : 1);
      const hue = phaseActive ? 345 : feverTimer > 0 ? 38 : theme.hueBase;
      const isViperBand = selectedSkin === "viper" && i % 2 === 0;
      const color = isViperBand
        ? `hsl(${(hue + 28) % 360}, 78%, ${64 - t * 14}%)`
        : `hsl(${hue}, 70%, ${52 - t * 20}%)`;

      if (selectedSkin === "outline") {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(a.x, a.y, radius * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
        ctx.fill();

        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < CELL * 1.8) {
          ctx.strokeStyle = color;
          ctx.lineWidth = radius * 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        if (i % 2 === 0 && selectedSkin === "smooth") {
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          ctx.beginPath();
          ctx.arc(a.x, a.y, radius * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Draw Snake Head
    const head = pts[0];
    const headR = CELL * 0.44;
    const headColor = phaseActive ? theme.nova : feverTimer > 0 ? "#fbbf24" : theme.head;

    // Flicking forked tongue
    const tongueCycle = (globalTime % 1800) / 1800;
    if (tongueCycle < 0.28) {
      const ext = Math.sin((tongueCycle / 0.28) * Math.PI) * (CELL * 0.38);
      const tx = head.x + dir.x * (headR + ext);
      const ty = head.y + dir.y * (headR + ext);
      const px = -dir.y;
      const py = dir.x;
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(head.x + dir.x * headR * 0.6, head.y + dir.y * headR * 0.6);
      ctx.lineTo(tx, ty);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + (dir.x * 3 + px * 3), ty + (dir.y * 3 + py * 3));
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + (dir.x * 3 - px * 3), ty + (dir.y * 3 - py * 3));
      ctx.stroke();
    }

    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes (white sclera + dark pupils tracking direction/apple)
    ctx.globalAlpha = 1;
    const fwd = headR * 0.28;
    const side = headR * 0.44;
    const ex = dir.x * fwd;
    const ey = dir.y * fwd;
    const sx = -dir.y * side;
    const sy = dir.x * side;

    [1, -1].forEach((s) => {
      const eyeX = head.x + ex + sx * s;
      const eyeY = head.y + ey + sy * s;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#090a0e";
      ctx.beginPath();
      ctx.arc(eyeX + dir.x * 1.1, eyeY + dir.y * 1.1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 0.7;
      ft.life -= 0.024;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = ft.life;
      ctx.font = "800 12px Inter, sans-serif";
      ctx.fillStyle = ft.color;
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Live danger sense ring if next cell is lethal
    if (state === "PLAYING" && !phaseActive) {
      const lx = snake[0].x + dir.x;
      const ly = snake[0].y + dir.y;
      const wallHit = !MODES[selectedMode].wallWrap && (lx < 0 || lx >= GRID_SIZE || ly < 0 || ly >= GRID_SIZE);
      const obsHit = obstacles.some((o) => o.x === lx && o.y === ly);
      const selfHit = snake.some((seg, idx) => idx > 0 && seg.x === lx && seg.y === ly);
      if (wallHit || obsHit || selfHit) {
        ctx.save();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(head.x, head.y, headR + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Milestone toast pill
    if (toast && toast.life > 0) {
      const alphaToast = Math.min(1, toast.life / 400);
      ctx.save();
      ctx.globalAlpha = alphaToast;
      ctx.font = "600 12px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
      const tw = ctx.measureText(toast.text).width + 24;
      const tx = (LOGICAL_SIZE - tw) / 2;
      ctx.fillStyle = theme.toastBg;
      ctx.strokeStyle = theme.head;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, 14, tw, 26, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.toastText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(toast.text, LOGICAL_SIZE / 2, 27);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(50, now - lastFrameTime || 16);
    lastFrameTime = now;
    globalTime += dt;

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    const activeStepMs = phaseActive ? stepMs * 0.78 : stepMs;

    if (state === "PLAYING") {
      if (comboTimer > 0) {
        comboTimer -= dt;
        comboFill.style.width = `${combo > 1 ? Math.max(0, (comboTimer / 4200) * 100) : 0}%`;
        if (comboTimer <= 0 && combo > 1) {
          combo = 1;
          updateHUD();
        }
      }

      if (toast) {
        toast.life -= dt;
        if (toast.life <= 0) toast = null;
      }

      if (feverTimer > 0) {
        feverTimer = Math.max(0, feverTimer - dt);
        if (feverTimer === 0) updateHUD();
      }

      for (let i = foods.length - 1; i >= 0; i--) {
        if (foods[i].ttl !== Infinity) {
          foods[i].ttl -= dt;
          if (foods[i].ttl <= 0) foods.splice(i, 1);
        }
      }

      if (MODES[selectedMode].portals) {
        const targetPortals = selectedDiff === "insane" ? 2 : 1;
        for (let i = portals.length - 1; i >= 0; i--) {
          portals[i].ttl -= dt;
          if (portals[i].ttl <= 0) portals.splice(i, 1);
        }
        while (portals.length < targetPortals) spawnPortalPair();
      }

      accumulator += dt;
      while (accumulator >= activeStepMs && state === "PLAYING") {
        accumulator -= activeStepMs;
        stepTick();
      }
    }

    const alpha = Math.min(1, Math.max(0, accumulator / activeStepMs));
    updateAndRenderBg(dt);
    render(alpha);
    requestAnimationFrame(loop);
  }

  // --- Controls ---
  window.addEventListener("keydown", (e) => {
    if ([playerNameInput, quickNameInput, roomCodeInput, chatInput].includes(document.activeElement)) return;

    const key = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      e.preventDefault();
    }
    if (key === "arrowup" || key === "w") queueDirection(0, -1);
    else if (key === "arrowdown" || key === "s") queueDirection(0, 1);
    else if (key === "arrowleft" || key === "a") queueDirection(-1, 0);
    else if (key === "arrowright" || key === "d") queueDirection(1, 0);
    else if (key === " ") {
      if ((state === "MENU" || state === "GAMEOVER") && !activeRoom) startRun();
      else if (state === "PLAYING") triggerPhase();
    } else if (key === "p" || key === "escape") {
      if ((state === "PLAYING" || state === "PAUSED") && !isInActiveMpMatch()) togglePause();
    } else if (key === "r") {
      if ((state === "PLAYING" || state === "PAUSED" || state === "GAMEOVER") && !activeRoom) startRun();
    } else if (key === "l") {
      if (state === "LEADERBOARD") backToMenuBtn.click();
      else showLeaderboard();
    } else if (key === "o") {
      if (state === "MULTIPLAYER") backToMenuBtn.click();
      else showMultiplayer();
    } else if (key === "t") {
      cycleSurface();
    } else if (key === "m") {
      sfx.muted = !sfx.muted;
      syncSoundIcon();
      savePrefs();
    }
  });

  // Touch swipe on canvas
  let touchStart = null;
  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length > 0) {
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  }, { passive: true });

  canvas.addEventListener("touchend", (e) => {
    if (!touchStart || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      triggerPhase();
    } else if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? 1 : -1, 0);
    } else {
      queueDirection(0, dy > 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });

  // Zero-latency Touch D-Pad (pointerdown)
  document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const d = btn.dataset.dir;
      if (d === "UP") queueDirection(0, -1);
      if (d === "DOWN") queueDirection(0, 1);
      if (d === "LEFT") queueDirection(-1, 0);
      if (d === "RIGHT") queueDirection(1, 0);
    });
  });
  document.getElementById("touchPhaseBtn").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    triggerPhase();
  });

  // Pickers
  document.querySelectorAll("#difficultyPicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedDiff = btn.dataset.diff;
      savePrefs();
      syncPickerUI();
    });
  });

  document.querySelectorAll("#modePicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedMode = btn.dataset.mode;
      savePrefs();
      syncPickerUI();
    });
  });

  document.querySelectorAll("#themePicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedTheme = btn.dataset.theme;
      document.body.dataset.theme = selectedTheme;
      savePrefs();
      syncPickerUI();
    });
  });

  function cycleSurface() {
    const order = ["dark", "light", "snake"];
    selectedSurface = order[(order.indexOf(selectedSurface) + 1) % order.length];
    document.body.dataset.surface = selectedSurface;
    savePrefs();
    syncPickerUI();
    toast = { text: `${selectedSurface.charAt(0).toUpperCase() + selectedSurface.slice(1)} Mode`, life: 1200 };
  }

  document.querySelectorAll("#surfacePicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedSurface = btn.dataset.surface;
      document.body.dataset.surface = selectedSurface;
      savePrefs();
      syncPickerUI();
    });
  });

  surfaceBtn.addEventListener("click", () => {
    sfx.init();
    sfx.click();
    cycleSurface();
  });

  document.querySelectorAll("#skinPicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedSkin = btn.dataset.skin;
      savePrefs();
      syncPickerUI();
    });
  });

  document.querySelectorAll("#sizePicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedSize = Number(btn.dataset.size);
      savePrefs();
      syncPickerUI();
      resetGame();
    });
  });

  document.querySelectorAll("#turfPicker .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      selectedTurf = btn.dataset.turf;
      savePrefs();
      syncPickerUI();
    });
  });

  // --- 1v1 Real-Time Room Client (Vercel Serverless Polling) ---
  let activeRoom = null;
  let roomPollTimer = null;
  let roomPollInFlight = false;
  let lastMatchIdStarted = 0;
  let lastMatchIdFinished = 0;
  let lastSyncSentAt = 0;
  let lastAppliedServerTime = 0;
  let syncSeq = 0;

  function syncRightPanelVisibility() {
    const inRoom = Boolean(activeRoom);
    sideLeaderboardCard.classList.toggle("hidden", inRoom);
    challengeChatBtn.classList.toggle("hidden", inRoom);
    chatChannelBadge.textContent = inRoom ? `Room ${activeRoom.code}` : "Global";
  }

  function applyRoomState(room) {
    if (!room) return;
    if (activeRoom && room.code === activeRoom.code) {
      if ((room.matchId || 0) < (activeRoom.matchId || 0)) return;
      if (
        (room.matchId || 0) === (activeRoom.matchId || 0) &&
        room.serverTime &&
        lastAppliedServerTime &&
        room.serverTime < lastAppliedServerTime
      ) {
        return;
      }
    }
    if (room.serverTime) lastAppliedServerTime = room.serverTime;

    const prevPlayers = activeRoom ? activeRoom.players || [] : [];
    const prevAliveMap = new Map(prevPlayers.map((p) => [p.uid, p.alive]));
    activeRoom = room;
    syncRightPanelVisibility();
    renderRoomLobby();
    renderLiveRoomBar();

    if (room.status === "playing" && state === "PLAYING") {
      for (const p of room.players || []) {
        if (p.uid !== playerUid && prevAliveMap.get(p.uid) === true && p.alive === false) {
          toast = { text: `${p.name} got out! (${p.score} pts)`, life: 2200 };
          break;
        }
      }
    }

    if (room.status === "playing" && room.matchId !== lastMatchIdStarted) {
      lastMatchIdStarted = room.matchId;
      syncSeq = 0;
      lastSyncSentAt = 0;
      selectedDiff = DIFFICULTIES[room.diff] ? room.diff : selectedDiff;
      selectedMode = MODES[room.mode] ? room.mode : selectedMode;
      if ([18, 24, 30].includes(Number(room.boardSize))) {
        GRID_SIZE = Number(room.boardSize);
        CELL = LOGICAL_SIZE / GRID_SIZE;
      }
      liveRoomBar.classList.remove("hidden");
      startRun();
    } else if (
      room.status === "finished" &&
      room.matchId > 0 &&
      room.matchId !== lastMatchIdFinished &&
      lastMatchIdStarted === room.matchId
    ) {
      lastMatchIdFinished = room.matchId;
      const meWon = room.winnerUid === playerUid;
      if (meWon) {
        playerProfile.winStreak = (playerProfile.winStreak || 0) + 1;
        sfx.newBest();
      } else {
        playerProfile.winStreak = 0;
      }
      localStorage.setItem("serpent_win_streak", String(playerProfile.winStreak));
      syncStreakUI();

      state = "MULTIPLAYER";
      overlayBadge.textContent = meWon ? "Victory!" : "Match Complete";
      overlayTitle.textContent = `${room.winnerName} Wins!`;
      overlayDesc.textContent = "Match paused — final room scorecards below.";
      profileStrip.classList.add("hidden");
      finalStats.classList.add("hidden");
      saveScoreBox.classList.add("hidden");
      setupPanel.classList.add("hidden");
      leaderboardPanel.classList.add("hidden");
      mpPanel.classList.remove("hidden");
      legendGrid.classList.add("hidden");
      startBtn.classList.add("hidden");
      backToMenuBtn.classList.remove("hidden");
      backToMenuBtn.textContent = "Menu";
      renderRoomLobby();
      overlay.classList.add("visible");
    }
  }

  function scheduleNextRoomPoll() {
    stopRoomPolling();
    if (!activeRoom || !IS_HTTP) return;
    const delay = activeRoom.status === "playing" ? 180 : 450;
    roomPollTimer = setTimeout(async () => {
      if (!activeRoom || !IS_HTTP) return;
      if (!roomPollInFlight) {
        roomPollInFlight = true;
        try {
          const res = await fetch(`/api/room?code=${encodeURIComponent(activeRoom.code)}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const room = await res.json();
            applyRoomState(room);
          }
        } catch (_) {
        } finally {
          roomPollInFlight = false;
        }
      }
      if (activeRoom) scheduleNextRoomPoll();
    }, delay);
  }

  function startRoomPolling() {
    scheduleNextRoomPoll();
  }

  function stopRoomPolling() {
    if (roomPollTimer) {
      clearTimeout(roomPollTimer);
      roomPollTimer = null;
    }
  }

  async function roomApi(payload) {
    if (!IS_HTTP) {
      mpError.textContent = "Deploy to Vercel or run `npm start` for online 1v1 rooms.";
      mpError.classList.remove("hidden");
      return null;
    }
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, uid: playerUid, name: getActiveName() }),
      });
      const data = await res.json();
      if (!res.ok) {
        mpError.textContent = data.error || "Room error.";
        mpError.classList.remove("hidden");
        return null;
      }
      mpError.classList.add("hidden");
      applyRoomState(data);
      return data;
    } catch (_) {
      mpError.textContent = "Network error.";
      mpError.classList.remove("hidden");
      return null;
    }
  }

  async function sendRoomUpdate(alive) {
    if (!activeRoom || !IS_HTTP || activeRoom.status !== "playing") return;
    const now = performance.now();
    if (alive && now - lastSyncSentAt < 180) return;
    lastSyncSentAt = now;
    syncSeq += 1;
    const payload = {
      action: "update",
      code: activeRoom.code,
      matchId: activeRoom.matchId,
      seq: syncSeq,
      score,
      length: snake.length,
      combo,
      alive,
      uid: playerUid,
      name: getActiveName(),
    };
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        applyRoomState(data);
      }
    } catch (_) {}
  }

  function sortRoomPlayers(players) {
    return [...(players || [])].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      if ((b.length || 4) !== (a.length || 4)) return (b.length || 4) - (a.length || 4);
      return (b.combo || 1) - (a.combo || 1);
    });
  }

  function renderLiveRoomBar() {
    if (!activeRoom || activeRoom.status !== "playing") {
      liveRoomBar.classList.add("hidden");
      return;
    }
    liveRoomBar.classList.remove("hidden");
    const sorted = sortRoomPlayers(activeRoom.players);
    liveRoomBar.innerHTML = sorted
      .map(
        (p, idx) => `
      <div class="live-player-chip ${p.uid === playerUid ? "me" : ""} ${p.alive ? "" : "dead"}">
        <div class="lp-top">
          <span class="lp-name">#${idx + 1} ${escapeHtml(p.name)}</span>
          <span class="lp-score">${p.score}</span>
        </div>
        <div class="lp-meta">
          <span>Len ${p.length || 4} · ${p.combo || 1}x</span>
          <span>${p.alive ? "LIVE" : "OUT"}</span>
        </div>
      </div>`
      )
      .join("");
  }

  function renderRoomLobby() {
    if (!activeRoom) return;
    mpJoinCreate.classList.add("hidden");
    mpLobby.classList.remove("hidden");
    const diffLabel = DIFFICULTIES[activeRoom.diff]?.label || activeRoom.diff || "Standard";
    const modeLabel = MODES[activeRoom.mode]?.label || activeRoom.mode || "Rift";
    const maxP = activeRoom.maxPlayers || 10;
    const sizeLabel = activeRoom.boardSize ? `${activeRoom.boardSize}×${activeRoom.boardSize}` : "24×24";
    mpModeBadge.textContent = `Room · ${modeLabel} · ${diffLabel} · ${sizeLabel} · ${activeRoom.players.length}/${maxP}`;
    mpCodeVal.textContent = activeRoom.code;

    const isHost = activeRoom.hostUid === playerUid;
    const isPlaying = activeRoom.status === "playing";
    const isFinished = activeRoom.status === "finished";
    const me = activeRoom.players.find((p) => p.uid === playerUid);
    const allReady = activeRoom.players.every((p) => p.uid === activeRoom.hostUid || p.ready);

    mpReadyBtn.textContent = me && me.ready ? "Unready" : "Ready";
    mpReadyBtn.classList.toggle("hidden", isHost || isPlaying || isFinished);

    mpStartBtn.classList.toggle("hidden", !isHost || isPlaying);
    if (isFinished) {
      mpStartBtn.disabled = false;
      mpStartBtn.textContent = "Rematch (Lobby)";
    } else if (activeRoom.players.length < 2) {
      mpStartBtn.disabled = true;
      mpStartBtn.textContent = "Need 2+ Players";
    } else if (!allReady) {
      mpStartBtn.disabled = true;
      mpStartBtn.textContent = "Waiting for Ready...";
    } else {
      mpStartBtn.disabled = false;
      mpStartBtn.textContent = `Start Match (${activeRoom.players.length})`;
    }

    const list = isPlaying || isFinished ? sortRoomPlayers(activeRoom.players) : activeRoom.players;
    mpPlayersList.innerHTML = list
      .map((p, idx) => {
        const isMe = p.uid === playerUid;
        const statusText = isPlaying
          ? p.alive
            ? "ALIVE"
            : "OUT"
          : isFinished
          ? idx === 0
            ? "WINNER"
            : p.alive
            ? "SURVIVED"
            : "OUT"
          : p.ready
          ? "READY"
          : "WAITING";
        const statusCls =
          statusText === "READY" || statusText === "ALIVE" || statusText === "WINNER"
            ? "ready"
            : statusText === "OUT"
            ? "out"
            : "";
        const statsHtml =
          isPlaying || isFinished
            ? `<span class="mp-scorecard-stats">${p.score} pts · L${p.length || 4} · ${p.combo || 1}x</span>`
            : "";
        const rankHtml = isPlaying || isFinished ? `<span class="mp-rank">#${idx + 1}</span>` : "";
        return `
      <div class="mp-player-row ${isMe ? "me" : ""} ${!p.alive && (isPlaying || isFinished) ? "dead" : ""}">
        <span class="mp-player-main">${rankHtml}${escapeHtml(p.name)}${
          p.uid === activeRoom.hostUid ? " (Host)" : ""
        }${p.winStreak ? ` · ${p.winStreak}W` : ""}</span>
        <span class="mp-scorecard-right">
          ${statsHtml}
          <span class="mp-status ${statusCls}">${statusText}</span>
        </span>
      </div>`;
      })
      .join("");
  }

  function getActiveName() {
    const n = (quickNameInput.value || playerNameInput.value || playerProfile.name || "Player").trim();
    if (n) {
      playerProfile.name = n;
      setCookie("serpent_name", n);
      savePrefs();
    }
    return n || "Player";
  }

  quickNameInput.addEventListener("input", () => {
    const val = quickNameInput.value.trim();
    playerNameInput.value = val;
    playerProfile.name = val;
    setCookie("serpent_name", val);
    savePrefs();
  });

  create1v1Btn.addEventListener("click", async () => {
    sfx.init();
    sfx.click();
    const room = await roomApi({ action: "create", diff: selectedDiff, mode: selectedMode, boardSize: GRID_SIZE });
    if (room) startRoomPolling();
  });

  joinRoomBtn.addEventListener("click", async () => {
    sfx.init();
    sfx.click();
    const code = roomCodeInput.value.trim().toUpperCase();
    if (code.length < 4) {
      mpError.textContent = "Enter a valid room code.";
      mpError.classList.remove("hidden");
      return;
    }
    const room = await roomApi({ action: "join", code });
    if (room) startRoomPolling();
  });

  copyCodeBtn.addEventListener("click", () => {
    if (!activeRoom) return;
    navigator.clipboard?.writeText(activeRoom.code);
    copyCodeBtn.textContent = "Copied!";
    setTimeout(() => (copyCodeBtn.textContent = "Copy Code"), 1200);
  });

  mpReadyBtn.addEventListener("click", () => {
    if (activeRoom) roomApi({ action: "ready", code: activeRoom.code });
  });
  async function leaveActiveRoom() {
    if (activeRoom) {
      const code = activeRoom.code;
      stopRoomPolling();
      activeRoom = null;
      lastMatchIdStarted = 0;
      lastMatchIdFinished = 0;
      lastAppliedServerTime = 0;
      syncSeq = 0;
      syncRightPanelVisibility();
      liveRoomBar.classList.add("hidden");
      mpJoinCreate.classList.remove("hidden");
      mpLobby.classList.add("hidden");
      fetchChat();
      try {
        await fetch("/api/room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "leave", code, uid: playerUid, name: getActiveName() }),
        });
      } catch (_) {}
      return;
    }
    stopRoomPolling();
    syncRightPanelVisibility();
    liveRoomBar.classList.add("hidden");
    mpJoinCreate.classList.remove("hidden");
    mpLobby.classList.add("hidden");
  }

  mpStartBtn.addEventListener("click", async () => {
    if (!activeRoom || mpStartBtn.disabled) return;
    mpStartBtn.disabled = true;
    try {
      if (activeRoom.status === "finished") {
        await roomApi({ action: "rematch", code: activeRoom.code });
      } else {
        await roomApi({ action: "start", code: activeRoom.code });
      }
    } finally {
      if (activeRoom) renderRoomLobby();
    }
  });
  mpLeaveBtn.addEventListener("click", async () => {
    await leaveActiveRoom();
  });

  // --- Live Chat (Global when idle, 1v1 Room when in a room) ---
  let localChatCache = [];

  function renderChat(msgs) {
    if (!msgs || msgs.length === 0) {
      chatMessages.innerHTML = `<div class="lb-empty">No messages yet. Say hi!</div>`;
      return;
    }
    const atBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 40;
    chatMessages.innerHTML = msgs
      .map((m) => {
        const challengeHtml = m.challengeCode
          ? `<div class="chat-challenge-box">
              <span class="chat-challenge-meta">${escapeHtml(m.mode || "rift")} · ${escapeHtml(m.diff || "standard")} · ${escapeHtml(m.challengeCode)}</span>
              ${
                m.uid !== playerUid
                  ? `<button type="button" class="chat-accept-btn" data-accept-code="${escapeHtml(m.challengeCode)}">Accept 1v1</button>`
                  : `<span class="chat-challenge-meta">Open</span>`
              }
            </div>`
          : "";
        return `
      <div class="chat-msg ${m.uid === playerUid ? "me" : ""}">
        <div class="chat-meta">
          <span class="chat-author">${escapeHtml(m.name)}</span>
          <span>${escapeHtml(m.time || "")}</span>
        </div>
        <div>${escapeHtml(m.text)}</div>
        ${challengeHtml}
      </div>`;
      })
      .join("");
    if (atBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  chatMessages.addEventListener("click", async (e) => {
    const btn = e.target.closest(".chat-accept-btn");
    if (!btn) return;
    const code = btn.dataset.acceptCode;
    if (!code) return;
    sfx.init();
    sfx.click();
    showMultiplayer();
    const room = await roomApi({ action: "join", code });
    if (room) {
      startRoomPolling();
      fetchChat();
    }
  });

  async function fetchChat() {
    const roomChannel = activeRoom ? activeRoom.code : "global";
    if (!IS_HTTP) {
      renderChat(localChatCache);
      return;
    }
    try {
      const res = await fetch(`/api/chat?room=${encodeURIComponent(roomChannel)}`, { cache: "no-store" });
      if (res.ok) {
        const msgs = await res.json();
        renderChat(msgs);
        return;
      }
    } catch (_) {}
    renderChat(localChatCache);
  }

  async function sendChatText(text, extra = {}) {
    const roomChannel = extra.forceGlobal ? "global" : activeRoom ? activeRoom.code : "global";
    const name = getActiveName();
    if (IS_HTTP) {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ room: roomChannel, uid: playerUid, name, text, ...extra }),
        });
        if (res.ok) {
          if (!extra.forceGlobal) {
            const msgs = await res.json();
            renderChat(msgs);
            chatMessages.scrollTop = chatMessages.scrollHeight;
          }
          return;
        }
      } catch (_) {}
    }
    localChatCache.push({
      uid: playerUid,
      name,
      text,
      ...extra,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    renderChat(localChatCache);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  challengeChatBtn.addEventListener("click", async () => {
    if (activeRoom) return;
    sfx.init();
    sfx.click();
    showMultiplayer();
    const room = await roomApi({ action: "create", diff: selectedDiff, mode: selectedMode, boardSize: GRID_SIZE });
    if (room) {
      await sendChatText(`Challenged anyone to a 1v1!`, {
        forceGlobal: true,
        challengeCode: room.code,
        diff: DIFFICULTIES[selectedDiff].label,
        mode: MODES[selectedMode].label,
      });
      startRoomPolling();
      fetchChat();
    }
  });

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = "";
    sendChatText(text);
  });

  document.querySelectorAll(".react-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.init();
      sfx.click();
      sendChatText(btn.dataset.react);
    });
  });

  setInterval(fetchChat, 2000);
  setInterval(() => {
    if (!activeRoom) renderLeaderboard();
  }, 10000);

  multiplayerBtn.addEventListener("click", () => {
    sfx.init();
    sfx.click();
    if (state === "MULTIPLAYER") backToMenuBtn.click();
    else showMultiplayer();
  });

  // Save Score
  saveScoreBtn.addEventListener("click", async () => {
    if (scoreSavedForRun) return;
    sfx.init();
    sfx.click();
    const name = playerNameInput.value.trim() || quickNameInput.value.trim() || "Anon";
    quickNameInput.value = name;
    playerProfile.name = name;
    setCookie("serpent_name", name);
    savePrefs();
    await submitScoreToOnlineLeaderboard({
      name,
      score,
      diff: DIFFICULTIES[selectedDiff].label,
      mode: MODES[selectedMode].label,
      combo: maxCombo,
      length: snake.length,
      winStreak: playerProfile.winStreak || 0,
      dailyStreak: playerProfile.dailyStreak || 1,
      date: new Date().toISOString().slice(0, 10),
    });
    scoreSavedForRun = true;
    saveScoreBtn.disabled = true;
    saveScoreBtn.textContent = "Saved ✓";
  });

  clearLbBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_LB);
    renderLeaderboard();
  });

  leaderboardBtn.addEventListener("click", () => {
    sfx.init();
    sfx.click();
    if (state === "LEADERBOARD") backToMenuBtn.click();
    else showLeaderboard();
  });

  backToMenuBtn.addEventListener("click", async () => {
    sfx.init();
    sfx.click();
    if (state === "LEADERBOARD" && prevStateBeforeLb === "PAUSED") {
      state = "PLAYING";
      togglePause();
    } else {
      if (state === "MULTIPLAYER" && activeRoom) {
        await leaveActiveRoom();
      }
      showMenu();
    }
  });

  startBtn.addEventListener("click", () => {
    if (state === "PAUSED") togglePause();
    else startRun();
  });

  pauseBtn.addEventListener("click", togglePause);
  soundBtn.addEventListener("click", () => {
    sfx.init();
    sfx.muted = !sfx.muted;
    syncSoundIcon();
    savePrefs();
  });

  // Initial setup
  syncStreakUI();
  syncRightPanelVisibility();
  fetchProfileFromServer();
  renderLeaderboard();
  fetchChat();
  resetGame();
  showMenu();
  requestAnimationFrame(loop);
})();
