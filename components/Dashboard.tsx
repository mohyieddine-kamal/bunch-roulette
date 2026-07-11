import React, { useState, useEffect } from 'react';
import { getAllPlays, PlayRecord } from '../services/playService';
import { QrCode, Users, Gift, CheckCircle, ArrowLeft, RefreshCw } from 'lucide-react';

interface DashboardProps {
  onScan: () => void;
  onBack: () => void;
}

// ============================================
// DASHBOARD RESTAURATEUR
// ============================================
// Affiche les statistiques : nombre de parties, cadeaux gagnés,
// cadeaux récupérés, et la liste des dernières parties.
// Donne aussi accès à la page de scan.
// ============================================

const Dashboard: React.FC<DashboardProps> = ({ onScan, onBack }) => {
  const [plays, setPlays] = useState<PlayRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPlays = async () => {
    setLoading(true);
    const data = await getAllPlays();
    setPlays(data);
    setLoading(false);
  };

  useEffect(() => {
    loadPlays();
  }, []);

  // --- Calcul des statistiques ---
  const totalPlays = plays.length;
  const totalWins = plays.filter(p => p.is_win).length;
  const totalClaimed = plays.filter(p => p.is_claimed).length;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      {/* Header */}
      <div className="max-w-2xl mx-auto flex items-center justify-between mb-6 pt-4">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-orange-400">
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">Dashboard</h1>
        </div>
        <button onClick={loadPlays} className="text-orange-400">
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* --- Cartes statistiques --- */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <Users className="text-blue-400 mx-auto mb-2" size={28} />
            <p className="text-2xl font-bold">{totalPlays}</p>
            <p className="text-xs text-gray-400">Parties</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <Gift className="text-orange-400 mx-auto mb-2" size={28} />
            <p className="text-2xl font-bold">{totalWins}</p>
            <p className="text-xs text-gray-400">Gagnés</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center">
            <CheckCircle className="text-green-400 mx-auto mb-2" size={28} />
            <p className="text-2xl font-bold">{totalClaimed}</p>
            <p className="text-xs text-gray-400">Récupérés</p>
          </div>
        </div>

        {/* --- Bouton Scanner --- */}
        <button
          onClick={onScan}
          className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl shadow-lg flex justify-center items-center gap-2 mb-6"
        >
          <QrCode size={24} />
          Scanner un cadeau
        </button>

        {/* --- Liste des parties --- */}
        <h2 className="text-lg font-semibold mb-3">Dernières parties</h2>

        {loading ? (
          <p className="text-gray-400 text-center py-8">Chargement...</p>
        ) : plays.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Aucune partie pour l'instant</p>
        ) : (
          <div className="space-y-2">
            {plays.map((play) => (
              <div
                key={play.id}
                className="bg-gray-800 rounded-lg p-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold">{play.first_name}</p>
                  <p className="text-xs text-gray-400">{play.prize_label}</p>
                </div>
                <div className="text-right">
                  {play.is_win ? (
                    play.is_claimed ? (
                      <span className="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded-full">
                        Récupéré
                      </span>
                    ) : (
                      <span className="text-xs bg-orange-900/50 text-orange-400 px-2 py-1 rounded-full">
                        En attente
                      </span>
                    )
                  ) : (
                    <span className="text-xs bg-gray-700 text-gray-400 px-2 py-1 rounded-full">
                      Perdu
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
