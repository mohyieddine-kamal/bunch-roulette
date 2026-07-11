import React, { useEffect, useState } from 'react';
import { Prize } from '../types';
import { Sandwich, Drumstick, IceCream, Frown } from 'lucide-react';

interface WheelProps {
  prizes: Prize[];
  mustSpin: boolean;
  prizeNumber: number;
  onStopSpinning: () => void;
}

const Wheel: React.FC<WheelProps> = ({ prizes, mustSpin, prizeNumber, onStopSpinning }) => {
  const [rotation, setRotation] = useState(0);
  
  // Calculate segment angle
  const segments = prizes.length;
  const segAngle = 360 / segments;

  useEffect(() => {
    if (mustSpin) {
      // 1. Calculate the center of the target segment
      // In our setup (SVG rotated -90deg), 0deg is at 12 o'clock.
      // Prize 0 is [0, segAngle]. Center is segAngle/2.
      // To bring Center of Prize 0 to 12 o'clock, we need to rotate BACKWARDS by segAngle/2.
      // Formula: TargetRotation = 360 - (index * segAngle + segAngle/2)
      
      const offset = segAngle / 2;
      const targetSegmentAngle = (prizeNumber * segAngle) + offset;
      
      // We want to land exactly on 360 - targetSegmentAngle (normalized)
      // But we need to add many full spins (e.g. 5) to make it look like it's spinning.
      // Increased to 8 full spins for the 6-second duration
      const fullSpins = 8; 
      const spinAngle = (360 * fullSpins) + (360 - targetSegmentAngle);

      // Add to current rotation so we don't snap back to 0
      const newRotation = rotation + spinAngle;
      
      setRotation(newRotation);

      const timer = setTimeout(() => {
        onStopSpinning();
      }, 6000); // 6 seconds exactly

      return () => clearTimeout(timer);
    }
  }, [mustSpin, prizeNumber]);

  // SVG Helper
  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const renderIcon = (type: string, color: string) => {
    const props = { size: 32, color: color, className: "drop-shadow-sm" };
    switch (type) {
      case 'burger': return <Sandwich {...props} />;
      case 'nuggets': return <Drumstick {...props} />;
      case 'sundae': return <IceCream {...props} />;
      case 'loss': return <Frown {...props} />;
      default: return null;
    }
  };

  return (
    <div className="relative w-[320px] h-[320px] mx-auto my-6">
      {/* Container with border */}
      <div className="w-full h-full rounded-full border-[8px] border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.5)] overflow-hidden relative bg-orange-500">
        
        {/* The Rotating Wheel */}
        <div 
          className="w-full h-full rounded-full relative"
          style={{ 
            transform: `rotate(${rotation}deg)`,
            // cubic-bezier(0.2, 0, 0.1, 1) provides a strong initial burst and a very long, smooth tail off for 6s
            transition: mustSpin ? 'transform 6s cubic-bezier(0.2, 0, 0.1, 1)' : 'none'
          }}
        >
           <svg viewBox="-1 -1 2 2" className="w-full h-full transform -rotate-90">
            {prizes.map((prize, i) => {
              const startAngle = i * (1 / segments);
              const endAngle = (i + 1) * (1 / segments);
              const [startX, startY] = getCoordinatesForPercent(startAngle);
              const [endX, endY] = getCoordinatesForPercent(endAngle);
              const largeArcFlag = 1 / segments > 0.5 ? 1 : 0;
              const pathData = [
                `M ${startX} ${startY}`,
                `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
                `L 0 0`,
              ].join(' ');

              return (
                <path
                  key={prize.id}
                  d={pathData}
                  fill={prize.color}
                  stroke="#F97316"
                  strokeWidth="0.01"
                />
              );
            })}
          </svg>

          {/* Icons/Text Layer */}
          {prizes.map((prize, i) => {
            // Position items in the middle of the segment
            const angle = (i * segAngle) + (segAngle / 2);
            return (
              <div
                key={prize.id}
                className="absolute top-0 left-0 w-full h-full flex justify-center pt-4"
                style={{
                  transform: `rotate(${angle}deg)`,
                  transformOrigin: 'center center'
                }}
              >
                <div 
                  className="flex flex-col items-center mt-2"
                >
                  <div className="mb-1">
                    {renderIcon(prize.iconType, prize.textColor)}
                  </div>
                  <span 
                    className="text-[10px] font-black uppercase tracking-wider text-center w-20 leading-tight"
                    style={{ color: prize.textColor }}
                  >
                    {prize.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pointer (Center Top) */}
      <div className="absolute top-[-10px] left-1/2 transform -translate-x-1/2 z-20 filter drop-shadow-lg">
         <div className="w-8 h-10 bg-orange-600 rounded-b-full border-2 border-white flex items-end justify-center pb-1">
            <div className="w-2 h-2 bg-white rounded-full"></div>
         </div>
      </div>

      {/* Center Cap */}
      <div className="absolute top-1/2 left-1/2 w-14 h-14 bg-white rounded-full transform -translate-x-1/2 -translate-y-1/2 z-10 border-[6px] border-orange-500 shadow-md flex items-center justify-center">
         <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-xs">
           GO
         </div>
      </div>
    </div>
  );
};

export default Wheel;