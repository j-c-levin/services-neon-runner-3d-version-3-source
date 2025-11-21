import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store';
import { Camera, Video, ArrowDown } from 'lucide-react';

export const WebcamController: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { setPlayerX, setIsDucking, isDucking } = useGameStore();
  const [cameraReady, setCameraReady] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  
  // Smoothing ref to prevent jitter
  const smoothedX = useRef(0.5);
  // Ducking threshold (normalized 0-1, where 1 is bottom of screen)
  const DUCK_THRESHOLD = 0.6; 

  useEffect(() => {
    let pose: any;
    let camera: any;

    const onResults = (results: any) => {
      if (!canvasRef.current || !videoRef.current) return;
      
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        // Draw mirrored video
        ctx.scale(-1, 1);
        ctx.translate(-canvasRef.current.width, 0);
        ctx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

        if (results.poseLandmarks) {
          const nose = results.poseLandmarks[0];
          
          // --- FLUID CONTROL LOGIC ---
          
          // 1. X-Axis (Left/Right)
          const rawMirroredX = 1 - nose.x; 
          const alpha = 0.15;
          smoothedX.current = smoothedX.current * (1 - alpha) + rawMirroredX * alpha;
          
          const center = 0.5;
          const range = 0.3; 
          let normalizedPos = (smoothedX.current - center) / range;
          normalizedPos = Math.max(-1.6, Math.min(1.6, normalizedPos));
          
          setPlayerX(normalizedPos);

          // 2. Y-Axis (Ducking)
          // If nose drops below threshold (closer to 1.0), trigger duck
          const isNowDucking = nose.y > DUCK_THRESHOLD;
          setIsDucking(isNowDucking);

          // --- VISUAL DEBUGGING ---

          // Draw Threshold Line
          ctx.beginPath();
          ctx.moveTo(0, DUCK_THRESHOLD * canvasRef.current.height);
          ctx.lineTo(canvasRef.current.width, DUCK_THRESHOLD * canvasRef.current.height);
          ctx.strokeStyle = isNowDucking ? '#00ff00' : 'rgba(6,182,212, 0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Draw Nose Dot
          ctx.beginPath();
          ctx.arc(nose.x * canvasRef.current.width, nose.y * canvasRef.current.height, 15, 0, 2 * Math.PI);
          ctx.fillStyle = isNowDucking ? '#00ff00' : '#00ffcc';
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const init = async () => {
      if (!window.Pose || !window.Camera) {
        console.warn("MediaPipe not loaded yet");
        setTimeout(init, 500);
        return;
      }

      try {
        pose = new window.Pose({
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
          },
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults(onResults);

        if (videoRef.current) {
          camera = new window.Camera(videoRef.current, {
            onFrame: async () => {
              if (videoRef.current) {
                await pose.send({ image: videoRef.current });
              }
            },
            width: 640,
            height: 480,
          });
          
          await camera.start();
          setCameraReady(true);
        }
      } catch (e) {
        console.error("Camera init error", e);
        setPermissionDenied(true);
      }
    };

    init();

    return () => {
      if (camera) camera.stop();
      if (pose) pose.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard handler to toggle webcam visibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setIsVisible(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      <div className="relative rounded-lg overflow-hidden border-2 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)] bg-black/80 w-48 h-36 transition-all duration-300">
        {!cameraReady && !permissionDenied && (
          <div className="absolute inset-0 flex items-center justify-center flex-col gap-2 text-cyan-500 animate-pulse">
            <Camera size={24} />
            <span className="text-xs uppercase font-bold tracking-wider">Calibrating...</span>
          </div>
        )}
        
        {permissionDenied && (
          <div className="absolute inset-0 flex items-center justify-center flex-col gap-2 text-red-500 bg-black">
            <Video size={24} />
            <span className="text-xs text-center p-2 font-bold">Camera Denied. <br/>Please Allow.</span>
          </div>
        )}

        <video ref={videoRef} className="hidden" playsInline muted />
        <canvas ref={canvasRef} width={640} height={480} className="w-full h-full object-cover opacity-90" />
        
        {/* Ducking Indicator Overlay */}
        <div className={`absolute bottom-0 left-0 right-0 p-1 text-center text-xs font-bold transition-colors duration-200 ${isDucking ? 'bg-green-500/80 text-black' : 'bg-black/60 text-cyan-300'}`}>
           {isDucking ? 'DUCKING!' : 'STAND UP'}
        </div>
      </div>
      
      <div className="bg-black/50 backdrop-blur-md p-2 rounded text-[10px] text-cyan-200/70 max-w-[200px] text-right flex flex-col gap-1">
        <span>Move Left/Right to Dodge.</span>
        <div className="flex items-center justify-end gap-1 text-yellow-300">
          <ArrowDown size={12} />
          <span>Squat down to Duck.</span>
        </div>
        <span className="text-gray-400 mt-1">Press 'H' to hide/show</span>
      </div>
    </div>
  );
};