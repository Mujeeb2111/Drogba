import { supabaseAdmin } from "../_supabase.js";
import { sendOtpEmail } from "../_mail.js";

function genOtp() { return Math.floor(100000 + Math.random()*900000).toString(); }

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  const code = genOtp();
  const expiresAt = new Date(Date.now() + 15*60*1000).toISOString(); // 15m

  const { error } = await supabaseAdmin
    .from("email_otps")
    .insert([{ email, code, password_plain: password, expires_at: expiresAt }]);

  if (error) {
    console.error("email_otps insert:", error);
    return res.status(500).json({ error: "DB error storing OTP" });
  }

  try {
    await sendOtpEmail(email, code);
  } catch (err) {
    console.warn("send mail failed:", err);
    // don't fail the request; email might be delayed
  }

  if (process.env.DEV_BYPASS_OTP === "true") {
    // return code directly in response (temporary debug only)
    return res.json({ success: true, message: "Verification code created (dev)", code });
  }

  return res.json({ success: true, message: "Verification code sent" });
}