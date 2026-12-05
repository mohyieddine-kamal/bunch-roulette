// ============================================
// KEEP-ALIVE (cron Vercel, une fois par jour)
// ============================================
// Supabase met en pause les projets gratuits sans activité pendant
// 7 jours. Ce endpoint appelle la fonction SQL keep_alive(), qui ne
// lit aucune donnée client, pour garder la démo en ligne.
// Planifié dans vercel.json.
// ============================================

export async function GET(): Promise<Response> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return Response.json({ ok: false, error: 'missing_env' }, { status: 500 });
  }

  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  // Ancien format de clé (JWT "anon") : il faut aussi l'en-tête Authorization
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;

  const res = await fetch(`${url}/rest/v1/rpc/keep_alive`, { method: 'POST', headers, body: '{}' });

  return Response.json({ ok: res.ok, status: res.status }, { status: res.ok ? 200 : 502 });
}
