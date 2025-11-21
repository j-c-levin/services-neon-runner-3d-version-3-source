import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store';
import { GameStatus } from '../types';
import * as THREE from 'three';

interface CoinData {
  id: number;
  x: number; // World X Position
  z: number;
  y: number; // Height: high (levitate) or low (floor)
  active: boolean;
  collected: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number; // Velocity X
  vy: number; // Velocity Y
  vz: number; // Velocity Z
  life: number; // 0 to 1, starts at 1, decreases to 0
  maxLife: number; // Duration in seconds
}

const SPAWN_DISTANCE = -100;
const DESPAWN_DISTANCE = 10;
const COIN_SPAWN_CHANCE = 0.3; // 30% chance to spawn a coin when conditions are met
const COIN_SPAWN_INTERVAL = 15; // Spawn coins every ~15 units of gap (between obstacles)

export const CoinManager: React.FC = () => {
  const { speed, status, playerX, isDucking, setScore, gameId } = useGameStore();
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  
  // Track when we last spawned a coin to control spawn frequency
  const lastCoinSpawnZRef = useRef<number | null>(null);
  
  // Refs for logic to avoid dependency loops
  const coinsRef = useRef<CoinData[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  
  // Reset coins when gameId changes (restart)
  useEffect(() => {
    setCoins([]);
    setParticles([]);
    coinsRef.current = [];
    particlesRef.current = [];
    lastCoinSpawnZRef.current = null;
  }, [gameId]);

  // Sync refs
  useEffect(() => {
    coinsRef.current = coins;
  }, [coins]);

  useEffect(() => {
    particlesRef.current = particles;
  }, [particles]);

  // Pre-create geometries for performance
  const coinGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32), []);
  const particleGeo = useMemo(() => new THREE.SphereGeometry(0.1, 8, 8), []);
  
  // Track elapsed time for coin rotation
  const timeRef = useRef(0);

  // Function to create particle burst
  const createParticleBurst = (x: number, y: number, z: number) => {
    const particleCount = 40; // Increased from 20 to 40
    const newParticles: Particle[] = [];
    
    for (let i = 0; i < particleCount; i++) {
      // Random direction in all directions
      const angle = Math.random() * Math.PI * 2;
      const elevation = Math.random() * Math.PI;
      const speed = 3 + Math.random() * 4; // Increased speed: 3 to 7
      
      const vx = Math.sin(elevation) * Math.cos(angle) * speed;
      const vy = Math.sin(elevation) * Math.sin(angle) * speed;
      const vz = Math.cos(elevation) * speed;
      
      newParticles.push({
        id: Date.now() + i,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        life: 1.0,
        maxLife: 1.2 + Math.random() * 0.6 // Longer life: 1.2 to 1.8 seconds
      });
    }
    
    setParticles(prev => [...prev, ...newParticles]);
  };

  useFrame((state, delta) => {
    timeRef.current = state.clock.elapsedTime;
    if (status !== GameStatus.PLAYING) return;

    const moveDistance = speed * delta;
    
    // 1. Move Coins
    let nextCoins = coinsRef.current.map(coin => ({
      ...coin,
      z: coin.z + moveDistance
    })).filter(coin => coin.z < DESPAWN_DISTANCE && !coin.collected);

    // 2. Spawn Logic - spawn coins between obstacles
    // Obstacles spawn at -100 when minZ > -75 (gap of 25)
    // We'll spawn coins in the middle of gaps, around -87 to -80
    // This ensures coins are between obstacles
    
    const minCoinZ = nextCoins.length > 0 
      ? Math.min(...nextCoins.map(c => c.z)) 
      : SPAWN_DISTANCE;
    
    // Spawn coins less frequently than obstacles
    // Obstacles spawn roughly every 25 units at positions: -100, -75, -50, -25, etc.
    // Coins spawn in the middle of these gaps: around -88, -63, -38, -13
    // We use a spawn interval that's offset from obstacle spawn points
    const obstacleSpawnInterval = 25; // Obstacles spawn every 25 units
    const coinSpawnOffset = 12; // Spawn coins 12 units after obstacle spawn point (middle of gap)
    
    // Calculate the next coin spawn position
    // Start from -100 + 12 = -88, then every 25 units: -88, -63, -38, -13
    const baseSpawnZ = SPAWN_DISTANCE + coinSpawnOffset; // -88
    
    // Find the next spawn position that's behind (more negative than) all existing coins
    // We want to spawn coins further away from the player
    let targetSpawnZ = baseSpawnZ;
    
    // If there are existing coins, find the next spawn point behind them
    if (nextCoins.length > 0 && minCoinZ > targetSpawnZ) {
      // Calculate how many intervals we need to go back
      const intervalsNeeded = Math.ceil((minCoinZ - targetSpawnZ) / obstacleSpawnInterval);
      targetSpawnZ = baseSpawnZ - (intervalsNeeded * obstacleSpawnInterval);
    }
    
    // Only spawn if there's enough gap (target spawn is far enough behind existing coins)
    if (minCoinZ > targetSpawnZ + 8 || nextCoins.length === 0) {
      // Random chance to spawn (less frequent than obstacles)
      if (Math.random() < COIN_SPAWN_CHANCE) {
        // Random X position between -3 and 3 (same range as ground obstacles)
        const randomX = (Math.random() * 6) - 3;
        
        // Random height: high (levitate ~1.5) or low (floor ~0.3)
        const isHigh = Math.random() < 0.5;
        const coinY = isHigh ? 1.5 : 0.3;
        
        const newCoin: CoinData = {
          id: Date.now() + Math.random(),
          x: randomX,
          z: targetSpawnZ,
          y: coinY,
          active: true,
          collected: false
        };
        
        nextCoins.push(newCoin);
        lastCoinSpawnZRef.current = targetSpawnZ;
      }
    }

    // 3. Collection Logic
    const playerRealX = playerX * 3;
    const playerY = isDucking ? 0.25 : 1.5; // Same as Player component logic
    
    for (const coin of nextCoins) {
      if (coin.collected || !coin.active) continue;

      // Check Z Overlap
      const zDist = Math.abs(coin.z);
      if (zDist < 0.8) {
        // Check X Overlap
        const xDist = Math.abs(playerRealX - coin.x);
        // Check Y Overlap (with some tolerance)
        const yDist = Math.abs(playerY - coin.y);
        
        // Coin collection radius
        const collectionRadius = 0.8;
        
        if (xDist < collectionRadius && yDist < collectionRadius) {
          // Collect coin!
          coin.collected = true;
          setScore(useGameStore.getState().score + 1000);
          // Trigger UI flash effect
          useGameStore.getState().triggerCoinCollection();
          // Create particle burst effect
          createParticleBurst(coin.x, coin.y, coin.z);
        }
      }
      
      // Deactivate if passed
      if (coin.z > 2) {
        coin.active = false;
      }
    }

    setCoins(nextCoins);

    // Update particles
    let nextParticles = particlesRef.current.map(particle => {
      const newLife = particle.life - (delta / particle.maxLife);
      return {
        ...particle,
        x: particle.x + particle.vx * delta,
        y: particle.y + particle.vy * delta,
        z: particle.z + particle.vz * delta,
        life: Math.max(0, newLife),
        // Apply gravity to Y velocity
        vy: particle.vy - 5 * delta // Gravity effect
      };
    }).filter(particle => particle.life > 0);

    setParticles(nextParticles);
  });

  return (
    <group>
      {/* Render particles */}
      {particles.map(particle => {
        const opacity = particle.life;
        const scale = 0.8 + (1 - particle.life) * 2.5; // Larger and grow more as they fade
        
        // Vary colors for more visual interest
        const colorVariation = Math.sin(particle.id * 0.1) * 0.3;
        const baseColor = new THREE.Color('#ffd700');
        baseColor.lerp(new THREE.Color('#ffaa00'), colorVariation);
        
        return (
          <mesh
            key={particle.id}
            position={[particle.x, particle.y, particle.z]}
            scale={scale}
            geometry={particleGeo}
          >
            <meshStandardMaterial
              color={baseColor}
              emissive='#ffd700'
              emissiveIntensity={8 * opacity} // Increased from 5 to 8
              metalness={1.0}
              roughness={0.1}
              transparent={true}
              opacity={opacity}
            />
            <pointLight
              distance={4} // Increased from 2 to 4
              intensity={5 * opacity} // Increased from 3 to 5
              color='#ffd700'
              decay={2}
            />
          </mesh>
        );
      })}
      
      {/* Render coins */}
      {coins.map(coin => {
        if (coin.collected) return null;
        
        // Calculate Opacity based on distance (same as obstacles)
        const fadeStart = -10;
        const fadeEnd = 2;
        let opacity = 1;
        
        if (coin.z > fadeStart) {
            opacity = 1 - ((coin.z - fadeStart) / (fadeEnd - fadeStart));
            opacity = Math.max(0, Math.min(1, opacity));
        }

        // Rotate coin for visual appeal - use time-based rotation for smooth spinning
        const rotation = timeRef.current * 2 + coin.z * 0.1; // Smooth time-based rotation

        return (
          <mesh 
            key={coin.id} 
            position={[coin.x, coin.y, coin.z]} 
            rotation={[Math.PI / 2, rotation, 0]}
            geometry={coinGeo}
          >
            <meshStandardMaterial 
              color='#ffd700' // Gold
              emissive='#ffaa00' 
              emissiveIntensity={3}
              metalness={1.0}
              roughness={0.1}
              transparent={true}
              opacity={opacity}
            />
            {/* Add a point light to make it glow */}
            <pointLight 
              distance={3} 
              intensity={2} 
              color='#ffd700'
              decay={2}
            />
          </mesh>
        );
      })}
    </group>
  );
};

