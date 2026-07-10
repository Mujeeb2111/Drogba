import { supabaseAdmin } from "../_supabase.js";
export default async function handler(req, res){
  if (req.method !== "GET") return res.status(405).end();
  const { data } = await supabaseAdmin.from("pricing_tiers").select("*").order("amount");
  return res.json({ tiers: data || [] });
}