import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://iuwqkyrflqpllvuvrout.supabase.co";

const supabaseKey =
  import.meta.env.VITE_SUPABASE_KEY ||
  "sb_publishable_bLolQChx-DLOX4fEmvgKfg_h75XUfII";

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
