import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Ensure data directory exists for persistence
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, "apps.json");

// Helper types
interface AppConfig {
  id: string;
  name: string;
  shortName: string;
  targetUrl: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  iconData: string; // base64 PNG data url
  category: string;
  displayMode: "standalone" | "minimal-ui";
  createdAt: string;
}

// Load database
function getApps(): Record<string, AppConfig> {
  if (!fs.existsSync(DB_FILE)) {
    return {};
  }
  try {
    const content = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(content);
  } catch (e) {
    console.error("Failed to read DB file, resetting:", e);
    return {};
  }
}

// Save database
function saveApp(appConfig: AppConfig) {
  const apps = getApps();
  apps[appConfig.id] = appConfig;
  fs.writeFileSync(DB_FILE, JSON.stringify(apps, null, 2), "utf-8");
}

// Delete app
function deleteAppFromDb(id: string) {
  const apps = getApps();
  if (apps[id]) {
    delete apps[id];
    fs.writeFileSync(DB_FILE, JSON.stringify(apps, null, 2), "utf-8");
    return true;
  }
  return false;
}

// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Helper to sanitize ids
function sanitizeId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Initialize Gemini client lazily to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// ----------------------
// API ROUTES
// ----------------------

// Get list of all converted apps
app.get("/api/apps", (req, res) => {
  const apps = getApps();
  const list = Object.values(apps).map(({ iconData, ...rest }) => ({
    ...rest,
    hasIcon: !!iconData,
  }));
  res.json(list);
});

// Create/Register a new app
app.post("/api/apps", (req, res) => {
  const {
    name,
    shortName,
    targetUrl,
    description,
    themeColor,
    backgroundColor,
    iconData,
    category,
    displayMode,
  } = req.body;

  if (!name || !targetUrl) {
    res.status(400).json({ error: "Name and targetUrl are required" });
    return;
  }

  // Ensure valid URL format
  let formattedUrl = targetUrl;
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = "https://" + formattedUrl;
  }

  const baseId = sanitizeId(name) || "app";
  let finalId = baseId;
  const apps = getApps();
  let counter = 1;

  while (apps[finalId]) {
    finalId = `${baseId}-${counter}`;
    counter++;
  }

  const newApp: AppConfig = {
    id: finalId,
    name,
    shortName: shortName || name.substring(0, 12),
    targetUrl: formattedUrl,
    description: description || `Installable web app shell for ${name}`,
    themeColor: themeColor || "#3b82f6",
    backgroundColor: backgroundColor || "#ffffff",
    iconData: iconData || "", // base64 string
    category: category || "utilities",
    displayMode: displayMode || "standalone",
    createdAt: new Date().toISOString(),
  };

  saveApp(newApp);
  res.status(201).json(newApp);
});

// Update an app
app.put("/api/apps/:id", (req, res) => {
  const { id } = req.params;
  const apps = getApps();
  const existingApp = apps[id];

  if (!existingApp) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  const updatedApp: AppConfig = {
    ...existingApp,
    ...req.body,
    id, // ensure ID cannot be changed
  };

  saveApp(updatedApp);
  res.json(updatedApp);
});

// Delete an app
app.delete("/api/apps/:id", (req, res) => {
  const { id } = req.params;
  const success = deleteAppFromDb(id);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "App not found" });
  }
});

// Get detailed config for a specific app
app.get("/api/apps/:id", (req, res) => {
  const apps = getApps();
  const found = apps[req.params.id];
  if (!found) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  res.json(found);
});

// Server-side website parsing & Gemini Metadata Suggestion
app.post("/api/analyze-url", async (req, res) => {
  const { url } = req.body;
  if (!url) {
    res.status(400).json({ error: "URL is required" });
    return;
  }

  let formattedUrl = url;
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = "https://" + formattedUrl;
  }

  try {
    let hostname = "";
    try {
      const parsed = new URL(formattedUrl);
      hostname = parsed.hostname;
    } catch {
      hostname = formattedUrl;
    }

    // Try fetching the webpage HTML to extract some raw values
    let htmlSnippet = "";
    let extractedFavicon = "";
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout

      const response = await fetch(formattedUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const text = await response.text();
        htmlSnippet = text.substring(0, 10000); // Take first 10KB

        // Try to extract some quick favicon details
        const faviconRegex = /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i;
        const match = htmlSnippet.match(faviconRegex);
        if (match && match[1]) {
          let favPath = match[1];
          if (favPath.startsWith("//")) {
            extractedFavicon = "https:" + favPath;
          } else if (favPath.startsWith("/")) {
            const parsedBase = new URL(formattedUrl);
            extractedFavicon = `${parsedBase.protocol}//${parsedBase.host}${favPath}`;
          } else if (!/^https?:\/\//i.test(favPath)) {
            extractedFavicon = `${formattedUrl}/${favPath}`;
          } else {
            extractedFavicon = favPath;
          }
        }
      }
    } catch (e) {
      console.log("HTML Scraping failed, relying on Gemini reasoning:", e);
    }

    // If we couldn't find favicon, set a standard default fallback
    if (!extractedFavicon) {
      extractedFavicon = `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
    }

    // Now, run Gemini to analyze and suggest PWA parameters!
    try {
      const ai = getGeminiClient();
      const prompt = `
        You are a PWA conversion specialist. Analyze this website details and suggest configuration parameters for wrapping it into an installable mobile/desktop app.
        URL: ${formattedUrl}
        Hostname: ${hostname}
        HTML Metadata Snippet: ${htmlSnippet ? htmlSnippet.substring(0, 3000) : "N/A"}

        Respond strictly in valid JSON matching this type:
        {
          "name": "Proper Name of the Website (capitalized, clean, e.g. 'Hacker News')",
          "shortName": "Short name for launcher, max 12 chars (e.g. 'HN')",
          "description": "Engaging description explaining what the website app does (max 150 chars)",
          "themeColor": "A beautiful hex color matching the website's brand identity",
          "backgroundColor": "Hex color for splash screen, matching brand, typically very light or dark",
          "category": "One of these matching categories: 'utilities', 'news', 'social', 'productivity', 'entertainment', 'shopping', 'sports', 'finance', 'education', 'travel', 'food'"
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const responseText = response.text || "{}";
      const suggestion = JSON.parse(responseText.trim());

      res.json({
        ...suggestion,
        targetUrl: formattedUrl,
        faviconUrl: extractedFavicon,
      });
    } catch (aiError) {
      console.error("Gemini analysis error:", aiError);
      // Fallback response if Gemini fails or is not configured
      const cleanName = hostname
        .split(".")
        .filter((part) => part !== "www" && part !== "com" && part !== "org" && part !== "net")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

      res.json({
        name: cleanName || "Web App",
        shortName: cleanName.substring(0, 12).trim() || "Web App",
        description: `Installable PWA app wrapper for ${formattedUrl}`,
        themeColor: "#3b82f6",
        backgroundColor: "#ffffff",
        category: "utilities",
        targetUrl: formattedUrl,
        faviconUrl: extractedFavicon,
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: error?.message || "Internal error during analysis" });
  }
});

