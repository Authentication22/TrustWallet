import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Get live prices for specific coins
  app.get("/api/prices", async (req, res) => {
    const ids = req.query.ids || "bitcoin,ethereum,binancecoin,tether,solana,tron";
    try {
      const response = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("CoinGecko Price API Error:", error);
      res.status(500).json({ error: "Failed to fetch prices" });
    }
  });

  // API Route: Search/List coins
  app.get("/api/coins/search", async (req, res) => {
    const query = req.query.query as string;
    if (!query || query.length < 2) {
      return res.json({ coins: [] });
    }
    try {
      const response = await fetch(`https://api.coingecko.com/api/v3/search?query=${query}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("CoinGecko Search API Error:", error);
      res.status(500).json({ error: "Failed to search coins" });
    }
  });

  // API Route: Get detailed coin data for specific symbols/ids
  app.get("/api/coins/markets", async (req, res) => {
    const ids = req.query.ids as string;
    if (!ids) return res.json([]);
    try {
      const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=false&locale=en`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("CoinGecko Markets API Error:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  // Vite middleware for development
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
