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
// 4. Copier les 3 IDs ci-dessous
// ============================================

const EMAILJS_SERVICE_ID = "YOUR_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const EMAILJS_PUBLIC_KEY = "YOUR_PUBLIC_KEY";

export const sendPrizeEmail = async (params: {
  userData: UserData;
  prizeLabel: string;
  qrToken: string;
}): Promise<boolean> => {
  const { userData, prizeLabel, qrToken } = params;

  // Si EmailJS n'est pas encore configuré, on log juste (mode dev)
  if (EMAILJS_SERVICE_ID === "YOUR_SERVICE_ID") {
    console.warn("EmailJS not configured yet. Email that would be sent:", {
      to: userData.email,
      prize: prizeLabel,
      qrToken,
    });
    return true;
  }

  try {
    // On charge EmailJS dynamiquement
    // @ts-ignore
    const emailjs = (await import('@emailjs/browser')).default;

    // URL d'un QR code généré à la volée (via api gratuite)
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrToken}`;

    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      {
        to_name: userData.firstName,
        to_email: userData.email,
        prize: prizeLabel,
        qr_token: qrToken,
        qr_image: qrImageUrl,
      },
      EMAILJS_PUBLIC_KEY
    );

    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
};