// Dynamic AI Icon generator route
app.post("/api/generate-icon", async (req, res) => {
  const { prompt, appName } = req.body;
  if (!prompt && !appName) {
    res.status(400).json({ error: "prompt or appName is required" });
    return;
  }

  try {
    const ai = getGeminiClient();
    const finalPrompt = prompt
      ? `A highly polished, modern, minimalist vector app icon for ${appName}. Theme: ${prompt}. Centered composition, solid clean modern background, flat design, modern elegant software logo, absolutely no words or text, beautiful vibrant colors, photorealistic style`
      : `A highly polished, modern, minimalist vector app icon representing ${appName}. Centered elegant composition, solid clean corporate background, flat design, modern software logo, absolutely no text, high contrast, vibrant professional colors`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: finalPrompt,
    });

    let base64Data = "";
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        base64Data = part.inlineData.data;
        break;
      }
    }

    if (!base64Data) {
      throw new Error("No image was returned from Gemini Image model");
    }

    res.json({
      success: true,
      iconData: `data:image/png;base64,${base64Data}`,
    });
  } catch (error: any) {
    console.error("Icon generation failed:", error);
    res.status(500).json({ error: error?.message || "Failed to generate icon with AI" });
  }
});

// Serve dynamic web manifest file for PWA
app.get("/api/manifest/:id", (req, res) => {
  const apps = getApps();
  const appConfig = apps[req.params.id];

  if (!appConfig) {
    res.status(404).send("App manifest not found");
    return;
  }

  const manifest = {
    name: appConfig.name,
    short_name: appConfig.shortName,
    description: appConfig.description,
    start_url: `/app/${appConfig.id}`,
    display: appConfig.displayMode || "standalone",
    orientation: "any",
    background_color: appConfig.backgroundColor || "#ffffff",
    theme_color: appConfig.themeColor || "#3b82f6",
    id: `/app/${appConfig.id}`,
    icons: [
      {
        src: `/api/icon/${appConfig.id}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
    categories: [appConfig.category || "utilities"],
  };

  res.setHeader("Content-Type", "application/json");
  res.json(manifest);
});

// Serve custom service worker
app.get("/sw.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.send(`
    self.addEventListener('install', (event) => {
      self.skipWaiting();
    });

    self.addEventListener('activate', (event) => {
      event.waitUntil(self.clients.claim());
    });

    self.addEventListener('fetch', (event) => {
      // Allow browser to pass requests directly to remote servers
      event.respondWith(
        fetch(event.request).catch(() => {
          return new Response("Offline mode active. Website is unavailable.", {
            status: 503,
            headers: { 'Content-Type': 'text/plain' }
          });
        })
      );
    });
  `);
});

// Serve the icon as a PNG image stream
app.get("/api/icon/:id", (req, res) => {
  const apps = getApps();
  const appConfig = apps[req.params.id];

  if (!appConfig || !appConfig.iconData) {
    // Return a default letter-avatar fallback if no icon exists
    res.setHeader("Content-Type", "image/svg+xml");
    const name = appConfig?.name || "App";
    const letter = name.charAt(0).toUpperCase();
    const color = appConfig?.themeColor || "#3b82f6";
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <rect width="512" height="512" fill="${color}"/>
        <text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="220" font-weight="bold" fill="#ffffff">${letter}</text>
      </svg>
    `;
    res.send(svg);
    return;
  }

  // Handle base64 PNG icon
  try {
    const base64Str = appConfig.iconData.replace(/^data:image\/\w+;base64,/, "");
    const imgBuffer = Buffer.from(base64Str, "base64");
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    res.send(imgBuffer);
  } catch (err) {
    res.status(500).send("Error rendering icon");
  }
});

// ----------------------
// FRONTEND BINDINGS & SPA STATIC ROUTES
// ----------------------

// Vite dev server vs production build static file server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
