import jwt from "jsonwebtoken";
import { supabaseAdmin } from "../_supabase.js";
const { JWT_SECRET } = process.env;
function verify(token){ return jwt.verify(token, JWT_SECRET); }

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  let user;
  try { user = verify(token); } catch (e) { return res.status(401).json({ error: "Invalid token" }); }
  const { amount = 0, reason = "" } = req.body || {};
  const a = Number(amount) || 0;
  if (a <= 0) return res.status(400).json({ error: "Invalid amount" });

  const userId = user.user_id;
  const { data: wallet, error } = await supabaseAdmin.from("wallets").select("*").eq("user_id", userId).limit(1).single();
  if (error) return res.status(500).json({ error: "Wallet not found" });
  if (Number(wallet.balance) < a) return res.status(400).json({ error: "Insufficient funds" });

  const newBalance = Number(wallet.balance) - a;
  await supabaseAdmin.from("wallets").update({ balance: newBalance }).eq("user_id", userId);
  await supabaseAdmin.from("transactions").insert([{ user_id: userId, amount: -a, type: "debit", reason, created_at: new Date().toISOString() }]);

  return res.json({ success: true, balance: newBalance });
}