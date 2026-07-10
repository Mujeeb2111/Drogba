export default async function handler(req, res){
  if (req.method !== "GET") return res.status(405).end();
  const { FIVE_SIM_API_KEY } = process.env;
  if (FIVE_SIM_API_KEY) {
    try {
      const r = await fetch("https://5sim.net/v1/guest/services", { headers: { "Authorization": `Bearer ${FIVE_SIM_API_KEY}` }});
      if (r.ok) return res.json({ apps: await r.json() });
    } catch (e) { console.warn("5sim services failed", e); }
  }
  return res.json({ apps: ["WhatsApp","Telegram","Facebook","Instagram","Google / Gmail","TikTok"] });
}