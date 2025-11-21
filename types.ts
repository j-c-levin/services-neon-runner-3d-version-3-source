
export enum GameStatus {
  IDLE = 'IDLE',
  CALIBRATING = 'CALIBRATING',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface GameState {
  status: GameStatus;
  score: number;
  playerX: number; // Fluid float value approx -1.5 (Left) to 1.5 (Right)
  isDucking: boolean;
  speed: number;
  isAutoSpeed: boolean; // Tracks if we are in auto-difficulty mode
  gameId: number; // Used to signal a hard reset to components
  coinCollectionFlash: number; // Timestamp for coin collection flash effect
  setStatus: (status: GameStatus) => void;
  setScore: (score: number) => void;
  updateGame: (delta: number) => void;
  setPlayerX: (x: number) => void;
  setIsDucking: (isDucking: boolean) => void;
  adjustSpeed: (delta: number) => void;
  setAutoSpeed: (auto: boolean) => void;
  triggerCoinCollection: () => void;
  resetGame: () => void;
}

// Type definitions for the global MediaPipe objects loaded via script tags
export interface PoseResults {
  poseLandmarks: Array<{ x: number; y: number; z: number; visibility: number }>;
  poseWorldLandmarks: Array<{ x: number; y: number; z: number; visibility: number }>;
  image: any;
}

export interface PoseConfig {
  locateFile: (file: string) => string;
}

export interface PoseOptions {
  modelComplexity: number;
  smoothLandmarks: boolean;
  enableSegmentation: boolean;
  smoothSegmentation: boolean;
  minDetectionConfidence: number;
  minTrackingConfidence: number;
}

declare global {
  interface Window {
    Pose: any;
    Camera: any;
  }
}
