-- ============================================
-- MIGRATION : sécuriser une base créée avec l'ancien schéma
-- ============================================
-- À exécuter une seule fois dans Supabase > SQL Editor,
-- puis exécuter la partie "FONCTION" de supabase_schema.sql.
-- ============================================

DROP POLICY IF EXISTS "Anyone can insert a play" ON plays;
DROP POLICY IF EXISTS "Anyone can read plays" ON plays;
DROP POLICY IF EXISTS "Anyone can update claim status" ON plays;

CREATE POLICY "Staff can read plays"
  ON plays
  FOR SELECT
  TO authenticated
  USING (true);

-- Si des doublons d'email existent déjà, cet index échouera :
-- les supprimer avant de le créer.
CREATE UNIQUE INDEX IF NOT EXISTS idx_plays_email ON plays (lower(email));
