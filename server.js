// server.js - Express wrapper to serve static index.html and reuse the same api/* handlers.
// This file allows you to deploy as a single Node process (Render, Railway).
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import bodyParser from "body-parser";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static index.html and assets from project root
app.use(express.static(path.join(__dirname, "/")));

// Helper to mount a serverless-style default export handler
function mountHandler(route, modPath) {
  app.all(route, async (req, res) => {
    try {
      const mod = await import(modPath);
      const fn = mod.default || mod.handler;
      if (!fn) return res.status(500).json({ error: "Handler not found" });
      // Adapt Express req/res to a similar shaped object used in serverless handlers
      await fn(req, res);
    } catch (err) {
      console.error("mountHandler error", route, err);
      res.status(500).json({ error: "Server error" });
    }
  });
}

// Mount API handlers (list each file path)
mountHandler("/api/data-plans", "./api/data-plans.js");
mountHandler("/api/auth/signup", "./api/auth/signup.js");
mountHandler("/api/verify-otp", "./api/verify-otp.js");
mountHandler("/api/auth/login", "./api/auth/login.js");
mountHandler("/api/wallet/balance", "./api/wallet/balance.js");
mountHandler("/api/wallet/deduct", "./api/wallet/deduct.js");
mountHandler("/api/webhooks/squadco", "./api/webhooks/squadco.js");
mountHandler("/api/otp/countries", "./api/otp/countries.js");
mountHandler("/api/otp/apps", "./api/otp/apps.js");
mountHandler("/api/otp/pricing-tiers", "./api/otp/pricing-tiers.js");
mountHandler("/api/otp/rent", "./api/otp/rent.js");
mountHandler("/api/admin/pricing-tiers-admin", "./api/admin/pricing-tiers-admin.js");

// Fallback to serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server started on port ${port}`));