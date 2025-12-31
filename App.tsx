
import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './engine/GameEngine';
import { GameState, LevelData, WeaponType, MaskType } from './types';
import { LEVELS, COLORS, WEAPONS, MASKS } from './constants';
import HUD from './components/HUD';
import { playMusic, playSound } from './engine/Utils';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.INTRO_LOGO);
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [selectedMask, setSelectedMask] = useState<MaskType>(MaskType.BOGDAV);
  const [stats, setStats] = useState<any>(null);
  const [showCheatMenu, setShowCheatMenu] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hudData, setHudData] = useState({ hp: 100, armor: 0, weapon: null, combo: 0, lastUltTime: 0 });

  // Persistence for unlocked levels
  const [unlockedLevels, setUnlockedLevels] = useState<number[]>(() => {
    const saved = localStorage.getItem('unlockedLevels');
    return saved ? JSON.parse(saved) : [0];
  });

  // Cheat state persistence across level loads
  const [cheats, setCheats] = useState({ godMode: false, infiniteAmmo: false });

  useEffect(() => {
    localStorage.setItem('unlockedLevels', JSON.stringify(unlockedLevels));
  }, [unlockedLevels]);

  useEffect(() => {
    if (gameState === GameState.INTRO_LOGO) {
        const t = setTimeout(() => setGameState(GameState.MENU), 3500);
        return () => clearTimeout(t);
    }
  }, [gameState]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
        if (e.code === 'KeyZ') {
            setShowCheatMenu(prev => !prev);
        }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    if (gameState === GameState.PLAYING && canvasRef.current && !engineRef.current) {
      engineRef.current = new GameEngine(
        canvasRef.current,
        (s) => {
            setStats(s);
            setGameState(GameState.WIN_RANKING);
            // Unlock next level
            setUnlockedLevels(prev => {
              if (selectedLevel + 1 < LEVELS.length && !prev.includes(selectedLevel + 1)) {
                return [...prev, selectedLevel + 1];
              }
              return prev;
            });
            engineRef.current = null;
        },
        () => {
            setGameState(GameState.DEATH);
            engineRef.current = null;
        }
      );
      engineRef.current.loadLevel(selectedLevel, selectedMask);
      
      engineRef.current.player.godMode = cheats.godMode;
      engineRef.current.player.infiniteAmmo = cheats.infiniteAmmo;
      if (cheats.godMode) engineRef.current.player.hp = Infinity;
    }
    
    let anim: number;
    const loop = () => {
      if (engineRef.current && gameState === GameState.PLAYING) {
        engineRef.current.update();
        engineRef.current.draw();
        setHudData({ 
            hp: engineRef.current.player.hp, 
            armor: engineRef.current.player.armor,
            weapon: engineRef.current.player.weapon as any,
            combo: engineRef.current.player.combo,
            lastUltTime: engineRef.current.player.lastUltTime
        });
      }
      anim = requestAnimationFrame(loop);
    };
    anim = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(anim);
  }, [gameState, selectedLevel, selectedMask, cheats]);

  const calculateStars = (s: any) => {
      let stars = 1;
      if (s.time < 35) stars++;
      if (s.variety > 1) stars++;
      if (s.combo > 2) stars++;
      if (s.deaths === 0) stars++;
      return stars;
  };

  const spawnWeapon = (type: WeaponType) => {
      if (engineRef.current) {
          engineRef.current.player.weapon = { ...WEAPONS[type] };
          if (!engineRef.current.player.weapon.isMelee) {
              engineRef.current.player.weapon.ammo = cheats.infiniteAmmo ? Infinity : WEAPONS[type].maxAmmo;
          }
          playSound('shot');
      }
  };

  const handleUnlockAll = () => {
    setUnlockedLevels(LEVELS.map((_, i) => i));
    playSound('shot');
  };

  const CheatMenu = () => (
      <div 
        className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-4"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
          <div className="bg-gray-900 border-4 border-yellow-400 p-10 w-full max-w-lg shadow-[0_0_80px_rgba(255,255,0,0.6)] flex flex-col pointer-events-auto">
              <h2 className="text-yellow-400 text-5xl font-black italic mb-8 text-center uppercase tracking-tighter">СЕКРЕТНЫЙ КОД</h2>
              
              <div className="flex flex-col gap-4 mb-8">
                  <button 
                    onClick={() => {
                      const active = !cheats.godMode;
                      setCheats(c => ({ ...c, godMode: active }));
                      if (engineRef.current) {
                          engineRef.current.player.godMode = active;
                          engineRef.current.player.hp = active ? Infinity : engineRef.current.player.maxHp;
                      }
                      playSound('text');
                    }} 
                    className={`py-5 font-black text-2xl uppercase transition-all shadow-lg ${cheats.godMode ? 'bg-green-600 text-white scale-105' : 'bg-gray-800 text-gray-500 hover:bg-gray-700'}`}
                  >
                      БЕССМЕРТИЕ: {cheats.godMode ? 'ON' : 'OFF'}
                  </button>
                  
                  <button 
                    onClick={() => {
                      const active = !cheats.infiniteAmmo;
                      setCheats(c => ({ ...c, infiniteAmmo: active }));
                      if (engineRef.current) {
                          engineRef.current.player.infiniteAmmo = active;
                          if (!engineRef.current.player.weapon.isMelee) {
                              engineRef.current.player.weapon.ammo = active ? Infinity : engineRef.current.player.weapon.maxAmmo;
                          }
                      }
                      playSound('text');
                    }} 
                    className={`py-5 font-black text-2xl uppercase transition-all shadow-lg ${cheats.infiniteAmmo ? 'bg-green-600 text-white scale-105' : 'bg-gray-800 text-gray-500 hover:bg-gray-700'}`}
                  >
                      БЕСКОНЕЧНЫЕ ПУЛИ: {cheats.infiniteAmmo ? 'ON' : 'OFF'}
                  </button>

                  <button 
                    onClick={handleUnlockAll}
                    className="py-5 bg-purple-700 hover:bg-purple-500 text-white font-black text-2xl uppercase shadow-lg transition-all"
                  >
                      ОТКРЫТЬ ВСЕ УРОВНИ
                  </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-8">
                  <button onClick={() => spawnWeapon(WeaponType.KATANA)} className="bg-cyan-700 hover:bg-cyan-400 p-3 font-black uppercase text-lg transition-all">КАТАНА</button>
                  <button onClick={() => spawnWeapon(WeaponType.SHOTGUN)} className="bg-cyan-700 hover:bg-cyan-400 p-3 font-black uppercase text-lg transition-all">ДРОБОВИК</button>
                  <button onClick={() => spawnWeapon(WeaponType.UZI)} className="bg-cyan-700 hover:bg-cyan-400 p-3 font-black uppercase text-lg transition-all">УЗИ</button>
                  <button onClick={() => spawnWeapon(WeaponType.PHALLUS)} className="bg-pink-600 hover:bg-pink-400 p-3 font-black uppercase text-lg transition-all shadow-[0_0_20px_pink]">РОЗОВЫЙ ФАЛОС</button>
              </div>

              <button 
                onClick={() => setShowCheatMenu(false)} 
                className="w-full py-6 bg-yellow-400 text-black font-black uppercase text-2xl italic hover:bg-white transition-all shadow-xl"
              >
                ВЕРНУТЬСЯ В БОЙ
              </button>
          </div>
      </div>
  );

  const Dialog = ({ text, onFinish }: { text: string, onFinish: () => void }) => {
      const [displayed, setDisplayed] = useState("");
      useEffect(() => {
          let i = 0;
          const interval = setInterval(() => {
              setDisplayed(text.slice(0, i));
              if (i > 0) playSound('text');
              i++;
              if (i > text.length) clearInterval(interval);
          }, 35);
          return () => clearInterval(interval);
      }, [text]);
      return (
          <div className="z-50 max-w-2xl bg-black border-4 border-pink-500 p-8 shadow-[0_0_50px_rgba(255,0,255,0.6)]">
              <div className="flex gap-6 items-start mb-6">
                <div className="w-28 h-28 bg-red-600 border-4 border-white flex items-center justify-center text-6xl animate-bounce">
                    {selectedMask === MaskType.BOGDAV ? '🐔' : selectedMask === MaskType.GRIZZLY ? '🐻' : '🐰'}
                </div>
                <div className="flex-1">
                    <h2 className="text-pink-400 text-3xl font-black mb-2 uppercase italic">БОГДАВ</h2>
                    <p className="text-2xl leading-relaxed text-cyan-300 min-h-[120px] font-bold italic">{displayed}</p>
                </div>
              </div>
              <button onClick={onFinish} className="w-full py-5 bg-pink-500 text-black text-3xl font-black hover:bg-white tracking-widest transition-all uppercase italic">ПОДТВЕРДИТЬ МИССИЮ</button>
          </div>
      );
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black text-white flex items-center justify-center font-mono select-none">
      <div className="vhs-overlay"></div>
      <div className="noise"></div>

      {showCheatMenu && <CheatMenu />}

      {gameState === GameState.INTRO_LOGO && (
          <div className="z-50 text-center animate-pulse">
              <h2 className="text-4xl text-cyan-400 font-bold mb-4 tracking-widest uppercase">ИГРА РАЗРАБОТАНА СПЕЦИАЛЬНО ДЛЯ</h2>
              <h1 className="text-8xl font-black text-pink-500 italic tracking-tighter drop-shadow-[0_0_30px_rgba(255,0,255,1)]">AKVARAK FAMILY</h1>
          </div>
      )}

      {gameState === GameState.MENU && (
        <div className="z-50 text-center scale-110">
          <h1 className="text-8xl font-black mb-16 italic tracking-tighter text-pink-500 drop-shadow-[0_0_40px_rgba(255,0,255,1)] animate-pulse">
            РОЖДЕСТВЕНСКАЯ <br/> РЕЗНЯ БОГДАВА
          </h1>
          <button onClick={() => { playMusic(); setGameState(GameState.LEVEL_SELECT); }} className="px-16 py-6 border-4 border-cyan-400 text-cyan-400 text-4xl font-bold hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_30px_rgba(0,255,255,0.5)] uppercase italic">
            НАЧАТЬ МИССИЮ
          </button>
        </div>
      )}

      {gameState === GameState.LEVEL_SELECT && (
          <div className="z-50 grid grid-cols-1 gap-6 w-full max-w-2xl p-12 bg-black/90 border-4 border-cyan-500 shadow-[0_0_60px_rgba(0,255,255,0.3)] overflow-y-auto max-h-[80vh]">
              <h2 className="text-5xl font-black text-cyan-400 mb-8 italic text-center uppercase">ВЫБОР КОНТРАКТА</h2>
              {LEVELS.map((l, i) => {
                  const isUnlocked = unlockedLevels.includes(i);
                  return (
                    <button 
                      key={i} 
                      disabled={!isUnlocked}
                      onClick={() => { 
                        if (isUnlocked) {
                          setSelectedLevel(i); 
                          setGameState(GameState.MASK_SELECT); 
                        }
                      }} 
                      className={`group relative flex justify-between items-center p-5 border-2 transition-all ${isUnlocked ? 'border-pink-500 hover:bg-pink-500 hover:text-black' : 'border-gray-700 opacity-40 cursor-not-allowed'}`}
                    >
                        <span className="text-3xl font-black uppercase italic text-left flex items-center gap-3">
                            {l.name} {!isUnlocked && <span className="text-xl">🔒</span>}
                        </span>
                        {isUnlocked && <span className="text-xl italic opacity-50 group-hover:opacity-100 font-bold uppercase whitespace-nowrap ml-4">УЛИЦЫ НЕОНА</span>}
                    </button>
                  );
              })}
          </div>
      )}

      {gameState === GameState.MASK_SELECT && (
          <div className="z-50 grid grid-cols-1 gap-8 w-full max-w-2xl p-12 bg-black/90 border-4 border-pink-500 shadow-[0_0_60px_rgba(255,255,255,0.3)]">
              <h2 className="text-5xl font-black text-pink-500 mb-8 italic text-center uppercase tracking-widest">ВЫБЕРИ МАСКУ</h2>
              <div className="grid grid-cols-1 gap-4">
                  {Object.entries(MASKS).map(([key, mask]) => (
                      <button 
                        key={key} 
                        onClick={() => { setSelectedMask(key as MaskType); setGameState(GameState.INTRO); }}
                        className="p-6 border-2 border-cyan-400 hover:bg-cyan-400 hover:text-black transition-all flex items-center gap-6 group"
                      >
                          <span className="text-5xl group-hover:scale-125 transition-transform">
                              {key === MaskType.BOGDAV ? '🐔' : key === MaskType.GRIZZLY ? '🐻' : '🐰'}
                          </span>
                          <div className="text-left">
                              <div className="text-3xl font-black uppercase italic">{mask.name}</div>
                              <div className="text-sm font-bold opacity-70 uppercase">{mask.desc}</div>
                          </div>
                      </button>
                  ))}
              </div>
          </div>
      )}

      {gameState === GameState.INTRO && (
        <Dialog 
            text={`Привет, Богдав. На адресе "${LEVELS[selectedLevel].name}" возникли проблемы. ${selectedLevel === 4 ? 'Клуб апостолов Битеши. Он собрал 10 своих самых преданных (и мелких) фанатов. Используй "Кровавый ИМПУЛЬС" на Q, чтобы выжить.' : selectedLevel === 5 ? 'Глев пытается уничтожить все праздничные елки! Останови его, пока он не сломал 10 штук.' : selectedLevel === 6 ? 'Артум спрятался в канализации. Он кидается... ну, ты увидишь.' : 'Пора прибраться к праздникам.'} Не забудь про подарки Санты и бронежилеты. Счастливого Нового Года...`}
            onFinish={() => setGameState(GameState.PLAYING)}
        />
      )}

      {gameState === GameState.PLAYING && (
        <>
          <canvas ref={canvasRef} width={1000} height={700} className="border-4 border-pink-500 shadow-[0_0_70px_rgba(255,0,255,0.4)] bg-[#0a0a0a]" />
          {hudData.weapon && <HUD hp={hudData.hp} armor={hudData.armor} weapon={hudData.weapon} level={selectedLevel} combo={hudData.combo} lastUltTime={hudData.lastUltTime} />}
        </>
      )}

      {gameState === GameState.WIN_RANKING && stats && (
          <div className="z-50 text-center bg-black/90 p-16 border-8 border-cyan-400 shadow-[0_0_120px_rgba(0,255,255,0.5)]">
              <h2 className="text-7xl font-black text-cyan-400 mb-8 italic uppercase">РЕЙТИНГ МИССИИ</h2>
              <div className="flex justify-center gap-6 mb-12 text-7xl">
                  {Array.from({length: 5}).map((_, i) => (
                      <span key={i} className={i < calculateStars(stats) ? "text-yellow-400 animate-bounce" : "text-gray-800"}>★</span>
                  ))}
              </div>
              <div className="grid grid-cols-2 gap-10 text-3xl mb-14 text-left uppercase font-black">
                  <div className="text-pink-400">ВРЕМЯ:</div><div className="text-white">{stats.time.toFixed(1)} СЕК</div>
                  <div className="text-pink-400">СТИЛЬ (ОРУЖИЕ):</div><div className="text-white">x{stats.variety}</div>
                  <div className="text-pink-400">МАКС. КОМБО:</div><div className="text-white">x{stats.combo}</div>
              </div>
              <button onClick={() => setGameState(GameState.LEVEL_SELECT)} className="w-full py-5 bg-cyan-400 text-black text-4xl font-black hover:bg-white uppercase italic">ДАЛЕЕ</button>
          </div>
      )}

      {gameState === GameState.DEATH && (
        <div className="z-50 text-center bg-red-900/10 p-24 animate-pulse">
          <h2 className="text-9xl font-black text-red-600 mb-14 drop-shadow-[0_0_50px_rgba(255,0,0,1)] italic uppercase">ТЫ МЕРТВ</h2>
          <button onClick={() => setGameState(GameState.LEVEL_SELECT)} className="px-20 py-8 border-4 border-white text-5xl font-black hover:bg-white hover:text-black uppercase italic">ПОВТОРИТЬ</button>
        </div>
      )}
    </div>
  );
};

export default App;
