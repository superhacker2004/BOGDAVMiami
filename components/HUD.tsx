
import React, { useEffect, useState } from 'react';
import { Weapon } from '../types';
import { COLORS } from '../constants';

interface HUDProps {
  hp: number;
  armor: number;
  weapon: Weapon;
  level: number;
  combo: number;
  lastUltTime: number;
}

const HUD: React.FC<HUDProps> = ({ hp, armor, weapon, level, combo, lastUltTime }) => {
  const [ultPercent, setUltPercent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
        const now = Date.now();
        const diff = now - lastUltTime;
        setUltPercent(Math.min(100, (diff / 30000) * 100));
    }, 100);
    return () => clearInterval(interval);
  }, [lastUltTime]);

  return (
    <div className="fixed bottom-0 left-0 w-full p-8 flex justify-between items-end pointer-events-none select-none z-40">
      <div className="flex flex-col gap-4">
        {combo > 1 && (
            <div className="text-7xl font-black italic animate-bounce mb-4 uppercase" style={{ color: COLORS.GOLD, textShadow: `0 0 25px ${COLORS.GOLD}` }}>
                КОМБО x{combo}
            </div>
        )}
        
        <div className="mb-2">
            <div className="text-xl font-black italic uppercase text-red-500 mb-1">КРОВАВЫЙ ИМПУЛЬС (Q)</div>
            <div className="w-64 h-4 bg-gray-900 border-2 border-red-800">
                <div className="h-full bg-red-600 shadow-[0_0_10px_rgba(255,0,0,0.8)]" style={{ width: `${ultPercent}%`, transition: 'width 0.1s linear' }} />
            </div>
        </div>

        <div className="flex flex-col gap-2">
            <div 
              className="font-black text-2xl italic uppercase"
              style={{ color: COLORS.NEON_CYAN }}
            >
              БРОНЯ: {Math.max(0, Math.ceil(armor))}%
            </div>
            <div className="w-64 h-4 bg-gray-900 border-2" style={{ borderColor: COLORS.ARMOR }}>
              <div className="h-full" style={{ width: `${Math.max(0, armor)}%`, transition: 'width 0.3s linear', backgroundColor: COLORS.ARMOR }} />
            </div>

            <div 
              className="font-black text-4xl drop-shadow-[0_0_10px_rgba(255,0,255,0.8)] italic uppercase mt-2"
              style={{ color: COLORS.NEON_PINK }}
            >
              ЗДОРОВЬЕ: {hp === Infinity ? 'GOD' : `${Math.max(0, Math.ceil(hp))}%`}
            </div>
            <div className="w-96 h-8 bg-gray-900 border-4" style={{ borderColor: COLORS.NEON_GREEN }}>
              <div className="h-full" style={{ width: `${hp === Infinity ? 100 : Math.max(0, hp)}%`, transition: 'width 0.3s cubic-bezier(0,0,0,1)', backgroundColor: COLORS.NEON_GREEN }} />
            </div>
        </div>
      </div>
      
      <div className="text-right">
        <div className="text-3xl mb-3 uppercase tracking-[0.3em] font-black italic" style={{ color: COLORS.NEON_CYAN }}>УРОВЕНЬ {level + 1}</div>
        <div className="text-6xl font-black drop-shadow-[0_0_20px_rgba(255,0,255,1)] italic uppercase" style={{ color: COLORS.NEON_PINK }}>
            {weapon.type === 'FISTS' ? 'КУЛАКИ' : weapon.type === 'BAT' ? 'БИТА' : weapon.type === 'PHALLUS' ? 'РОЗОВЫЙ ФАЛОС' : weapon.type}
        </div>
        {!weapon.isMelee && (
           <div className="text-3xl mt-3 font-black italic uppercase" style={{ color: COLORS.NEON_CYAN }}>ПАТРОНЫ: {weapon.ammo === Infinity ? '∞' : `${weapon.ammo} / ${weapon.maxAmmo}`}</div>
        )}
      </div>
    </div>
  );
};

export default HUD;
