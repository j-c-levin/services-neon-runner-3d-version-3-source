import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, PerspectiveCamera, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import { Vector2 } from 'three';
import { Player } from './Player';
import { World } from './World';
import { ObstacleManager } from './ObstacleManager';
import { CoinManager } from './CoinManager';
import { useGameStore } from '../store';
import { GameStatus } from '../types';

const GameContent = () => {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 3, 8]} fov={60} />
      <color attach="background" args={['#050510']} />
      <fog attach="fog" args={['#050510', 10, 50]} />

      <ambientLight intensity={0.5} />
      <spotLight position={[10, 10, 10]} angle={0.5} penumbra={1} intensity={1} castShadow />

      <World />
      <Player />
      <ObstacleManager />
      <CoinManager />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      <EffectComposer>
        <Bloom luminanceThreshold={0.5} luminanceSmoothing={0.9} height={300} intensity={1.5} />
        <ChromaticAberration offset={new Vector2(0.002, 0.002)} />
      </EffectComposer>
    </>
  );
};

export const GameCanvas: React.FC = () => {
  const status = useGameStore(state => state.status);
  const isPaused = status !== GameStatus.PLAYING;

  return (
    <div className="w-full h-full absolute inset-0 bg-gradient-to-b from-slate-900 to-black">
      <Canvas shadows dpr={[1, 2]}>
        <Suspense fallback={null}>
          <GameContent />
        </Suspense>
      </Canvas>
    </div>
  );
};
