import React, { useState, useEffect, useRef } from 'react';
import { claimPlay, PlayRecord } from '../services/playService';
import { CheckCircle2, XCircle, Camera, ArrowLeft } from 'lucide-react';
// @ts-ignore
import jsQR from 'jsqr';

interface ScanPageProps {
  onBack: () => void;
}

// ============================================
// SCAN PAGE (RESTAURATEUR)
// ============================================
// Le restaurateur scanne le QR code du client gagnant.
// Le système vérifie si le cadeau est valide et pas déjà utilisé.
// ============================================

type ScanResult = {
  success: boolean;
  message: string;
  play?: PlayRecord;
} | null;

const ScanPage: React.FC<ScanPageProps> = ({ onBack }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(true);
  const [result, setResult] = useState<ScanResult>(null);
  const [manualToken, setManualToken] = useState('');
  const streamRef = useRef<MediaStream | null>(null);

  // --- Démarrer la caméra ---
  useEffect(() => {
    if (!scanning) return;

    let animationId: number;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' } // caméra arrière
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          scanLoop();
        }
      } catch (err) {
        console.error("Camera error:", err);
      }
    };

    const scanLoop = () => {
      if (!scanning || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height);
        if (imageData) {
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code) {
            handleScannedToken(code.data);
            return; // On arrête la boucle une fois qu'on a un QR
          }
        }
      }
      animationId = requestAnimationFrame(scanLoop);
    };

    startCamera();

    return () => {
      cancelAnimationFrame(animationId);
      stopCamera();
    };
  }, [scanning]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  // --- Gérer un token scanné ---
  const handleScannedToken = async (token: string) => {
    setScanning(false);
    stopCamera();
    const res = await claimPlay(token);
    setResult(res);
  };

  // --- Validation manuelle (au cas où la caméra ne marche pas) ---
  const handleManualSubmit = async () => {
    if (!manualToken.trim()) return;
    setScanning(false);
    const res = await claimPlay(manualToken.trim());
    setResult(res);
  };

  // --- Scanner à nouveau ---
  const handleScanAgain = () => {
    setResult(null);
    setManualToken('');
    setScanning(true);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-md flex items-center gap-3 mb-6 pt-4">
        <button onClick={onBack} className="text-orange-400">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">Scanner un cadeau</h1>
      </div>

      {/* --- Zone de scan --- */}
      {scanning && !result && (
        <div className="w-full max-w-md">
          <div className="relative rounded-2xl overflow-hidden border-4 border-orange-500 aspect-square bg-black">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            {/* Cadre de visée */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-2/3 h-2/3 border-2 border-white/50 rounded-lg"></div>
            </div>
          </div>
          <p className="text-center text-gray-400 mt-4 flex items-center justify-center gap-2">
            <Camera size={18} /> Placez le QR code dans le cadre
          </p>

          {/* Saisie manuelle */}
          <div className="mt-6 border-t border-gray-700 pt-4">
            <p className="text-sm text-gray-400 mb-2">Ou saisir le code manuellement :</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Token QR"
                className="flex-grow px-3 py-2 rounded-lg bg-gray-800 border border-gray-600 text-white text-sm"
              />
              <button
                onClick={handleManualSubmit}
                className="bg-orange-600 px-4 rounded-lg font-semibold text-sm"
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Résultat --- */}
      {result && (
        <div className="w-full max-w-md">
          <div className={`rounded-2xl p-8 text-center border-4 ${
            result.success ? 'bg-green-900/30 border-green-500' : 'bg-red-900/30 border-red-500'
          }`}>
            {result.success ? (
              <CheckCircle2 size={64} className="text-green-500 mx-auto mb-4" />
            ) : (
              <XCircle size={64} className="text-red-500 mx-auto mb-4" />
            )}

            <h2 className="text-2xl font-bold mb-2">
              {result.success ? 'Validé !' : 'Refusé'}
            </h2>
            <p className="text-lg mb-4">{result.message}</p>

            {result.play && (
              <div className="bg-black/30 rounded-lg p-4 text-left text-sm space-y-1 mt-4">
                <p><span className="text-gray-400">Client :</span> {result.play.first_name}</p>
                <p><span className="text-gray-400">Prix :</span> {result.play.prize_label}</p>
                <p><span className="text-gray-400">Email :</span> {result.play.email}</p>
              </div>
            )}
          </div>

          <button
            onClick={handleScanAgain}
            className="w-full mt-6 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-full"
          >
            Scanner un autre QR
          </button>
        </div>
      )}
    </div>
  );
};

export default ScanPage;
