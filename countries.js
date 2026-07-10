export default async function handler(req, res){
  if (req.method !== "GET") return res.status(405).end();
  const { FIVE_SIM_API_KEY } = process.env;
  if (FIVE_SIM_API_KEY) {
    try {
      const r = await fetch("https://5sim.net/v1/guest/countries", { headers: { "Authorization": `Bearer ${FIVE_SIM_API_KEY}` }});
      if (r.ok) return res.json({ countries: await r.json() });
    } catch (e) { console.warn("5sim countries failed", e); }
  }
  const fallback = [
    { n:"Nigeria", f:"🇳🇬", c:200 }, { n:"Germany", f:"🇩🇪", c:1000 }, { n:"United Kingdom", f:"🇬🇧", c:600 }
  ];
  return res.json({ countries: fallback });
}