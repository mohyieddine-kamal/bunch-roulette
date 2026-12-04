import React from 'react';
import { Star, ExternalLink } from 'lucide-react';

// ============================================
// REVIEW PROMPT
// ============================================
// Invitation facultative à laisser un avis Google, affichée APRÈS la
// partie. Elle n'est liée à aucun lot : Google interdit d'offrir une
// récompense en échange d'un avis.
// ============================================

const GOOGLE_REVIEW_URL = import.meta.env.VITE_GOOGLE_REVIEW_URL as string | undefined;

const ReviewPrompt: React.FC = () => {
  if (!GOOGLE_REVIEW_URL) return null;

  return (
    <div className="w-full rounded-2xl bg-white/10 p-4 text-center text-white mt-4">
      <div className="flex justify-center gap-1 mb-2">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={18} className="fill-orange-400 text-orange-400" />
        ))}
      </div>
      <p className="text-sm mb-3">Vous avez aimé votre repas ? Votre avis nous aide beaucoup.</p>
      <a
        href={GOOGLE_REVIEW_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 bg-white text-orange-900 font-semibold py-2 px-5 rounded-full text-sm"
      >
        <ExternalLink size={16} />
        Laisser un avis Google
      </a>
    </div>
  );
};

export default ReviewPrompt;
