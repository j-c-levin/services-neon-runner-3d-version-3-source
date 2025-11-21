
import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store';
import { GameStatus } from '../types';
import * as THREE from 'three';

interface ObstacleData {
  id: number;
  x: number; // World X Position
  z: number;
  type: 'ground' | 'overhead' | 'floor';
  width: number;
  active: boolean;
}

const SPAWN_DISTANCE = -100;
const DESPAWN_DISTANCE = 10;
const SPAWN_GAP = 25;

export const ObstacleManager: React.FC = () => {
  const { speed, status, playerX, isDucking, setStatus, updateGame, gameId } = useGameStore();
  const [obstacles, setObstacles] = useState<ObstacleData[]>([]);
  
  // Refs for logic to avoid dependency loops
  const obstaclesRef = useRef<ObstacleData[]>([]);
  
  // Reset obstacles when gameId changes (restart)
  useEffect(() => {
    setObstacles([]);
    obstaclesRef.current = [];
  }, [gameId]);

  // Sync ref
  useEffect(() => {
    obstaclesRef.current = obstacles;
  }, [obstacles]);

  // Pre-create geometries for performance
  const groundGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const overheadGeo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 8), []); // Cylindrical beam

  useFrame((state, delta) => {
    if (status !== GameStatus.PLAYING) return;

    // Update Score and Speed based on time
    updateGame(delta);

    const moveDistance = speed * delta;
    
    // 1. Move Obstacles
    // Note: World moves towards camera, so obstacles increase Z (from -100 to +10)
    let nextObstacles = obstaclesRef.current.map(obs => ({
      ...obs,
      z: obs.z + moveDistance
    })).filter(obs => obs.z < DESPAWN_DISTANCE);

    // 2. Spawn Logic
    // Find the obstacle with the lowest Z (furthest away)
    // If no obstacles, treat furthest as 0 (so we spawn immediately at -100)
    const minZ = nextObstacles.length > 0 
        ? Math.min(...nextObstacles.map(o => o.z)) 
        : 0;

    // If the gap between spawn point (-100) and the last obstacle (minZ) is large enough
    if (minZ > SPAWN_DISTANCE + SPAWN_GAP) {
        const rand = Math.random();
        
        let newObs: ObstacleData;

        if (rand < 0.30) {
             // Overhead: Wide beam, spans most of the track, requires ducking
             newObs = {
                id: Date.now(),
                x: 0, // Center
                z: SPAWN_DISTANCE,
                type: 'overhead',
                width: 10, // Wide
                active: true
             };
        } else if (rand < 0.60) {
            // Floor: Wide low barrier, requires standing (levitating)
            newObs = {
               id: Date.now(),
               x: 0, // Center
               z: SPAWN_DISTANCE,
               type: 'floor',
               width: 10, // Wide
               active: true
            };
       } else {
             // Ground: Tall Pillar, requires dodging Left/Right
             // Random X between -3 and 3
             const randomX = (Math.random() * 6) - 3;
             newObs = {
                id: Date.now(),
                x: randomX,
                z: SPAWN_DISTANCE,
                type: 'ground',
                width: 2,
                active: true
             };
        }
        nextObstacles.push(newObs);
    }

    // 3. Collision Logic
    const playerRealX = playerX * 3; 
    let collision = false;

    for (const obs of nextObstacles) {
        if (!obs.active) continue;

        // Check Z Overlap
        // Player Radius ~0.5. Obstacle Depth ~1-2.
        // Overlap roughly when distance < 1.0
        const zDist = Math.abs(obs.z); // Player is at 0
        if (zDist < 0.8) {
            
            if (obs.type === 'ground') {
                // Ground: Check X Overlap
                // Box width varies.
                const xDist = Math.abs(playerRealX - obs.x);
                const combinedHalfWidths = 0.5 + (obs.width / 2); // Player 0.5 + Obs half
                // Add slight leniency (0.8 factor)
                if (xDist < combinedHalfWidths * 0.8) {
                    collision = true;
                }
            } else if (obs.type === 'overhead') {
                // Overhead: Check Height (Ducking)
                // If not ducking, you hit it.
                if (!isDucking) {
                    collision = true;
                }
            } else if (obs.type === 'floor') {
                // Floor: Check Height (Levitating)
                // If ducking, you drop to floor and hit it.
                if (isDucking) {
                    collision = true;
                }
            }
        }
        
        // Deactivate if passed (purely for visual cleanup logic, score is now time based)
        if (obs.z > 2) {
            obs.active = false;
        }
    }

    if (collision) {
        setStatus(GameStatus.GAME_OVER);
    } else {
        setObstacles(nextObstacles);
    }
  });

  return (
    <group>
      {obstacles.map(obs => {
        // Calculate Opacity based on distance
        // Start fading at -10, fully transparent by +2
        const fadeStart = -10;
        const fadeEnd = 2;
        let opacity = 1;
        
        if (obs.z > fadeStart) {
            opacity = 1 - ((obs.z - fadeStart) / (fadeEnd - fadeStart));
            opacity = Math.max(0, Math.min(1, opacity));
        }

        if (obs.type === 'ground') {
            // Tall Pillar: Visual cue that you must go AROUND, not over.
            // Height 5, Y Position 2.5 (Sitting on floor 0-5 range)
            return (
                <mesh 
                    key={obs.id} 
                    position={[obs.x, 2.5, obs.z]} 
                    geometry={groundGeo} 
                    scale={[obs.width, 5, 2]}
                >
                    <meshStandardMaterial 
                        color='#ff0055' 
                        emissive='#ff0055' 
                        emissiveIntensity={2}
                        transparent={true}
                        opacity={opacity}
                    />
                </mesh>
            );
        } else if (obs.type === 'floor') {
            // Floor Obstacle: Low and wide
            return (
                <mesh 
                    key={obs.id} 
                    position={[obs.x, 0.3, obs.z]} // Low center (height 0.6 / 2 = 0.3)
                    geometry={groundGeo} // Reuse box
                    scale={[obs.width, 0.6, 1]} // Wide X, Low Y, Depth Z
                >
                    <meshStandardMaterial 
                        color='#a855f7' // Purple
                        emissive='#a855f7' 
                        emissiveIntensity={2}
                        transparent={true}
                        opacity={opacity}
                    />
                </mesh>
            );
        } else {
            // Overhead Obstacle
            return (
                <mesh 
                    key={obs.id} 
                    position={[obs.x, 2.5, obs.z]} 
                    geometry={overheadGeo} 
                    rotation={[0, 0, Math.PI / 2]} // Horizontal cylinder
                    scale={[0.5, obs.width, 0.5]} // Reduced radius (thickness) to 0.5, width is length
                >
                    <meshStandardMaterial 
                        color='#ffaa00' 
                        emissive='#ffaa00' 
                        emissiveIntensity={2}
                        transparent={true}
                        opacity={opacity}
                    />
                </mesh>
            );
        }
      })}
    </group>
  );
};
