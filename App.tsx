import React, { useState, useEffect, useRef } from 'react';
import Wheel from './components/Wheel';
import FormModal from './components/FormModal';
import Timer from './components/Timer';
import ReviewGate from './components/ReviewGate';
import Dashboard from './components/Dashboard';
import ScanPage from './components/ScanPage';
// @ts-ignore
import { QRCodeSVG } from 'qrcode.react';
import { PRIZES } from './constants';
import { GameState, UserData } from './types';
import { createPlay } from './services/playService';
import { sendPrizeEmail } from './services/emailService';
import { Smartphone, MonitorX } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

// SOUND ASSETS
const SPIN_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3";
const WIN_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3";
const LOSE_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3";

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
  const [reviewDone, setReviewDone] = useState(false);
  const [mustSpin, setMustSpin] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [timerEnd, setTimerEnd] = useState<number | null>(null);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

    const checkMobile = () => {
      if (window.innerWidth > 768) setGameState(GameState.DESKTOP_BLOCK);
      else if (gameState === GameState.DESKTOP_BLOCK) setGameState(GameState.IDLE);
    };
    checkMobile();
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
    }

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
    setUserData(data);

    // LOGIQUE GAGNÉ / PERDU
    const lossPrizes = PRIZES.map((p, i) => ({ ...p, index: i })).filter(p => p.isLoss);
    const winPrizes = PRIZES.map((p, i) => ({ ...p, index: i })).filter(p => !p.isLoss);
    const isWin = Math.random() > 0.5;

    const targetIndex = isWin
      ? winPrizes[Math.floor(Math.random() * winPrizes.length)].index
      : lossPrizes[Math.floor(Math.random() * lossPrizes.length)].index;

    setPrizeIndex(targetIndex);

    // Génère un token QR pour les gagnants
    let token: string | null = null;
    if (!PRIZES[targetIndex].isLoss) token = uuidv4();
    setQrToken(token);

    const activationTime = token ? Date.now() + 24 * 60 * 60 * 1000 : null; // 24h

    // Enregistre la partie dans Supabase
    await createPlay({
      userData: data,
      prizeLabel: PRIZES[targetIndex].label,
      isWin: !PRIZES[targetIndex].isLoss,
      qrToken: token,
      activationTime,
    });

    // Envoie l'email avec le QR (seulement si gagnant)
    if (token) {
      await sendPrizeEmail({
        userData: data,
        prizeLabel: PRIZES[targetIndex].label,
        qrToken: token,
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
      const endTime = Date.now() + 24 * 60 * 60 * 1000;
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
  if (view === 'dashboard') {
    return <Dashboard onScan={() => setView('scan')} onBack={() => setView('game')} />;
  }

  if (view === 'scan') {
    return <ScanPage onBack={() => setView('dashboard')} />;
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

      <header className="relative z-10 pt-8 pb-4">
        <h1 className="text-5xl md:text-6xl font-script text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">Bunch</h1>
      </header>

      <main className="relative z-10 w-full max-w-lg px-4 flex-grow flex flex-col items-center">

        {/* ETAPE 1 : REVIEW GATE (avant tout) */}
        {gameState === GameState.IDLE && !reviewDone && (
          <ReviewGate onReviewDone={() => setReviewDone(true)} />
        )}

        {/* ETAPE 2 : LA ROUE (apres review) */}
        {(gameState === GameState.IDLE && reviewDone) ||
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

        {gameState === GameState.IDLE && reviewDone && (
          <button
            onClick={handlePlayClick}
            className="mt-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-4 px-10 rounded-full shadow-md"
          >JOUER LA PARTIE</button>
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
            <h2 className="text-3xl font-bold mb-2">Felicitations !</h2>
            <p className="text-lg font-medium mb-4">Vous avez gagne : <strong>{currentPrize.label}</strong></p>

            {qrToken && (
              <div className="mb-4 flex flex-col items-center">
                <div className="bg-white p-3 rounded-xl">
                  <QRCodeSVG value={qrToken} size={150} />
                </div>
                {gameState === GameState.WON_PENDING && (
                  <p className="text-sm mt-2 text-gray-700">Le QR code sera actif dans 24h</p>
                )}
                {gameState === GameState.WON_ACTIVE && (
                  <p className="text-sm mt-2 text-gray-700">Le QR code est actif, presentez-le au restaurant</p>
                )}
              </div>
            )}

            <p className="text-xs text-orange-800 mt-2">
              Un email avec votre QR code vous a ete envoye
            </p>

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

        {/* --- BOUTON RESET (TESTS) --- */}
        <button
          onClick={() => {
            localStorage.clear();
            window.location.reload();
          }}
          className="mt-4 bg-red-500 text-white py-2 px-4 rounded-full text-sm"
        >
          Reset LocalStorage
        </button>
      </main>
    </div>
  );
};

export default App;
