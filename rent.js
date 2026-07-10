import jwt from "jsonwebtoken";
import { supabaseAdmin } from "../_supabase.js";
const { JWT_SECRET, FIVE_SIM_API_KEY } = process.env;
function verify(token){ return jwt.verify(token, JWT_SECRET); }

export default async function handler(req, res){
  if (req.method !== "POST") return res.status(405).end();
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  let user;
  try { user = verify(token); } catch(e) { return res.status(401).json({ error: "Invalid token" }); }

  const { country, app, chosenTierLabel } = req.body || {};
  if (!country || !app) return res.status(400).json({ error: "country and app required" });

  let finalPrice = 1500;
  let usedTier = null;
  if (country.toLowerCase().includes("germany") && app.toLowerCase().includes("whatsapp")) {
    const { data: tiers } = await supabaseAdmin.from("pricing_tiers").select("*").order("amount");
    if (tiers && tiers.length) {
      if (chosenTierLabel) {
        const pick = tiers.find(t => `₦${Number(t.amount).toLocaleString('en-NG')}` === String(chosenTierLabel) || String(t.amount) === String(chosenTierLabel));
        if (pick) usedTier = pick;
      }
      if (!usedTier) usedTier = tiers[0];
      finalPrice = Number(usedTier.amount);
    }
  } else {
    if (country.toLowerCase().includes("nigeria")) finalPrice = 1500;
    if (country.toLowerCase().includes("usa")) finalPrice = 2000;
  }

  const { data: wallet } = await supabaseAdmin.from("wallets").select("*").eq("user_id", user.user_id).limit(1).single();
  if (!wallet) return res.status(400).json({ error: "Wallet not found" });
  if (Number(wallet.balance) < finalPrice) return res.status(400).json({ error: "Insufficient funds" });

  const newBalance = Number(wallet.balance) - finalPrice;
  await supabaseAdmin.from("wallets").update({ balance: newBalance }).eq("user_id", user.user_id);
  await supabaseAdmin.from("transactions").insert([{ user_id: user.user_id, amount: -finalPrice, type: "debit", reason: `rent_${country}_${app}`, created_at: new Date().toISOString() }]);

  let rentedNumber = null;
  let code = String(Math.floor(100000 + Math.random()*900000));
  const expiresAt = new Date(Date.now() + 10*60*1000).toISOString();

  if (FIVE_SIM_API_KEY) {
    try {
      const r = await fetch("https://5sim.net/v1/user/buy/activation", {
        method: "POST",
        headers: { "Authorization": `Bearer ${FIVE_SIM_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ service: app, country: country })
      });
      if (r.ok) {
        const data = await r.json();
        rentedNumber = data.number || data.phone || rentedNumber;
      }
    } catch (e) { console.warn("5sim buy error", e); }
  }

  if (!rentedNumber) rentedNumber = `+${Math.floor(Math.random()*99)} ${Math.floor(1000 + Math.random()*9000)} ${Math.floor(100000 + Math.random()*900000)}`;

  await supabaseAdmin.from("otp_rentals").insert([{ user_id: user.user_id, country, app, price: finalPrice, number: rentedNumber, code, expires_at: expiresAt, created_at: new Date().toISOString() }]);

  return res.json({ number: rentedNumber, code, expiresAt, balance: newBalance });
}