import { createClient } from '@supabase/supabase-js';

// ============================================
// CONNEXION SUPABASE
// ============================================
// Ces valeurs sont publiques (anon key) donc OK dans le frontend.
// La sécurité est gérée par les Row Level Security policies.
// ============================================

const SUPABASE_URL = "https://boywezwtcoaqwduuloxj.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJveXdlend0Y29hcXdkdXVsb3hqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTcyODUsImV4cCI6MjA5OTAzMzI4NX0.3YeiohitJ10UtmXltJsAyXMIHaFZcwO9KjsEUX8xtYg";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
