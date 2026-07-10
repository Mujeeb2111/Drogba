import jwt from "jsonwebtoken";
import { supabaseAdmin } from "../_supabase.js";

const { JWT_SECRET } = process.env;
function verify(token){ return jwt.verify(token, JWT_SECRET); }

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  let user;
  try { user = verify(token); } catch (e) { return res.status(401).json({ error: "Invalid token" }); }
  const userId = user.user_id;
  const { data, error } = await supabaseAdmin.from("wallets").select("*").eq("user_id", userId).limit(1).single();
  if (error) return res.status(500).json({ error: "DB error" });
  return res.json({ balance: Number(data.balance || 0), account_number: data.account_number, bank_name: data.bank_name });
}