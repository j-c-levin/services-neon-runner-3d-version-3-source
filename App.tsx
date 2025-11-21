
import React, { useEffect, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { WebcamController } from './components/WebcamController';
import { useGameStore } from './store';
import { GameStatus } from './types';
import { Play, RefreshCw, Trophy, Gauge, Settings2 } from 'lucide-react';

const App: React.FC = () => {
  const { status, score, speed, isAutoSpeed, resetGame, adjustSpeed, setAutoSpeed, coinCollectionFlash } = useGameStore();
  const [showCoinEffect, setShowCoinEffect] = useState(false);
  const [coinEffectOpacity, setCoinEffectOpacity] = useState(0);

  // Keyboard debug controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === '+' || e.key === '=') {
            adjustSpeed(1);
        } else if (e.key === '-' || e.key === '_') {
            adjustSpeed(-1);
        } else if (e.key === 'p' || e.key === 'P') {
            setAutoSpeed(true);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adjustSpeed, setAutoSpeed]);

  // Coin collection flash effect
  useEffect(() => {
    if (coinCollectionFlash > 0) {
      setShowCoinEffect(true);
      setCoinEffectOpacity(1);
      
      // Fade out the flash effect
      const fadeInterval = setInterval(() => {
        setCoinEffectOpacity(prev => {
          const newOpacity = prev - 0.1;
          if (newOpacity <= 0) {
            clearInterval(fadeInterval);
            setTimeout(() => setShowCoinEffect(false), 100);
            return 0;
          }
          return newOpacity;
        });
      }, 50);

      return () => clearInterval(fadeInterval);
    }
  }, [coinCollectionFlash]);

  return (
    <div className="relative w-full h-screen overflow-hidden font-sans">
      {/* 3D Layer */}
      <GameCanvas />
      
      {/* Controller Layer (Webcam) */}
      <WebcamController />

      {/* Coin Collection Flash Effect */}
      {showCoinEffect && (
        <div 
          className="absolute inset-0 pointer-events-none flex items-center justify-center z-50"
          style={{ 
            opacity: coinEffectOpacity,
            transition: 'opacity 0.05s linear'
          }}
        >
          {/* Flash overlay */}
          <div 
            className="absolute inset-0 bg-gradient-to-br from-yellow-400/30 via-amber-400/20 to-transparent animate-pulse"
            style={{
              animationDuration: '0.3s'
            }}
          />
          {/* Score popup */}
          <div 
            className="relative text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-500 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]"
            style={{
              transform: `scale(${1 + (1 - coinEffectOpacity) * 0.5}) translateY(${(1 - coinEffectOpacity) * -50}px)`,
              transition: 'transform 0.05s linear'
            }}
          >
            +1000
          </div>
        </div>
      )}

      {/* UI Overlay Layer */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
        
        {/* HUD */}
        <div className="flex justify-between items-start">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 drop-shadow-[0_0_10px_rgba(168,85,247,0.5)] italic">
                    NEON RUNNER
                </h1>
                <div className="flex items-center gap-2 text-cyan-300">
                    <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"/>
                    <span className="text-xs tracking-widest uppercase opacity-80">System Online</span>
                </div>
                
                <div className="mt-2 flex flex-col gap-1 text-cyan-500/70 text-[10px]">
                    <div className="flex items-center gap-2">
                        <Gauge size={12} />
                        <span>SPEED: {speed.toFixed(1)}</span>
                        <span className={`px-1 rounded text-[9px] font-bold ${isAutoSpeed ? 'bg-cyan-900 text-cyan-200' : 'bg-yellow-900 text-yellow-200'}`}>
                            {isAutoSpeed ? 'AUTO' : 'MANUAL'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] opacity-50">
                       <Settings2 size={10} />
                       <span>+/- to Adjust, 'P' for Auto</span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-lg p-4 rounded-xl border border-white/10">
                <Trophy className="text-yellow-400" size={28} />
                <div className="flex flex-col">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider">Score</span>
                    <span className="text-2xl font-mono font-bold text-white leading-none">{Math.floor(score).toString().padStart(6, '0')}</span>
                </div>
            </div>
        </div>

        {/* Game Status Modals */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
            {status === GameStatus.IDLE && (
                <div className="bg-black/80 backdrop-blur-xl border border-cyan-500/30 p-12 rounded-2xl flex flex-col items-center gap-6 max-w-md text-center shadow-[0_0_50px_rgba(6,182,212,0.2)]">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg mb-2 animate-bounce">
                        <Play size={40} className="text-white ml-1" />
                    </div>
                    <h2 className="text-3xl font-bold text-white">Ready to Run?</h2>
                    <p className="text-gray-400">
                        Stand back so the camera can see your upper body. 
                        <br/>Lean <b>Left</b> or <b>Right</b> to dodge obstacles.
                    </p>
                    <button 
                        onClick={resetGame}
                        className="group relative px-8 py-4 bg-cyan-500 text-black font-bold text-lg rounded-full overflow-hidden transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(6,182,212,0.6)]"
                    >
                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"/>
                        <span className="relative">START ENGINE</span>
                    </button>
                </div>
            )}

            {status === GameStatus.GAME_OVER && (
                <div className="bg-red-950/90 backdrop-blur-xl border border-red-500/50 p-12 rounded-2xl flex flex-col items-center gap-6 max-w-md text-center animate-in fade-in zoom-in duration-300">
                     <h2 className="text-5xl font-black text-red-500 tracking-tighter drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">CRASHED</h2>
                     <div className="flex flex-col gap-1 my-4">
                        <span className="text-sm text-red-300 uppercase tracking-widest">Final Score</span>
                        <span className="text-6xl font-mono font-bold text-white">{Math.floor(score)}</span>
                     </div>
                    <button 
                        onClick={resetGame}
                        className="flex items-center gap-2 px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
                    >
                        <RefreshCw size={20} />
                        TRY AGAIN
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default App;
