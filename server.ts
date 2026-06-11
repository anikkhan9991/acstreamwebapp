import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parsing
app.use(express.json());

// API: CORS-Bypassing Intelligent HLS Stream Proxy
app.all(["/api/proxy", "/api/cors-proxy"], async (req, res) => {
  const targetUrl = req.query.url as string;
  if (!targetUrl) {
    return res.status(400).send("Missing target 'url' query parameter");
  }

  try {
    // Add CORS Headers explicitly to bypass all browser restrictions
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Range, User-Agent, Authorization");
    res.setHeader("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges");

    // Handle OPTIONS preflight request immediately
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }

    const parsedUrl = new URL(targetUrl);
    const baseUrl = parsedUrl.origin + parsedUrl.pathname.substring(0, parsedUrl.pathname.lastIndexOf('/') + 1);

    // Forward range header if present (important for range-based HLS segments)
    const headers: { [key: string]: string } = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Referer": parsedUrl.origin,
      "Origin": parsedUrl.origin
    };

    if (req.headers.range) {
      headers["Range"] = req.headers.range as string;
    }

    // Fetch from target stream URL with accurate browser mock headers
    const response = await fetch(targetUrl, { headers });

    // Allow 206 Partial Content
    if (!response.ok && response.status !== 206) {
      return res.status(response.status).send(`Stream fetch failed with status ${response.status}`);
    }

    // Forward relevant range / layout headers from the source server
    if (response.headers.get("Content-Range")) {
      res.setHeader("Content-Range", response.headers.get("Content-Range")!);
    }
    if (response.headers.get("Accept-Ranges")) {
      res.setHeader("Accept-Ranges", response.headers.get("Accept-Ranges")!);
    }
    if (response.headers.get("Content-Length")) {
      res.setHeader("Content-Length", response.headers.get("Content-Length")!);
    }

    const contentType = response.headers.get("content-type") || "";

    // If it's a playlist index (.m3u8), we rewrite relative or absolute chunks so they also flow through the proxy
    if (
      contentType.includes("mpegurl") ||
      contentType.includes("mpegURL") ||
      targetUrl.toLowerCase().split('?')[0].endsWith(".m3u8")
    ) {
      const text = await response.text();
      const lines = text.split("\n");
      const rewrittenLines = lines.map(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith("#") || trimmed === "") {
          return line;
        }

        // Generate absolute URL for chunk/sub-playlist
        let absoluteUrl = trimmed;
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
          if (trimmed.startsWith("/")) {
            absoluteUrl = parsedUrl.origin + trimmed;
          } else {
            absoluteUrl = baseUrl + trimmed;
          }
        }

        // Construct root-relative self-referential path.
        // This is extremely important in HTTPS sandboxed iframes to bypass mixed content (HTTP/HTTPS) issues.
        return `/api/proxy?url=${encodeURIComponent(absoluteUrl)}`;
      });

      res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
      return res.status(200).send(rewrittenLines.join("\n"));
    } else {
      // It's a binary TS chunk (.ts segment)
      res.setHeader("Content-Type", contentType || "video/MP2T");
      const arrayBuffer = await response.arrayBuffer();
      return res.status(response.status).send(Buffer.from(arrayBuffer));
    }
  } catch (err: any) {
    console.error("[CORS Stream Proxy Error]", err.message);
    if (!res.headersSent) {
      return res.status(500).send("Proxy stream error: " + err.message);
    }
  }
});

// Robust Fallback Channels List in case external fetch is blocked/offline
const FALLBACK_CHANNELS = [
  {
    id: "fb-1",
    name: "NASA HD Stream",
    url: "https://ntv1.nasatv.net/hls/ntv1-hd.m3u8",
    logo: "https://www.nasa.gov/wp-content/themes/nasa/assets/images/nasa-logo.svg",
    category: "Science & Space"
  },
  {
    id: "fb-2",
    name: "France 24 English",
    url: "https://static.france24.com/live/F24_EN_LO_HLS/live_tv.m3u8",
    logo: "https://static.france24.com/f24/assets/images/f24-logo-en.png",
    category: "News"
  },
  {
    id: "fb-3",
    name: "DW English",
    url: "https://dwamdstream102.akamaized.net/hls/live/2014190/dwstream102/index.m3u8",
    logo: "https://upload.wikimedia.org/wikipedia/commons/d/d1/Deutsche_Welle_logo.svg",
    category: "News"
  },
  {
    id: "fb-4",
    name: "Red Bull TV Live",
    url: "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8",
    logo: "https://upload.wikimedia.org/wikipedia/en/f/f5/Red_Bull_TV_logo.svg",
    category: "Sports & Action"
  },
  {
    id: "fb-5",
    name: "TRT World News",
    url: "https://tv-trtworld.medya.trt.com.tr/master.m3u8",
    logo: "https://upload.wikimedia.org/wikipedia/commons/8/87/TRT_World_logo.svg",
    category: "News"
  },
  {
    id: "fb-6",
    name: "Arirang TV Live",
    url: "https://amdlive.ctnd.com.edgesuite.net/arirang_1ch/smil:arirang_1ch.smil/playlist.m3u8",
    logo: "https://upload.wikimedia.org/wikipedia/commons/2/21/Arirang_TV_logo.svg",
    category: "Entertainment"
  }
];

