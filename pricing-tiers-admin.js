import jwt from "jsonwebtoken";
import { supabaseAdmin } from "../_supabase.js";
const { ADMIN_EMAIL, JWT_SECRET } = process.env;
function verify(token){ return jwt.verify(token, JWT_SECRET); }

export default async function handler(req, res){
  if (req.method !== "PUT") return res.status(405).end();
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  let user;
  try { user = verify(token); } catch(e) { return res.status(401).json({ error: "Invalid token" }); }
  if (user.email !== ADMIN_EMAIL) return res.status(403).json({ error: "Admin only" });

  const { tiers } = req.body || {};
  if (!Array.isArray(tiers) || tiers.length === 0) return res.status(400).json({ error: "tiers required" });

  await supabaseAdmin.from("pricing_tiers").delete();
  const inserts = tiers.slice(0,5).map(a => ({ amount: Number(a), label: `₦${Number(a).toLocaleString("en-NG")}` }));
  await supabaseAdmin.from("pricing_tiers").insert(inserts);
  return res.json({ success: true, tiers: inserts });
}