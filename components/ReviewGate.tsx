import React, { useState } from 'react';
import { Star, ExternalLink } from 'lucide-react';

interface ReviewGateProps {
  onReviewDone: () => void;
}

// ============================================
// REVIEW GATE
// ============================================
// Première étape : le client doit laisser un avis Google
// avant de pouvoir jouer à la roulette.
// (Honor system : on ouvre Google Reviews, puis on lui fait confiance)
// ============================================

// ⚠️ À REMPLACER par le vrai lien Google Reviews du restaurant
const GOOGLE_REVIEW_URL = "https://search.google.com/local/writereview?placeid=VOTRE_PLACE_ID";

const ReviewGate: React.FC<ReviewGateProps> = ({ onReviewDone }) => {
  const [hasClickedReview, setHasClickedReview] = useState(false);

  const handleReviewClick = () => {
    // Ouvre Google Reviews dans un nouvel onglet
    window.open(GOOGLE_REVIEW_URL, '_blank');
    setHasClickedReview(true);
  };

  return (
    <div className="bg-[#fdba74] text-orange-950 w-full rounded-3xl p-6 shadow-2xl border-4 border-orange-500 text-center mt-4">
      <div className="flex justify-center gap-1 mb-4">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={28} className="fill-orange-500 text-orange-500" />
        ))}
      </div>

      <h2 className="text-2xl font-bold mb-2">Laissez-nous un avis !</h2>
      <p className="text-orange-800 mb-6 text-sm">
        Partagez votre expérience sur Google et tentez de gagner un cadeau en tournant la roue 🎁
      </p>

      {/* Bouton pour laisser l'avis */}
      <button
        onClick={handleReviewClick}
        className="w-full bg-white text-orange-900 font-bold py-3 rounded-full shadow-lg flex justify-center items-center gap-2 mb-4 hover:bg-orange-50 transition"
      >
        <ExternalLink size={20} />
        Laisser un avis Google
      </button>

      {/* Bouton pour jouer (débloqué après avoir cliqué sur l'avis) */}
      {hasClickedReview && (
        <button
          onClick={onReviewDone}
          className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-full shadow-lg transform transition active:scale-95 animate-in fade-in duration-500"
        >
          J'ai laissé mon avis, JOUER 🎰
        </button>
      )}

      {!hasClickedReview && (
        <p className="text-xs text-orange-700 mt-2">
          Cliquez d'abord sur "Laisser un avis" pour débloquer le jeu
        </p>
      )}
    </div>
  );
};

export default ReviewGate;
