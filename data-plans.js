import { supabaseAdmin } from "./_supabase.js";
const MARKUP = 20;
const FALLBACK_RAW = {
  "MTN":[ { n:"500 MB - Weekly (SME)", a:307 }, { n:"1 GB - Monthly (SME)", a:563 } ],
  "Glo":[ { n:"200 MB - 14d (SME)", a:94 } ],
  "9mobile":[ { n:"50 MB - 30d (SME)", a:25 } ],
  "Airtel":[ { n:"1GB - 1d (Awoof)", a:485 } ]
};
let cache = null, cachedAt = 0;
const TTL = 60*60*1000;

export default async function handler(req, res){
  if (req.method !== "GET") return res.status(405).end();
  const now = Date.now();
  if (cache && (now - cachedAt) < TTL) return res.json(cache);

  const { CLUBKONNECT_API_KEY, CLUBKONNECT_USERID } = process.env;
  if (CLUBKONNECT_API_KEY && CLUBKONNECT_USERID) {
    try {
      const response = await fetch(`https://api.clubkonnect.ng/v1/plans?user=${CLUBKONNECT_USERID}`, { headers: { "Authorization": `Bearer ${CLUBKONNECT_API_KEY}` }});
      if (response.ok) {
        const data = await response.json();
        const networks = {};
        if (data.networks) {
          for (const k of Object.keys(data.networks)) {
            networks[k] = data.networks[k].map(p => ({ name: p.name || p.n, cost: p.cost || p.a, sellingPrice: Math.ceil((p.cost || p.a) + MARKUP) }));
          }
        } else if (Array.isArray(data)) {
          data.forEach(item => {
            const net = item.network || "unknown";
            networks[net] = networks[net] || [];
            const cost = item.cost || item.a || 0;
            networks[net].push({ name: item.name || item.n, cost, sellingPrice: Math.ceil(cost + MARKUP) });
          });
        }
        cache = { networks, fetchedFrom: "clubkonnect" };
        cachedAt = now;
        return res.json(cache);
      }
    } catch (e) { console.warn("clubkonnect fetch failed", e); }
  }

  // fallback
  const networks = {};
  for (const k of Object.keys(FALLBACK_RAW)) {
    networks[k] = FALLBACK_RAW[k].map(p => ({ name: p.n, cost: p.a, sellingPrice: Math.ceil(p.a + MARKUP) }));
  }
  cache = { networks, fetchedFrom: "fallback" };
  cachedAt = now;
  return res.json(cache);
}