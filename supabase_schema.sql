-- ============================================
-- BUNCH ROULETTE - DATABASE SCHEMA
-- ============================================
-- À exécuter dans Supabase > SQL Editor > New Query > Run.
-- Le script peut être relancé sans risque : il crée ce qui manque
-- et met à jour une base créée avec une ancienne version.
-- ============================================


-- --------------------------------------------
-- TABLE 1: plays
-- --------------------------------------------
-- Chaque ligne = une partie jouée par un client.
-- Contient les infos du client, le prix gagné,
-- le token QR unique, et le statut du cadeau.
-- --------------------------------------------

CREATE TABLE IF NOT EXISTS plays (
  -- Identifiant unique de la partie (généré automatiquement)
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Infos du client (venant du formulaire)
  first_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  opt_in BOOLEAN DEFAULT false,

  -- Résultat de la partie
  prize_label TEXT NOT NULL,          -- Ex: "4 Nuggets", "PERDU"
  is_win BOOLEAN NOT NULL,            -- true si gagné, false si perdu

  -- Le token QR (unique, seulement pour les gagnants)
  qr_token TEXT UNIQUE,

  -- Gestion du cadeau
  activation_time TIMESTAMPTZ,        -- Quand le QR devient utilisable (24h après)
  is_claimed BOOLEAN DEFAULT false,   -- true quand le resto a scanné le QR
  claimed_at TIMESTAMPTZ,             -- Quand le cadeau a été récupéré

  -- Date de création de la partie
  created_at TIMESTAMPTZ DEFAULT now()
);


-- Index pour rechercher rapidement par token QR (utilisé au scan)
CREATE INDEX IF NOT EXISTS idx_plays_qr_token ON plays(qr_token);

-- Une seule partie par adresse email
-- (si une ancienne base contient des doublons, les supprimer avant)
CREATE UNIQUE INDEX IF NOT EXISTS idx_plays_email ON plays (lower(email));


-- --------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- --------------------------------------------
-- La table n'est PAS accessible directement depuis le navigateur
-- avec la clé anon : aucune policy n'est donnée au rôle anon.
-- Les clients passent uniquement par les fonctions ci-dessous,
-- qui s'exécutent côté serveur (SECURITY DEFINER).
-- --------------------------------------------

ALTER TABLE plays ENABLE ROW LEVEL SECURITY;

-- Anciennes policies publiques (premières versions du projet)
DROP POLICY IF EXISTS "Anyone can insert a play" ON plays;
DROP POLICY IF EXISTS "Anyone can read plays" ON plays;
DROP POLICY IF EXISTS "Anyone can update claim status" ON plays;
DROP POLICY IF EXISTS "Staff can read plays" ON plays;

-- Le personnel du restaurant (utilisateurs connectés via Supabase Auth)
-- peut lire les parties pour le dashboard.
CREATE POLICY "Staff can read plays"
  ON plays
  FOR SELECT
  TO authenticated
  USING (true);

-- Droits sur la table : depuis 2026, Supabase n'expose plus les nouvelles
-- tables automatiquement, les droits sont donc donnés explicitement.
REVOKE ALL ON plays FROM anon, authenticated;
GRANT SELECT ON plays TO authenticated;


-- --------------------------------------------
-- FONCTION 1 : play_wheel
-- --------------------------------------------
-- Appelée par le client quand il joue.
-- Le tirage, le token QR et la date d'activation sont décidés
-- ICI, dans la base : le navigateur ne peut pas choisir son lot.
-- Retourne le lot, le résultat et le token (ou NULL si perdu).
-- --------------------------------------------

CREATE OR REPLACE FUNCTION play_wheel(
  p_first_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_opt_in BOOLEAN
)
RETURNS TABLE (prize_label TEXT, is_win BOOLEAN, qr_token TEXT, activation_time TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prizes TEXT[] := ARRAY['4 Nuggets', 'Double Cheese', 'Sundae'];
  v_win BOOLEAN := random() < 0.5;
  v_label TEXT;
  v_token TEXT;
  v_activation TIMESTAMPTZ;
BEGIN
  IF coalesce(trim(p_first_name), '') = '' OR p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'invalid_input';
  END IF;

  IF EXISTS (SELECT 1 FROM plays WHERE lower(email) = lower(p_email)) THEN
    RAISE EXCEPTION 'already_played';
  END IF;

  IF v_win THEN
    v_label := v_prizes[1 + floor(random() * array_length(v_prizes, 1))::int];
    v_token := gen_random_uuid()::text;
    v_activation := now() + interval '24 hours';
  ELSE
    v_label := 'PERDU';
  END IF;

  INSERT INTO plays (first_name, email, phone, opt_in, prize_label, is_win, qr_token, activation_time)
  VALUES (trim(p_first_name), lower(p_email), p_phone, coalesce(p_opt_in, false),
          v_label, v_win, v_token, v_activation);

  RETURN QUERY SELECT v_label, v_win, v_token, v_activation;
END;
$$;


-- --------------------------------------------
-- FONCTION 2 : claim_prize
-- --------------------------------------------
-- Appelée par le personnel quand il scanne un QR.
-- La vérification et la mise à jour se font en UNE seule requête
-- (UPDATE ... WHERE), donc deux scans simultanés du même QR
-- ne peuvent pas valider le cadeau deux fois.
-- --------------------------------------------

CREATE OR REPLACE FUNCTION claim_prize(p_token TEXT)
RETURNS TABLE (status TEXT, first_name TEXT, prize_label TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_play plays%ROWTYPE;
BEGIN
  UPDATE plays
     SET is_claimed = true, claimed_at = now()
   WHERE plays.qr_token = p_token
     AND plays.is_win
     AND NOT plays.is_claimed
     AND plays.activation_time <= now()
  RETURNING * INTO v_play;

  IF FOUND THEN
    RETURN QUERY SELECT 'claimed'::text, v_play.first_name, v_play.prize_label;
    RETURN;
  END IF;

  -- Pas de mise à jour : on explique pourquoi
  SELECT * INTO v_play FROM plays WHERE plays.qr_token = p_token;
  IF NOT FOUND OR NOT v_play.is_win THEN
    RETURN QUERY SELECT 'invalid'::text, NULL::text, NULL::text;
  ELSIF v_play.is_claimed THEN
    RETURN QUERY SELECT 'already_claimed'::text, v_play.first_name, v_play.prize_label;
  ELSE
    RETURN QUERY SELECT 'not_active_yet'::text, v_play.first_name, v_play.prize_label;
  END IF;
END;
$$;


-- --------------------------------------------
-- FONCTION 3 : keep_alive
-- --------------------------------------------
-- Requête minimale appelée une fois par jour par le cron Vercel
-- (api/keep-alive.ts), pour que Supabase ne mette pas en pause
-- un projet gratuit sans activité. Ne lit aucune donnée client.
-- --------------------------------------------

CREATE OR REPLACE FUNCTION keep_alive()
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$ SELECT 1 $$;


-- --------------------------------------------
-- DROITS D'EXÉCUTION
-- --------------------------------------------
-- Les clients (anon) peuvent seulement jouer (et appeler keep_alive).
-- Seul le personnel connecté (authenticated) peut valider un cadeau.
-- --------------------------------------------

REVOKE ALL ON FUNCTION play_wheel(TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION claim_prize(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION keep_alive() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION play_wheel(TEXT, TEXT, TEXT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION claim_prize(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION keep_alive() TO anon;


-- ============================================
-- FIN DU SCHEMA
-- ============================================
