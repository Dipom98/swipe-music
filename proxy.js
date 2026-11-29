const http = require("http");
const https = require("https");
const url = require("url");
const { spawn } = require("child_process");

process.on("uncaughtException", (err) => {
  if (err.code === "EPIPE" || err.code === "ECONNRESET") return;
  console.error("Uncaught exception in proxy:", err);
});

const PORT = 8082;
const streamCache = new Map(); // videoId -> { url, expireAt }

const IOS_CONTEXT = {
  client: {
    clientName: "IOS",
    clientVersion: "21.03.1",
    deviceMake: "Apple",
    deviceModel: "iPhone16,2",
    userAgent: "com.google.ios.youtube/21.03.1 (iPhone16,2; U; CPU iOS 18_2 like Mac OS X;)",
    osName: "iOS",
    osVersion: "18.2.22C152",
    hl: "en",
    gl: "US",
  },
};

async function resolveDirectStreamUrl(videoId) {
  const cached = streamCache.get(videoId);
  if (cached && cached.expireAt > Date.now()) {
    return cached.url;
  }

  const res = await fetch("https://www.youtube.com/youtubei/v1/player", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": IOS_CONTEXT.client.userAgent,
    },
    body: JSON.stringify({
      context: IOS_CONTEXT,
      videoId,
    }),
  });

  const data = await res.json();
  const adaptive = data.streamingData?.adaptiveFormats || [];
  const audioFormats = adaptive.filter(
    (f) => f.mimeType && f.mimeType.startsWith("audio/") && f.url
  );

  if (audioFormats.length === 0) return null;

  audioFormats.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  const bestUrl = audioFormats[0].url;

  streamCache.set(videoId, {
    url: bestUrl,
    expireAt: Date.now() + 30 * 60 * 1000, // 30 min cache
  });

  return bestUrl;
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);

  // 1a. Direct MP3 Audio Downloader (/download?v=VIDEO_ID&title=...)
  if (parsedUrl.pathname === "/download") {
    const videoId = parsedUrl.query.v;
    const rawTitle = parsedUrl.query.title || `song_${videoId}`;
    const cleanTitle = rawTitle.replace(/[/\\?%*:|"<>]/g, "-").trim();

    if (!videoId) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing videoId parameter" }));
      return;
    }

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(cleanTitle)}.mp3"`
    );
    res.setHeader("Content-Type", "audio/mpeg");

    const ytDlpPath = "/Users/dipomdutta/Library/Python/3.9/bin/yt-dlp";
    const ffmpegPath = "/opt/homebrew/bin/ffmpeg";

    const ytdl = spawn(
      ytDlpPath,
      [
        "--extractor-args",
        "youtube:player_client=android",
        "-f",
        "18",
        "-o",
        "-",
        `https://www.youtube.com/watch?v=${videoId}`,
      ],
      { stdio: ["ignore", "pipe", "ignore"] }
    );

    const ffmpeg = spawn(
      ffmpegPath,
      [
        "-i",
        "pipe:0",
        "-vn",
        "-acodec",
        "libmp3lame",
        "-b:a",
        "192k",
        "-f",
        "mp3",
        "pipe:1",
      ],
      { stdio: ["pipe", "pipe", "ignore"] }
    );

    ytdl.on("error", () => {});
    ffmpeg.on("error", () => {});
    ytdl.stdout.on("error", () => {});
    ffmpeg.stdin.on("error", () => {});
    ffmpeg.stdout.on("error", () => {});
    res.on("error", () => {});

    ytdl.stdout.pipe(ffmpeg.stdin);
    ffmpeg.stdout.pipe(res);

    req.on("close", () => {
      try {
        ytdl.kill();
      } catch (e) {}
      try {
        ffmpeg.kill();
      } catch (e) {}
    });

    return;
  }

  // 1. Direct Audio Streaming Proxy (/audio?v=VIDEO_ID)
  if (parsedUrl.pathname === "/audio") {
    const videoId = parsedUrl.query.v;
    if (!videoId) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing videoId parameter (?v=...)" }));
      return;
    }

    try {
      const streamUrl = await resolveDirectStreamUrl(videoId);
      if (!streamUrl) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Audio stream not found" }));
        return;
      }

      const headers = {
        "User-Agent": IOS_CONTEXT.client.userAgent,
      };
      if (req.headers.range) {
        headers["Range"] = req.headers.range;
      }

      const proxyReq = https.get(streamUrl, { headers }, (proxyRes) => {
        const responseHeaders = { ...proxyRes.headers };
        responseHeaders["access-control-allow-origin"] = "*";
        responseHeaders["accept-ranges"] = "bytes";

        res.writeHead(proxyRes.statusCode || 200, responseHeaders);
        proxyRes.pipe(res);
      });

      proxyReq.on("error", (err) => {
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json" });
        }
        res.end(JSON.stringify({ error: err.message }));
      });
    } catch (err) {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
      }
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // 2. YouTube Music InnerTube API Proxy
  const isSearchMain = req.url.includes("/search_main");
  const isMain = req.url.includes("/player") || isSearchMain;
  const targetHost = isMain ? "www.youtube.com" : "music.youtube.com";
  const targetPath = isSearchMain ? "/youtubei/v1/search" : req.url;

  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const payload = Buffer.concat(chunks);
    const proxyReq = https.request(
      {
        hostname: targetHost,
        port: 443,
        path: targetPath,
        method: req.method,
        headers: {
          "Content-Type": "application/json",
          Origin: isSearchMain ? "https://www.youtube.com" : "https://music.youtube.com",
          Referer: isSearchMain ? "https://www.youtube.com/" : "https://music.youtube.com/",
          "User-Agent": req.url.includes("/player")
            ? "com.google.ios.youtube/21.03.1 (iPhone16,2; U; CPU iOS 18_2 like Mac OS X;)"
            : "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
      },
      (proxyRes) => {
        const headers = { ...proxyRes.headers };
        headers["access-control-allow-origin"] = "*";
        res.writeHead(proxyRes.statusCode || 200, headers);
        proxyRes.pipe(res);
      }
    );

    proxyReq.on("error", (err) => {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    });

    proxyReq.write(payload);
    proxyReq.end();
  });
});

server.listen(PORT, () => {
  console.log(`YouTube Music CORS & Audio Stream Proxy running on http://localhost:${PORT}`);
});
