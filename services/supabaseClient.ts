import { createClient } from '@supabase/supabase-js';

// ============================================
// CONNEXION SUPABASE
// ============================================
// L'URL et la clé anon viennent du fichier .env (voir .env.example).
// La clé anon est publique par nature : la sécurité repose sur les
// Row Level Security policies et les fonctions SQL de supabase_schema.sql.
// ============================================

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
