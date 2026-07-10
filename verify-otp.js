import { supabaseAdmin } from "./_supabase.js";
import jwt from "jsonwebtoken";

const { JWT_SECRET, SQUADCO_SECRET_KEY } = process.env;

function signJwt(payload){ return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" }); }

async function createSquadcoAccount(email){
  if (!SQUADCO_SECRET_KEY) {
    return { account_number: String(7081224590 + Math.floor(Math.random()*10000)), bank_name: "Wema Bank" };
  }
  try {
    const resp = await fetch("https://api.squadco.com/v1/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${SQUADCO_SECRET_KEY}` },
      body: JSON.stringify({ email, reference: `GGP-${Date.now()}` })
    });
    if (!resp.ok) return { account_number: String(7081224590 + Math.floor(Math.random()*10000)), bank_name: "Wema Bank" };
    const data = await resp.json();
    return { account_number: data.account_number || (""+ (7081224590 + Math.floor(Math.random()*10000))), bank_name: data.bank_name || "Wema Bank" };
  } catch (e) {
    console.warn("squadco account create failed", e);
    return { account_number: String(7081224590 + Math.floor(Math.random()*10000)), bank_name: "Wema Bank" };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { email, code } = req.body || {};
  if (!email || !code) return res.status(400).json({ error: "email and code required" });

  const { data: rows, error } = await supabaseAdmin.from("email_otps")
    .select("*").eq("email", email).eq("code", code).order("created_at", { ascending: false }).limit(1);

  if (error) { console.error(error); return res.status(500).json({ error: "DB error" }); }
  const row = rows && rows[0];
  if (!row) return res.status(400).json({ error: "Invalid code" });
  if (new Date(row.expires_at) < new Date()) return res.status(400).json({ error: "Code expired" });

  const passwordPlain = row.password_plain;
  if (!passwordPlain) return res.status(500).json({ error: "Missing password in OTP record" });

  const create = await supabaseAdmin.auth.admin.createUser({ email, password: passwordPlain, email_confirm: true });
  if (create.error) {
    if (!create.error.message?.includes("already exists")) {
      console.error("createUser error:", create.error);
      return res.status(500).json({ error: "Error creating user" });
    }
  }

  let user = create.user;
  if (!user) {
    try {
      const r = await supabaseAdmin.auth.admin.getUserByEmail(email);
      user = r.data;
    } catch (e) {
      console.error("getUserByEmail", e);
    }
  }

  if (!user) return res.status(500).json({ error: "Cannot create/find user" });

  await supabaseAdmin.from("profiles").upsert({ id: user.id, email });

  const squad = await createSquadcoAccount(email);

  await supabaseAdmin.from("wallets").insert([{ user_id: user.id, balance: 0, account_number: squad.account_number, bank_name: squad.bank_name }]);

  await supabaseAdmin.from("email_otps").delete().eq("email", email).eq("code", code);

  const token = signJwt({ user_id: user.id, email });
  return res.json({ success: true, token, user: { id: user.id, email, account_number: squad.account_number, bank_name: squad.bank_name } });
}