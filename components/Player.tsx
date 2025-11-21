import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store';
import { Mesh } from 'three';
import * as THREE from 'three';

export const Player: React.FC = () => {
  const meshRef = useRef<Mesh>(null);
  const playerX = useGameStore((state) => state.playerX);
  const isDucking = useGameStore((state) => state.isDucking);
  
  // Convert normalized playerX (-1.6 to 1.6) to World X
  const targetX = playerX * 3;

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Smooth lateral movement
    meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, targetX, 15 * delta);
    
    // --- Ducking & Height Logic ---
    const targetScaleY = isDucking ? 0.5 : 1.0;
    const currentScaleY = meshRef.current.scale.y;
    meshRef.current.scale.y = THREE.MathUtils.lerp(currentScaleY, targetScaleY, 20 * delta);
    
    // Height Calculation:
    // If Ducking: We want to be low on the floor.
    //   ScaleY is 0.5. Center of box is at y = 0.25 to touch floor (0).
    // If Standing: We want to "levitate".
    //   ScaleY is 1.0. Let's hover at y = 1.5.
    
    const floorY = 0.25; // Center Y when dropped to floor (scale 0.5)
    const levitateY = 1.5; // Center Y when flying high (scale 1.0)
    
    const targetY = isDucking ? floorY : levitateY;
    
    // Add floating bob effect only when standing
    const bob = isDucking ? 0 : Math.sin(state.clock.elapsedTime * 8) * 0.2;
    
    meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY + bob, 10 * delta);

    // --- Rotation Logic ---
    const xDiff = meshRef.current.position.x - targetX;
    
    // Bank (Left/Right tilt based on movement)
    const targetBank = xDiff * 0.8;
    meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, targetBank, 10 * delta);
    
    // Pitch (Forward/Back tilt)
    // When ducking, dive forward (negative X rotation)
    const targetPitch = isDucking ? -0.5 : 0;
    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetPitch, 10 * delta);
  });

  return (
    <mesh ref={meshRef} position={[0, 1.5, 0]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial 
        color={isDucking ? "#ffcc00" : "#00ffcc"} // Yellow when ducking, Cyan when standing
        emissive={isDucking ? "#ffcc00" : "#00ffcc"}
        emissiveIntensity={isDucking ? 1 : 0.8}
        roughness={0.2}
        metalness={0.9}
      />
      <pointLight distance={5} intensity={2} color={isDucking ? "#ffcc00" : "#00ffcc"} />
    </mesh>
  );
};