// Sends OTP email using Brevo (Sendinblue) HTTP API v3
import fetch from "node-fetch";

const BREVO_API_KEY = process.env.BREVO_API_KEY || "";
const EMAIL_FROM = process.env.EMAIL_FROM || "no-reply@gigaplug.local";

export async function sendOtpEmail(email, code) {
  if (!BREVO_API_KEY) {
    throw new Error("Missing BREVO_API_KEY");
  }

  const payload = {
    sender: { email: EMAIL_FROM, name: "Gigaplug" },
    to: [{ email }],
    subject: "Gigaplug verification code",
    htmlContent: `<p>Your Gigaplug verification code is <strong>${code}</strong>. It expires in 15 minutes.</p>`,
    textContent: `Your Gigaplug verification code is ${code}. It expires in 15 minutes.`
  };

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": BREVO_API_KEY
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Brevo send failed: ${res.status} ${text}`);
  }

  return res.json();
}