import { Component, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ShieldCheck } from 'lucide-react';

function createDocumentTexture(variant: 'primary' | 'secondary' | 'tertiary'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Card base gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 680);
  if (variant === 'primary') {
    grad.addColorStop(0, '#182136');
    grad.addColorStop(1, '#0E1424');
  } else {
    grad.addColorStop(0, '#141B2E');
    grad.addColorStop(1, '#0B101D');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  // Subtle inner border
  ctx.strokeStyle = variant === 'primary' ? 'rgba(120, 103, 255, 0.45)' : 'rgba(245, 247, 255, 0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 644);

  // Header band
  ctx.fillStyle = variant === 'primary' ? 'rgba(120, 103, 255, 0.24)' : 'rgba(39, 215, 197, 0.14)';
  ctx.fillRect(42, 46, 428, 72);

  // Crest circle
  ctx.beginPath();
  ctx.arc(82, 82, 20, 0, Math.PI * 2);
  ctx.fillStyle = variant === 'primary' ? '#7867FF' : '#27D7C5';
  ctx.fill();

  ctx.fillStyle = '#F5F7FF';
  ctx.fillRect(118, 66, 210, 12);
  ctx.fillStyle = 'rgba(146, 156, 178, 0.65)';
  ctx.fillRect(118, 88, 145, 8);

  // Document text lines + bounding box accents
  const rows = variant === 'primary' ? [168, 222, 276, 344, 398, 452, 506] : [168, 218, 268, 330, 380, 440];
  rows.forEach((y, i) => {
    ctx.fillStyle = 'rgba(245, 247, 255, 0.18)';
    ctx.fillRect(48, y, i % 2 === 0 ? 130 : 105, 8);
    ctx.fillStyle = 'rgba(245, 247, 255, 0.42)';
    ctx.fillRect(48, y + 18, i % 3 === 0 ? 310 : 250, 10);

    // Highlighted OCR extraction box on primary card
    if (variant === 'primary' && (i === 1 || i === 4)) {
      ctx.strokeStyle = 'rgba(39, 215, 197, 0.85)';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(39, 215, 197, 0.08)';
      ctx.fillRect(40, y - 8, 348, 44);
      ctx.strokeRect(40, y - 8, 348, 44);
    }
  });

  // Mini QR matrix bottom-right
  const qrX = 382;
  const qrY = 548;
  ctx.fillStyle = 'rgba(245, 247, 255, 0.08)';
  ctx.fillRect(qrX - 10, qrY - 10, 96, 96);
  ctx.fillStyle = variant === 'primary' ? '#27D7C5' : 'rgba(146, 156, 178, 0.7)';
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if ((r * 7 + c * 3 + (variant === 'primary' ? 1 : 2)) % 3 === 0 || (r < 2 && c < 2)) {
        ctx.fillRect(qrX + c * 13, qrY + r * 13, 9, 9);
      }
    }
  }

  // Verified badge bottom-left
  ctx.fillStyle = 'rgba(39, 215, 197, 0.16)';
  ctx.fillRect(48, 566, 176, 40);
  ctx.strokeStyle = 'rgba(39, 215, 197, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 566, 176, 40);
  ctx.fillStyle = '#27D7C5';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.fillText(variant === 'primary' ? 'VERIFIED · 99%' : 'INDEXED · OCR', 66, 592);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function VerificationShield() {
  const shieldRef = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.85);
    shape.quadraticCurveTo(0.45, 0.72, 0.72, 0.52);
    shape.lineTo(0.68, -0.05);
    shape.quadraticCurveTo(0.55, -0.62, 0, -0.92);
    shape.quadraticCurveTo(-0.55, -0.62, -0.68, -0.05);
    shape.lineTo(-0.72, 0.52);
    shape.quadraticCurveTo(-0.45, 0.72, 0, 0.85);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (!shieldRef.current) return;
    shieldRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.28 - 0.25;
  });

  return (
    <Float speed={2.1} rotationIntensity={0.22} floatIntensity={0.45}>
      <group ref={shieldRef} position={[1.38, 0.78, 0.82]} scale={0.7}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            color="#27D7C5"
            metalness={0.78}
            roughness={0.2}
            emissive="#149A8E"
            emissiveIntensity={0.45}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh geometry={geometry} scale={[1.08, 1.08, 0.6]} position={[0, 0, 0.02]}>
          <meshBasicMaterial color="#7867FF" wireframe transparent opacity={0.25} />
        </mesh>
      </group>
    </Float>
  );
}

function ParticleField({ count = 160 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3.2 + Math.random() * 4.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi) * 0.68;
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 0.5;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.03;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.036}
        color="#9B90FF"
        transparent
        opacity={0.58}
        sizeAttenuation
      />
    </points>
  );
}

