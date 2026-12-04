import { supabase } from './supabaseClient';
import { UserData } from '../types';

// ============================================
// PLAY SERVICE
// ============================================
// Toutes les fonctions qui parlent à la base de données Supabase.
// Le navigateur n'écrit jamais directement dans la table `plays` :
// il appelle des fonctions SQL (RPC) qui décident du résultat côté
// serveur. Voir supabase_schema.sql.
// ============================================


// Le type d'une "partie" telle qu'elle est stockée en base
export interface PlayRecord {
  id: string;
  first_name: string;
  email: string;
  phone: string | null;
  opt_in: boolean;
  prize_label: string;
  is_win: boolean;
  qr_token: string | null;
  activation_time: string | null;
  is_claimed: boolean;
  claimed_at: string | null;
  created_at: string;
}

// Résultat d'une partie, tiré par la base de données
export interface PlayResult {
  prizeLabel: string;
  isWin: boolean;
  qrToken: string | null;
  activationTime: number | null;
}


// --------------------------------------------
// 1. JOUER UNE PARTIE
// --------------------------------------------
// Le lot, le token QR et la date d'activation sont décidés par la
// fonction SQL `play_wheel`. Une seule partie par adresse email.
// --------------------------------------------
export const playWheel = async (
  userData: UserData
): Promise<{ result?: PlayResult; error?: string }> => {
  const { data, error } = await supabase.rpc('play_wheel', {
    p_first_name: userData.firstName,
    p_email: userData.email,
    p_phone: userData.phone || null,
    p_opt_in: userData.optIn,
  });

  if (error) {
    console.error("Error playing:", error);
    if (error.message.includes('already_played')) {
      return { error: "Vous avez déjà joué avec cette adresse email." };
    }
    if (error.message.includes('invalid_input')) {
      return { error: "Merci de vérifier votre prénom et votre email." };
    }
    return { error: "Une erreur est survenue, merci de réessayer." };
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    result: {
      prizeLabel: row.prize_label,
      isWin: row.is_win,
      qrToken: row.qr_token,
      activationTime: row.activation_time ? new Date(row.activation_time).getTime() : null,
    },
  };
};


// --------------------------------------------
// 2. VALIDER (CLAIM) UN CADEAU
// --------------------------------------------
// Appelée quand le personnel scanne un QR. Réservée aux comptes
// connectés : la vérification (gagnant, actif, pas déjà utilisé) et
// la mise à jour se font en une seule requête dans `claim_prize`.
// --------------------------------------------
export const claimPlay = async (
  qrToken: string
): Promise<{ success: boolean; message: string; play?: { first_name: string; prize_label: string } }> => {
  const { data, error } = await supabase.rpc('claim_prize', { p_token: qrToken });

  if (error) {
    console.error("Error claiming play:", error);
    return { success: false, message: "Erreur lors de la validation." };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const play = row?.first_name ? { first_name: row.first_name, prize_label: row.prize_label } : undefined;

  switch (row?.status) {
    case 'claimed':
      return { success: true, message: `✅ Cadeau validé : ${row.prize_label}`, play };
    case 'already_claimed':
      return { success: false, message: "⚠️ Ce cadeau a déjà été récupéré !", play };
    case 'not_active_yet':
      return { success: false, message: "⏳ Ce QR code n'est pas encore actif (attente de 24h).", play };
    default:
      return { success: false, message: "QR code invalide ou introuvable." };
  }
};


// --------------------------------------------
// 3. RÉCUPÉRER TOUTES LES PARTIES (DASHBOARD)
// --------------------------------------------
// Lecture autorisée uniquement au personnel connecté (policy RLS).
// --------------------------------------------
export const getAllPlays = async (): Promise<PlayRecord[]> => {
  const { data, error } = await supabase
    .from('plays')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching all plays:", error);
    return [];
  }

  return data as PlayRecord[];
};
