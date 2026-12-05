import { UserData } from '../types';

// ============================================
// EMAIL SERVICE (EmailJS)
// ============================================
// Envoie le QR code par email au gagnant.
// Utilise EmailJS = pas besoin de backend.
//
// SETUP (à faire sur emailjs.com) :
// 1. Créer un compte gratuit
// 2. Ajouter un "Email Service" (Gmail par ex)
// 3. Créer un "Email Template" avec les variables :
//    {{to_name}}, {{to_email}}, {{prize}}, {{qr_token}}
// 4. Mettre les 3 IDs dans .env (VITE_EMAILJS_*)
// Sans ces variables, aucun email n'est envoyé.
// ============================================

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

export const EMAIL_ENABLED = Boolean(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

export const sendPrizeEmail = async (params: {
  userData: UserData;
  prizeLabel: string;
  qrToken: string;
}): Promise<boolean> => {
  const { userData, prizeLabel, qrToken } = params;

  if (!EMAIL_ENABLED) return false;

  try {
    // On charge EmailJS dynamiquement
    const emailjs = (await import('@emailjs/browser')).default;

    // URL d'un QR code généré à la volée (via api gratuite)
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrToken)}`;

    await emailjs.send(
      EMAILJS_SERVICE_ID!,
      EMAILJS_TEMPLATE_ID!,
      {
        to_name: userData.firstName,
        to_email: userData.email,
        prize: prizeLabel,
        qr_token: qrToken,
        qr_image: qrImageUrl,
      },
      EMAILJS_PUBLIC_KEY!
    );

    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
};
