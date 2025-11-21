import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store';
import { GameStatus } from '../types';
import { Plane } from '@react-three/drei';
import * as THREE from 'three';

export const World: React.FC = () => {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const speed = useGameStore(state => state.speed);
  const status = useGameStore(state => state.status);

  useFrame((state, delta) => {
    if (status === GameStatus.PLAYING && materialRef.current && materialRef.current.map) {
      // Move texture offset to simulate infinite ground
      // Positive offset.y moves the texture "down" visually in this UV mapping,
      // which corresponds to moving TOWARDS the camera (World +Z)
      materialRef.current.map.offset.y += delta * speed * 0.2;
    }
  });

  // Create a grid texture programmatically
  const texture = React.useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#000000';
      context.fillRect(0, 0, 64, 64);
      context.strokeStyle = '#ff00ff'; // Magenta grid
      context.lineWidth = 2;
      context.strokeRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(40, 40);
    return tex;
  }, []);

  return (
    <group position={[0, 0, -20]}>
      {/* Floor */}
      <Plane args={[100, 100]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial 
          ref={materialRef}
          map={texture}
          roughness={0.1}
          metalness={0.5}
          emissive="#220022"
        />
      </Plane>
      
      {/* Side Walls for visual tunnel effect */}
      <Plane args={[100, 10]} rotation={[0, Math.PI / 2, 0]} position={[-15, 5, 0]}>
         <meshStandardMaterial color="#050510" emissive="#110033" roughness={0} metalness={1} />
      </Plane>
       <Plane args={[100, 10]} rotation={[0, -Math.PI / 2, 0]} position={[15, 5, 0]}>
         <meshStandardMaterial color="#050510" emissive="#110033" roughness={0} metalness={1} />
      </Plane>
    </group>
  );
};