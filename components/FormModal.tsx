import React, { useState } from 'react';
import { UserData } from '../types';
import { Loader2 } from 'lucide-react';

interface FormModalProps {
  onSubmit: (data: UserData) => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

const FormModal: React.FC<FormModalProps> = ({ onSubmit, onCancel, isSubmitting }) => {
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [optIn, setOptIn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) return;
    onSubmit({ firstName: firstName.trim(), email: email.trim(), phone: phone.trim(), optIn });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-[#fdba74] w-full max-w-md rounded-3xl p-6 shadow-2xl border-4 border-orange-500 relative">
        
        <h2 className="text-2xl font-bold text-center text-orange-900 mb-2">
          C'est presque fait !
        </h2>
        <p className="text-orange-800 text-center mb-6 text-sm">
          Remplissez ce formulaire pour lancer la roue.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              placeholder="Prénom"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/50 border border-orange-300 placeholder-orange-700/50 text-orange-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              required
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/50 border border-orange-300 placeholder-orange-700/50 text-orange-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              required
            />
          </div>
          <div>
            <input
              type="tel"
              placeholder="Numéro mobile (facultatif)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/50 border border-orange-300 placeholder-orange-700/50 text-orange-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          <div className="flex items-start gap-3 mt-4">
            <input
              type="checkbox"
              id="optIn"
              checked={optIn}
              onChange={(e) => setOptIn(e.target.checked)}
              className="mt-1 w-5 h-5 text-orange-600 rounded focus:ring-orange-500 border-gray-300"
            />
            <label htmlFor="optIn" className="text-xs text-orange-900 leading-tight">
              J'accepte de recevoir les offres du restaurant par email ou SMS (facultatif, sans lien avec le jeu).
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-6 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-full shadow-lg transform transition active:scale-95 disabled:opacity-70 flex justify-center items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Traitement...
              </>
            ) : (
              "LANCER LA ROUE"
            )}
          </button>
        </form>

        <button 
          onClick={onCancel}
          className="absolute top-4 right-4 text-orange-800 hover:text-orange-900"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default FormModal;