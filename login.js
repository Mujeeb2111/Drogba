import { supabase } from "./_supabase.js";
import jwt from "jsonwebtoken";
const { ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET } = process.env;

function signJwt(payload){ return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" }); }

export default async function handler(req, res){
  if (req.method !== "POST") return res.status(405).end();
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const token = signJwt({ email, role: "admin" });
    return res.json({ success: true, token, user: { email, role: "admin" } });
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return res.status(401).json({ error: "Invalid credentials" });
  const user = data.user;
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const token = signJwt({ user_id: user.id, email: user.email });
  return res.json({ success: true, token, user: { id: user.id, email: user.email } });
}