import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { Lock, ArrowLeft } from 'lucide-react';

interface StaffLoginProps {
  onBack: () => void;
}

// ============================================
// CONNEXION PERSONNEL
// ============================================
// Le dashboard et la page de scan sont réservés au personnel.
// Les comptes sont créés dans Supabase > Authentication > Users.
// ============================================

const StaffLogin: React.FC<StaffLoginProps> = ({ onBack }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError("Email ou mot de passe incorrect.");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 flex flex-col items-center justify-center">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-gray-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="text-orange-400">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Lock size={20} /> Espace restaurant
          </h1>
        </div>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600"
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600"
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange-600 hover:bg-orange-700 py-2 rounded-full font-semibold disabled:opacity-50"
        >
          {loading ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
};

export default StaffLogin;
