import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Simple in-memory cache for keywords (example backend functionality)
  const keywordCache = new Map<string, string[]>();

  app.use(express.json());

  // API Route for caching or other backend logic
  app.post("/api/cache-keywords", (req, res) => {
    const { input, keywords } = req.body;
    if (input && keywords) {
      keywordCache.set(input.toLowerCase(), keywords);
    }
    res.json({ success: true });
  });

  app.get("/api/get-cached-keywords", (req, res) => {
    const { input } = req.query;
    if (typeof input === 'string') {
        const cached = keywordCache.get(input.toLowerCase());
        return res.json({ keywords: cached || null });
    }
    res.json({ keywords: null });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
