import { supabaseAdmin } from "../_supabase.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const payload = req.body || {};
  try {
    if (payload.status !== "success") return res.status(200).json({ received: true });

    let userId = null;
    if (payload.reference && payload.reference.includes("|")) {
      const parts = payload.reference.split("|");
      const maybeB64 = parts[1];
      try {
        const email = Buffer.from(maybeB64, "base64").toString("utf-8");
        const userResp = await supabaseAdmin.auth.admin.getUserByEmail(email).catch(()=>null);
        if (userResp && userResp.data && userResp.data.id) userId = userResp.data.id;
        else {
          const { data: p } = await supabaseAdmin.from("profiles").select("id").eq("email", email).limit(1).single();
          if (p && p.id) userId = p.id;
        }
      } catch (e) { /* ignore */ }
    }
    if (!userId && payload.metadata && payload.metadata.user_id) userId = payload.metadata.user_id;

    if (!userId) {
      console.warn("squadco webhook could not resolve user for payload", payload);
      return res.status(200).json({ received: true });
    }

    const amount = Number(payload.amount) || 0;
    if (amount <= 0) return res.status(200).json({ received: true });

    const { data: wallet } = await supabaseAdmin.from("wallets").select("*").eq("user_id", userId).limit(1).single();
    const newBalance = Number((wallet?.balance || 0)) + amount;
    await supabaseAdmin.from("wallets").update({ balance: newBalance }).eq("user_id", userId);
    await supabaseAdmin.from("transactions").insert([{ user_id: userId, amount, type: "credit", reason: "squadco_funding", reference: payload.reference, meta: payload, created_at: new Date().toISOString() }]);

    return res.json({ success: true });
  } catch (err) {
    console.error("webhook error:", err);
    return res.status(500).json({ error: "server error" });
  }
}