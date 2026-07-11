import { supabase } from './supabaseClient';
import { UserData } from '../types';

// ============================================
// PLAY SERVICE
// ============================================
// Toutes les fonctions qui parlent à la base de données Supabase.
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


// --------------------------------------------
// 1. CRÉER UNE PARTIE
// --------------------------------------------
// Appelée quand un client remplit le formulaire et joue.
// Enregistre la partie et retourne l'objet créé.
// --------------------------------------------
export const createPlay = async (params: {
  userData: UserData;
  prizeLabel: string;
  isWin: boolean;
  qrToken: string | null;
  activationTime: number | null;
}): Promise<PlayRecord | null> => {
  const { userData, prizeLabel, isWin, qrToken, activationTime } = params;

  const { data, error } = await supabase
    .from('plays')
    .insert({
      first_name: userData.firstName,
      email: userData.email,
      phone: userData.phone,
      opt_in: userData.optIn,
      prize_label: prizeLabel,
      is_win: isWin,
      qr_token: qrToken,
      activation_time: activationTime ? new Date(activationTime).toISOString() : null,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating play:", error);
    return null;
  }

  return data as PlayRecord;
};


// --------------------------------------------
// 2. LIRE UNE PARTIE PAR TOKEN QR
// --------------------------------------------
// Utilisée par la page de scan du restaurateur.
// Retourne la partie correspondant au token, ou null.
// --------------------------------------------
export const getPlayByToken = async (
  qrToken: string
): Promise<PlayRecord | null> => {
  const { data, error } = await supabase
    .from('plays')
    .select('*')
    .eq('qr_token', qrToken)
    .single();

  if (error) {
    console.error("Error fetching play by token:", error);
    return null;
  }

  return data as PlayRecord;
};


// --------------------------------------------
// 3. VALIDER (CLAIM) UN CADEAU
// --------------------------------------------
// Appelée quand le restaurateur scanne un QR valide.
// Marque le cadeau comme récupéré pour empêcher la réutilisation.
// Retourne un objet indiquant le résultat.
// --------------------------------------------
export const claimPlay = async (
  qrToken: string
): Promise<{ success: boolean; message: string; play?: PlayRecord }> => {
  // 1. On récupère d'abord la partie
  const play = await getPlayByToken(qrToken);

  if (!play) {
    return { success: false, message: "QR code invalide ou introuvable." };
  }

  // 2. Vérifications
  if (!play.is_win) {
    return { success: false, message: "Ce ticket n'est pas gagnant." };
  }

  if (play.is_claimed) {
    return { success: false, message: "⚠️ Ce cadeau a déjà été récupéré !", play };
  }

  // Vérifier que le QR est bien activé (24h passées)
  if (play.activation_time && new Date(play.activation_time) > new Date()) {
    return {
      success: false,
      message: "⏳ Ce QR code n'est pas encore actif (attente de 24h).",
      play,
    };
  }

  // 3. On marque comme récupéré
  const { data, error } = await supabase
    .from('plays')
    .update({
      is_claimed: true,
      claimed_at: new Date().toISOString(),
    })
    .eq('qr_token', qrToken)
    .select()
    .single();

  if (error) {
    console.error("Error claiming play:", error);
    return { success: false, message: "Erreur lors de la validation." };
  }

  return {
    success: true,
    message: `✅ Cadeau validé : ${play.prize_label}`,
    play: data as PlayRecord,
  };
};


// --------------------------------------------
// 4. RÉCUPÉRER TOUTES LES PARTIES (DASHBOARD)
// --------------------------------------------
// Utilisée par le dashboard restaurateur pour afficher les stats.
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
