// Shared supabase clients for serverless routes
import { createClient } from "@supabase/supabase-js";

const {
  SUPABASE_URL,
  SUPABASE_KEY,
  SUPABASE_SERVICE_ROLE_KEY
} = process.env;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.warn("Missing SUPABASE_URL or SUPABASE_KEY in environment");
}
if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.warn("Missing SUPABASE_SERVICE_ROLE_KEY in environment - some admin actions will fail");
}

// public client
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
// admin/service client (requires service role key)
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);