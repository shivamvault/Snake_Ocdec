const http = require("http");
const fs = require("fs");
const path = require("path");

const profileHandler = require("./api/profile");
const leaderboardHandler = require("./api/leaderboard");
const roomHandler = require("./api/room");
const chatHandler = require("./api/chat");

const PORT = process.env.PORT || 3000;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function wrapRes(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    if (!res.getHeader("Content-Type")) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify(obj));
  };
  return res;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  wrapRes(res);

  if (url.pathname === "/api/profile") return profileHandler(req, res);
  if (url.pathname === "/api/leaderboard") return leaderboardHandler(req, res);
  if (url.pathname === "/api/room") return roomHandler(req, res);
  if (url.pathname === "/api/chat") return chatHandler(req, res);

  const reqPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(__dirname, safePath);

  if (filePath.startsWith(__dirname) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`Serpent running at http://localhost:${PORT}`);
});