function SceneRig() {
  const rigRef = useRef<THREE.Group>(null);
  const scanBeamRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);

  const primaryTex = useMemo(() => createDocumentTexture('primary'), []);
  const secondaryTex = useMemo(() => createDocumentTexture('secondary'), []);
  const tertiaryTex = useMemo(() => createDocumentTexture('tertiary'), []);

  useEffect(() => {
    return () => {
      primaryTex.dispose();
      secondaryTex.dispose();
      tertiaryTex.dispose();
    };
  }, [primaryTex, secondaryTex, tertiaryTex]);

  useFrame((state, delta) => {
    // Smooth camera intro transition
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, 0, delta * 2.2);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, 0.1, delta * 2.2);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, 7.2, delta * 2.2);
    state.camera.lookAt(0, 0, 0);

    const t = state.clock.elapsedTime;
    if (rigRef.current) {
      const targetX = state.pointer.x * 0.34;
      const targetY = state.pointer.y * 0.2;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetX, delta * 3.2);
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, -targetY, delta * 3.2);
    }
    if (scanBeamRef.current) {
      scanBeamRef.current.position.y = Math.sin(t * 1.35) * 1.28;
    }
    if (ringARef.current) {
      ringARef.current.rotation.z += delta * 0.14;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z -= delta * 0.1;
    }
  });

  return (
    <>
      <ambientLight intensity={0.62} />
      <directionalLight position={[5, 6, 5]} intensity={1.3} color="#F5F7FF" />
      <pointLight position={[-3.5, 2.5, 3]} intensity={18} color="#7867FF" distance={12} />
      <pointLight position={[3.5, -1.8, 3]} intensity={14} color="#27D7C5" distance={11} />

      <group ref={rigRef} position={[0, -0.05, 0]}>
        {/* Orbital rings */}
        <mesh ref={ringARef} rotation={[Math.PI / 2.35, 0.2, 0]}>
          <torusGeometry args={[2.55, 0.012, 16, 120]} />
          <meshBasicMaterial color="#7867FF" transparent opacity={0.35} />
        </mesh>
        <mesh ref={ringBRef} rotation={[Math.PI / 2.0, -0.35, 0.2]}>
          <torusGeometry args={[3.05, 0.008, 12, 120]} />
          <meshBasicMaterial color="#27D7C5" transparent opacity={0.25} />
        </mesh>

        {/* Central primary document being scanned */}
        <Float speed={1.6} rotationIntensity={0.08} floatIntensity={0.28}>
          <group rotation={[0.04, -0.16, 0]}>
            <RoundedBox args={[2.08, 2.78, 0.07]} radius={0.05} smoothness={4}>
              <meshStandardMaterial color="#1A243C" metalness={0.45} roughness={0.28} />
            </RoundedBox>
            <mesh position={[0, 0, 0.039]}>
              <planeGeometry args={[1.98, 2.66]} />
              <meshStandardMaterial map={primaryTex} roughness={0.35} metalness={0.12} />
            </mesh>
            {/* Active laser scan bar */}
            <mesh ref={scanBeamRef} position={[0, 0, 0.095]}>
              <boxGeometry args={[2.22, 0.032, 0.025]} />
              <meshStandardMaterial
                color="#27D7C5"
                emissive="#27D7C5"
                emissiveIntensity={2.2}
                transparent
                opacity={0.95}
              />
            </mesh>
          </group>
        </Float>

        {/* Left floating supporting document */}
        <Float speed={1.35} rotationIntensity={0.12} floatIntensity={0.36}>
          <group position={[-1.85, 0.35, -0.82]} rotation={[0.08, 0.42, 0.1]} scale={0.72}>
            <RoundedBox args={[1.96, 2.6, 0.06]} radius={0.04} smoothness={3}>
              <meshStandardMaterial
                color="#141C30"
                metalness={0.4}
                roughness={0.38}
                transparent
                opacity={0.92}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.033]}>
              <planeGeometry args={[1.86, 2.48]} />
              <meshStandardMaterial map={secondaryTex} roughness={0.45} transparent opacity={0.92} />
            </mesh>
          </group>
        </Float>

        {/* Right back supporting document */}
        <Float speed={1.25} rotationIntensity={0.14} floatIntensity={0.42}>
          <group position={[1.55, -0.78, -1.15]} rotation={[-0.1, -0.45, -0.08]} scale={0.68}>
            <RoundedBox args={[1.96, 2.6, 0.06]} radius={0.04} smoothness={3}>
              <meshStandardMaterial
                color="#141C30"
                metalness={0.38}
                roughness={0.4}
                transparent
                opacity={0.86}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.033]}>
              <planeGeometry args={[1.86, 2.48]} />
              <meshStandardMaterial map={tertiaryTex} roughness={0.5} transparent opacity={0.86} />
            </mesh>
          </group>
        </Float>

        {/* Floating verification shield */}
        <VerificationShield />
      </group>

      <ParticleField />
    </>
  );
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="surface-card flex flex-col items-center gap-3 p-8 text-center">
            <ShieldCheck className="h-12 w-12 text-accent-secondary" />
            <p className="text-sm font-medium text-ink-primary">Interactive verification visualizer</p>
            <p className="max-w-xs text-xs text-ink-muted">
              Hardware-accelerated 3D rendering is unavailable in this browser context.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function DocVerifyScene() {
  return (
    <SceneErrorBoundary>
      <div className="relative h-full w-full select-none">
        <Canvas
          camera={{ position: [0, 0.45, 9.2], fov: 39 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <SceneRig />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
