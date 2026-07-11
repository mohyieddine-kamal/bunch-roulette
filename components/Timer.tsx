import React, { useEffect, useState } from 'react';

interface TimerProps {
  endTime: number;
}

const Timer: React.FC<TimerProps> = ({ endTime }) => {
  const [timeLeft, setTimeLeft] = useState<{h: number, m: number, s: number} | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = endTime - new Date().getTime();

      if (difference > 0) {
        return {
          h: Math.floor((difference / (1000 * 60 * 60)) % 24),
          m: Math.floor((difference / 1000 / 60) % 60),
          s: Math.floor((difference / 1000) % 60),
        };
      }
      return null;
    };

    // Initial calc
    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime]);

  if (!timeLeft) {
    return <div className="text-xl font-bold text-red-500">Expiré</div>;
  }

  return (
    <div className="flex gap-2 justify-center my-4">
      <div className="flex flex-col items-center bg-gray-800 p-2 rounded w-16">
        <span className="text-2xl font-mono font-bold text-orange-400">{String(timeLeft.h).padStart(2, '0')}</span>
        <span className="text-[10px] uppercase text-gray-400">Heures</span>
      </div>
      <span className="text-2xl font-bold mt-1">:</span>
      <div className="flex flex-col items-center bg-gray-800 p-2 rounded w-16">
        <span className="text-2xl font-mono font-bold text-orange-400">{String(timeLeft.m).padStart(2, '0')}</span>
        <span className="text-[10px] uppercase text-gray-400">Min</span>
      </div>
      <span className="text-2xl font-bold mt-1">:</span>
      <div className="flex flex-col items-center bg-gray-800 p-2 rounded w-16">
        <span className="text-2xl font-mono font-bold text-orange-400">{String(timeLeft.s).padStart(2, '0')}</span>
        <span className="text-[10px] uppercase text-gray-400">Sec</span>
      </div>
    </div>
  );
};

export default Timer;