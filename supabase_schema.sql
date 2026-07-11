-- ============================================
-- BUNCH ROULETTE - DATABASE SCHEMA
-- ============================================
-- Ce fichier crée les tables nécessaires pour le système.
-- À exécuter dans Supabase > SQL Editor > New Query
-- ============================================


-- --------------------------------------------
-- TABLE 1: plays
-- --------------------------------------------
-- Chaque ligne = une partie jouée par un client.
-- Contient les infos du client, le prix gagné,
-- le token QR unique, et le statut du cadeau.
-- --------------------------------------------

CREATE TABLE plays (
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
CREATE INDEX idx_plays_qr_token ON plays(qr_token);


-- --------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- --------------------------------------------
-- On active la sécurité au niveau des lignes.
-- Sans policy, personne ne peut rien faire = sécurisé par défaut.
-- --------------------------------------------

ALTER TABLE plays ENABLE ROW LEVEL SECURITY;


-- POLICY 1: Autoriser l'insertion publique (le client qui joue)
-- N'importe qui peut créer une partie (INSERT)
CREATE POLICY "Anyone can insert a play"
  ON plays
  FOR INSERT
  TO anon
  WITH CHECK (true);


-- POLICY 2: Autoriser la lecture publique par token QR
-- Le client peut lire SA partie via son token (pour afficher le QR)
CREATE POLICY "Anyone can read plays"
  ON plays
  FOR SELECT
  TO anon
  USING (true);


-- POLICY 3: Autoriser la mise à jour (pour marquer comme récupéré)
-- Nécessaire pour le scan du restaurateur
CREATE POLICY "Anyone can update claim status"
  ON plays
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);


-- ============================================
-- FIN DU SCHEMA
-- ============================================
-- Note: Les policies sont "ouvertes" (anon) pour simplifier le MVP.
-- En production, on sécuriserait davantage avec l'authentification.
-- ============================================