// Normalize any channel data format into standard IPTV TVBox channel fields
function normalizeChannel(item: any, index: number): { id: string; name: string; url: string; logo: string; category: string } {
  const name =
    item.name ||
    item.title ||
    item.channelName ||
    item.channel_name ||
    item.tvg_name ||
    item['tvg-name'] ||
    `Channel ${index + 1}`;

  const url =
    item.url ||
    item.streamUrl ||
    item.stream_url ||
    item.link ||
    item.source ||
    item.m3u8 ||
    "";

  // Use a nice geometric default logo if the remote logo is missing or empty
  const defaultLogo = `https://picsum.photos/seed/${encodeURIComponent(name)}/200/200`;
  const logo =
    item.logo ||
    item.channelLogo ||
    item.logo_url ||
    item.img ||
    item.image ||
    item.thumbnail ||
    item['tvg-logo'] ||
    item.tvg_logo ||
    defaultLogo;

  const category =
    item.category ||
    item.genre ||
    item.group ||
    item['group-title'] ||
    item.group_title ||
    item.groupTitle ||
    "Other Channels";

  return {
    id: `ch-${index}-${name.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}`,
    name: String(name).trim(),
    url: String(url).trim(),
    logo: String(logo).trim(),
    category: String(category).trim()
  };
}

// API: Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// API: Proxied & Cleaned IPTV Channels
app.get("/api/channels", async (_req, res) => {
  try {
    const githubJsonUrl = "https://raw.githubusercontent.com/foridul422/IPTV-/main/channels.json";
    
    // Fetch channels with timeout handling to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(githubJsonUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error rendering status ${response.status}`);
    }

    const rawData = await response.json();
    console.log(`[IPTV Server] Fetched remote channels. Type is: ${typeof rawData}. IsArray: ${Array.isArray(rawData)}`);

    let channelsArray: any[] = [];
    if (Array.isArray(rawData)) {
      channelsArray = rawData;
    } else if (rawData && typeof rawData === "object") {
      // Find the first array property inside the object (e.g. { channels: [...] })
      const arrayKey = Object.keys(rawData).find(key => Array.isArray((rawData as any)[key]));
      if (arrayKey) {
        channelsArray = (rawData as any)[arrayKey];
      } else {
        // Fallback to placing the single object or transforming values
        channelsArray = Object.values(rawData).filter(val => typeof val === "object");
      }
    }

    if (channelsArray.length === 0) {
      throw new Error("Could not find any channel entries in the fetched JSON structure");
    }

    // Normalize all channels
    const normalized = channelsArray.map((ch, idx) => normalizeChannel(ch, idx));
    
    // Mix/merge fallback channels if needed or just return the parsed list
    // To give a super-rich experience, let's prepend our stable fallback test channels so that the active user can guaranteed inspect them
    const finalChannels = [...FALLBACK_CHANNELS, ...normalized];

    res.json({
      success: true,
      source: "github-normalized",
      count: finalChannels.length,
      data: finalChannels
    });

  } catch (error: any) {
    console.error("[IPTV Server] Fetch Error, using fallbacks:", error.message || error);
    res.json({
      success: false,
      source: "server-fallback",
      message: error.message || String(error),
      count: FALLBACK_CHANNELS.length,
      data: FALLBACK_CHANNELS
    });
  }
});

async function start() {
  if (process.env.NODE_ENV !== "production") {
    // For local and container development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serving production assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[IPTV Server] Running at http://0.0.0.0:${PORT}`);
  });
}

start();
