import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import Wheel from './components/Wheel';
import FormModal from './components/FormModal';
import Timer from './components/Timer';
import ReviewPrompt from './components/ReviewPrompt';
// @ts-ignore
import { QRCodeSVG } from 'qrcode.react';
import { PRIZES } from './constants';
import { GameState, UserData } from './types';
import { playWheel } from './services/playService';
import { supabase } from './services/supabaseClient';
import { sendPrizeEmail, EMAIL_ENABLED } from './services/emailService';
import { Smartphone, MonitorX } from 'lucide-react';

// Pages du personnel chargées à la demande : les clients ne
// téléchargent ni le scanner (jsQR) ni le dashboard.
const StaffLogin = lazy(() => import('./components/StaffLogin'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const ScanPage = lazy(() => import('./components/ScanPage'));

// SOUND ASSETS
const SPIN_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3";
const WIN_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3";
const LOSE_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3";

// Mode démo (portfolio) : jeu accessible sur ordinateur, bandeau
// "démo" et bouton pour rejouer. Activé avec VITE_DEMO_MODE=true.
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

// Les différentes "pages" de l'app
type AppView = 'game' | 'dashboard' | 'scan';

const App: React.FC = () => {
  // --- Routage simple basé sur l'URL ---
  const getInitialView = (): AppView => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'dashboard') return 'dashboard';
    if (view === 'scan') return 'scan';
    return 'game';
  };

  const [view, setView] = useState<AppView>(getInitialView());

  // --- États du jeu ---
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [mustSpin, setMustSpin] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [timerEnd, setTimerEnd] = useState<number | null>(null);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);

  // --- Session du personnel (dashboard / scan) ---
  const [staffLoggedIn, setStaffLoggedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setStaffLoggedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setStaffLoggedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const spinAudio = useRef<HTMLAudioElement | null>(null);
  const winAudio = useRef<HTMLAudioElement | null>(null);
  const loseAudio = useRef<HTMLAudioElement | null>(null);

  // --- INIT AUDIO + MOBILE CHECK + LOCAL STORAGE ---
  useEffect(() => {
    if (view !== 'game') return;

    spinAudio.current = new Audio(SPIN_SOUND_URL);
    spinAudio.current.loop = true;
    winAudio.current = new Audio(WIN_SOUND_URL);
    loseAudio.current = new Audio(LOSE_SOUND_URL);

    // Jeu réservé au mobile (sauf en mode démo)
    const checkMobile = () => {
      if (DEMO_MODE) return;
      if (window.innerWidth > 768) setGameState(GameState.DESKTOP_BLOCK);
      else setGameState(prev => (prev === GameState.DESKTOP_BLOCK ? GameState.IDLE : prev));
    };
    window.addEventListener('resize', checkMobile);

    // Reprendre une session précédente (localStorage)
    const savedEnd = localStorage.getItem('bunch_timer_end');
    const savedPrize = localStorage.getItem('bunch_prize');
    const savedQr = localStorage.getItem('bunch_qr');
    const hasPlayed = localStorage.getItem('bunch_played');

    if (hasPlayed && savedEnd && savedPrize && savedQr) {
      const end = parseInt(savedEnd, 10);
      setTimerEnd(end);
      setPrizeIndex(PRIZES.findIndex(p => p.label === savedPrize));
      setQrToken(savedQr);
      if (Date.now() < end) setGameState(GameState.WON_PENDING);
      else setGameState(GameState.WON_ACTIVE);
    } else if (hasPlayed) {
      setGameState(GameState.PLAYED_LOSS);
    }
    checkMobile();

    return () => window.removeEventListener('resize', checkMobile);
  }, [view]);

  // --- ACTIVATION AUTO APRÈS 24H ---
  useEffect(() => {
    if (gameState === GameState.WON_PENDING && timerEnd) {
      const interval = setInterval(() => {
        if (Date.now() >= timerEnd) {
          setGameState(GameState.WON_ACTIVE);
          clearInterval(interval);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [gameState, timerEnd]);

  const handlePlayClick = () => {
    if (gameState === GameState.IDLE) setGameState(GameState.FORM_OPEN);
  };

  const handleFormSubmit = async (data: UserData) => {
    setIsSubmitting(true);
    setPlayError(null);
    setUserData(data);

    // Le tirage est fait par la base de données (play_wheel)
    const { result, error } = await playWheel(data);
    if (!result) {
      setIsSubmitting(false);
      setPlayError(error ?? "Une erreur est survenue.");
      setGameState(GameState.IDLE);
      return;
    }

    // Case de la roue correspondant au résultat
    const candidates = PRIZES
      .map((p, i) => ({ ...p, index: i }))
      .filter(p => (result.isWin ? p.label === result.prizeLabel : p.isLoss));
    const targetIndex = candidates[Math.floor(Math.random() * candidates.length)].index;

    setPrizeIndex(targetIndex);
    setQrToken(result.qrToken);
    setTimerEnd(result.activationTime);

    // Envoie l'email avec le QR (seulement si gagnant)
    if (result.qrToken) {
      await sendPrizeEmail({
        userData: data,
        prizeLabel: result.prizeLabel,
        qrToken: result.qrToken,
      });
    }

    setIsSubmitting(false);
    setGameState(GameState.SPINNING);
    setMustSpin(true);

    if (spinAudio.current) spinAudio.current.play().catch(() => {});
  };

  const handleStopSpinning = () => {
    setMustSpin(false);
    if (spinAudio.current) { spinAudio.current.pause(); spinAudio.current.currentTime = 0; }

    const wonPrize = PRIZES[prizeIndex];
    localStorage.setItem('bunch_played', 'true');

    if (wonPrize.isLoss) {
      setGameState(GameState.PLAYED_LOSS);
      if (loseAudio.current) loseAudio.current.play().catch(() => {});
    } else {
      // Date d'activation fixée par la base (24h après la partie)
      const endTime = timerEnd ?? Date.now() + 24 * 60 * 60 * 1000;
      setTimerEnd(endTime);
      localStorage.setItem('bunch_timer_end', endTime.toString());
      localStorage.setItem('bunch_prize', wonPrize.label);
      localStorage.setItem('bunch_qr', qrToken || '');
      setGameState(GameState.WON_PENDING);
      if (winAudio.current) winAudio.current.play().catch(() => {});
    }
  };

  const currentPrize = PRIZES[prizeIndex];

  // ============================================
  // ROUTAGE : DASHBOARD / SCAN / JEU
  // ============================================
  if (view === 'dashboard' || view === 'scan') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-gray-900" />}>
        {!staffLoggedIn ? (
          <StaffLogin onBack={() => setView('game')} />
        ) : view === 'dashboard' ? (
          <Dashboard onScan={() => setView('scan')} onBack={() => setView('game')} />
        ) : (
          <ScanPage onBack={() => setView('dashboard')} />
        )}
      </Suspense>
    );
  }

  // --- BLOCAGE DESKTOP (jeu client uniquement) ---
  if (gameState === GameState.DESKTOP_BLOCK) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8 text-center text-white">
        <MonitorX size={64} className="text-orange-500 mb-6" />
        <h1 className="text-3xl font-bold mb-4">Version Mobile Uniquement</h1>
        <p className="text-gray-400 max-w-md">
          Pour garantir l'équité du jeu et éviter la triche, cette expérience est accessible uniquement sur smartphone.
        </p>
        <div className="mt-8 flex items-center gap-2 text-orange-400 font-semibold border border-orange-500/30 p-4 rounded-lg bg-orange-900/20">
          <Smartphone size={24} />
          <span>Scannez le QR code avec votre téléphone</span>
        </div>
      </div>
    );
  }

  // ============================================
  // JEU CLIENT
  // ============================================
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black font-sans relative overflow-hidden flex flex-col items-center">

      {DEMO_MODE && (
        <div className="relative z-20 w-full bg-orange-500 text-white text-center text-xs sm:text-sm font-semibold py-2 px-4">
          Démo portfolio : aucun lot réel n'est distribué. Utilisez un email de test.
        </div>
      )}

      <header className="relative z-10 pt-8 pb-4">
        <h1 className="text-5xl md:text-6xl font-script text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">Bunch</h1>
      </header>

      <main className="relative z-10 w-full max-w-lg px-4 flex-grow flex flex-col items-center">

        {/* LA ROUE */}
        {gameState === GameState.IDLE ||
         gameState === GameState.FORM_OPEN ||
         gameState === GameState.SPINNING ? (
          <div className="w-full flex justify-center scale-90 md:scale-100 transition-all">
            <Wheel
              prizes={PRIZES}
              mustSpin={mustSpin}
              prizeNumber={prizeIndex}
              onStopSpinning={handleStopSpinning}
            />
          </div>
        ) : null}

        {gameState === GameState.IDLE && (
          <button
            onClick={handlePlayClick}
            className="mt-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-4 px-10 rounded-full shadow-md"
          >JOUER LA PARTIE</button>
        )}

        {playError && gameState === GameState.IDLE && (
          <p className="mt-3 text-sm text-red-300 text-center">{playError}</p>
        )}

        {gameState === GameState.FORM_OPEN && (
          <FormModal
            onSubmit={handleFormSubmit}
            onCancel={() => setGameState(GameState.IDLE)}
            isSubmitting={isSubmitting}
          />
        )}

        {/* --- ECRAN GAGNE AVEC QR --- */}
        {(gameState === GameState.WON_PENDING || gameState === GameState.WON_ACTIVE) && (
          <div className="bg-[#fdba74] text-orange-950 w-full rounded-3xl p-6 shadow-2xl border-4 border-orange-500 text-center mt-4 mb-20">
            <h2 className="text-3xl font-bold mb-2">Félicitations !</h2>
            <p className="text-lg font-medium mb-4">Vous avez gagné : <strong>{currentPrize.label}</strong></p>

            {qrToken && (
              <div className="mb-4 flex flex-col items-center">
                <div className="bg-white p-3 rounded-xl">
                  <QRCodeSVG value={qrToken} size={150} />
                </div>
                {gameState === GameState.WON_PENDING && (
                  <p className="text-sm mt-2 text-gray-700">Le QR code sera actif dans 24 h</p>
                )}
                {gameState === GameState.WON_ACTIVE && (
                  <p className="text-sm mt-2 text-gray-700">Le QR code est actif, présentez-le au restaurant</p>
                )}
              </div>
            )}

            {EMAIL_ENABLED && (
              <p className="text-xs text-orange-800 mt-2">
                Un email avec votre QR code vous a été envoyé
              </p>
            )}

            {timerEnd && gameState === GameState.WON_PENDING && <Timer endTime={timerEnd} />}
          </div>
        )}

        {/* --- ECRAN PERDU --- */}
        {gameState === GameState.PLAYED_LOSS && (
          <div className="bg-[#fdba74] text-orange-950 w-full rounded-3xl p-6 shadow-2xl border-4 border-orange-500 text-center mt-4 mb-20">
            <h2 className="text-3xl font-bold mb-2">Dommage !</h2>
            <p className="text-lg font-medium">Ce n'est pas votre jour de chance.</p>
          </div>
        )}

        {(gameState === GameState.WON_PENDING || gameState === GameState.WON_ACTIVE ||
          gameState === GameState.PLAYED_LOSS) && <ReviewPrompt />}

        {/* --- BOUTON REJOUER (développement et démo) --- */}
        {(import.meta.env.DEV || DEMO_MODE) &&
         (gameState === GameState.WON_PENDING || gameState === GameState.WON_ACTIVE ||
          gameState === GameState.PLAYED_LOSS) && (
          <button
            onClick={() => {
              ['bunch_played', 'bunch_timer_end', 'bunch_prize', 'bunch_qr']
                .forEach(key => localStorage.removeItem(key));
              window.location.reload();
            }}
            className="mt-4 mb-10 bg-white/10 hover:bg-white/20 text-white py-2 px-5 rounded-full text-sm"
          >
            Rejouer avec un autre email
          </button>
        )}
      </main>
    </div>
  );
};

export default App;
