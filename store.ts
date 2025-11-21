
import { create } from 'zustand';
import { GameStatus, GameState } from './types';

export const useGameStore = create<GameState>((set) => ({
  status: GameStatus.IDLE,
  score: 0,
  playerX: 0,
  isDucking: false,
  speed: 8,
  isAutoSpeed: true,
  gameId: 0,
  coinCollectionFlash: 0,
  setStatus: (status) => set({ status }),
  setScore: (score) => set({ score }),
  triggerCoinCollection: () => set({ coinCollectionFlash: Date.now() }),
  
  adjustSpeed: (delta) => set((state) => ({ 
    speed: Math.max(0, state.speed + delta),
    isAutoSpeed: false // Disables auto-increment when manually adjusted
  })),

  setAutoSpeed: (auto) => set({ isAutoSpeed: auto }),

  updateGame: (delta) => set((state) => {
    if (state.status !== GameStatus.PLAYING) return {};
    
    // Increase score by 100 per second
    const newScore = state.score + (delta * 100);
    
    let newSpeed = state.speed;

    if (state.isAutoSpeed) {
        // Ramp: +1 speed every 10 seconds (roughly)
        // 0.1 speed per second
        const acceleration = 0.1;
        newSpeed = Math.min(25, state.speed + (acceleration * delta));
    }

    return { 
      score: newScore, 
      speed: newSpeed 
    };
  }),

  setPlayerX: (x) => set({ playerX: x }),
  setIsDucking: (isDucking) => set({ isDucking }),
  resetGame: () => set((state) => ({ 
    status: GameStatus.PLAYING, 
    score: 0, 
    speed: 8,
    isAutoSpeed: true,
    playerX: 0,
    isDucking: false,
    coinCollectionFlash: 0,
    gameId: state.gameId + 1
  })),
}));
