const http = require("http");
const https = require("https");
const url = require("url");
const { spawn, execFile } = require("child_process");

process.on("uncaughtException", (err) => {
  if (err.code === "EPIPE" || err.code === "ECONNRESET") return;
  console.error("Uncaught exception in proxy:", err);
});

const PORT = process.env.PORT || 8082;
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

const ANDROID_CONTEXT = {
  client: {
    clientName: "ANDROID",
    clientVersion: "21.03.38",
    hl: "en",
    gl: "US",
  },
};

const fs = require("fs");

const localYtDlp = "/Users/dipomdutta/Library/Python/3.9/bin/yt-dlp";
const ytDlpPath = fs.existsSync(localYtDlp) ? localYtDlp : "yt-dlp";
const localFfmpeg = "/opt/homebrew/bin/ffmpeg";
const ffmpegPath = fs.existsSync(localFfmpeg) ? localFfmpeg : "ffmpeg";

async function resolveDirectStreamUrl(videoId) {
  const cached = streamCache.get(videoId);
  if (cached && cached.expireAt > Date.now()) {
    return cached.url;
  }

  // 1. Ultra-Fast Native Path: Direct InnerTube ANDROID player call (~250ms)
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/player", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        context: ANDROID_CONTEXT,
        videoId,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const formats = data.streamingData?.formats || [];
      const format18 = formats.find((f) => f.itag === 18 && f.url);
      if (format18?.url) {
        streamCache.set(videoId, {
          url: format18.url,
          expireAt: Date.now() + 6 * 60 * 60 * 1000, // 6 hours
        });
        return format18.url;
      }
    }
  } catch (nativeErr) {
    console.warn(`[Proxy] Native Android resolver notice for ${videoId}:`, nativeErr.message);
  }

  // 2. Secondary Fallback Path: yt-dlp android player client
  return new Promise((resolve) => {
    execFile(
      ytDlpPath,
      [
        "--extractor-args",
        "youtube:player_client=android",
        "-g",
        "-f",
        "18",
        `https://www.youtube.com/watch?v=${videoId}`,
      ],
      { timeout: 15000 },
      (err, stdout) => {
        if (err || !stdout) {
          console.warn(`[Proxy] yt-dlp error for ${videoId}:`, err?.message);
          return resolve(null);
        }
        const lines = stdout.trim().split("\n");
        const bestUrl = lines[lines.length - 1]?.trim();
        if (bestUrl && bestUrl.startsWith("http")) {
          streamCache.set(videoId, {
            url: bestUrl,
            expireAt: Date.now() + 6 * 60 * 60 * 1000,
          });
          return resolve(bestUrl);
        }
        resolve(null);
      }
    );
  });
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

      const headers = {};
      if (req.headers["user-agent"]) {
        headers["User-Agent"] = req.headers["user-agent"];
      }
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

      req.on("close", () => {
        try {
          proxyReq.destroy();
        } catch (e) {}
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
