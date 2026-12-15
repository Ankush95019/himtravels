'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function Cab() {
  const group = useRef<any>(null);
  const wheels = [useRef<any>(null), useRef<any>(null), useRef<any>(null), useRef<any>(null)];

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.position.y = 0.35 + Math.sin(t * 2.2) * 0.015;
      group.current.rotation.z = Math.sin(t * 1.6) * 0.008;
      group.current.rotation.x = Math.sin(t * 1.1) * 0.006;
    }
    const spin = t * 2.4;
    wheels.forEach((w) => { if (w.current) w.current.rotation.x = spin; });
  });

  const wheelGeo = useMemo(() => new THREE.CylinderGeometry(0.34, 0.34, 0.22, 20), []);
  const wheelMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2C3F3A', roughness: 0.8, metalness: 0.2 }), []);
  const rimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#A0ACA8', roughness: 0.4, metalness: 0.6 }), []);

  const Wheel = ({ position, fRef }: { position: [number, number, number]; fRef: React.RefObject<any> }) => (
    <group position={position}>
      <mesh ref={fRef} rotation={[0, 0, Math.PI / 2]} geometry={wheelGeo} material={wheelMat} castShadow />
      <mesh rotation={[0, 0, Math.PI / 2]} position={[position[0] > 0 ? 0.02 : -0.02, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.24, 16]} />
        <primitive object={rimMat} attach="material" />
      </mesh>
    </group>
  );

  return (
    <group ref={group} position={[0.2, 0.35, 0]} rotation={[0, -0.32, 0]}>
      <RoundedBox args={[2.6, 0.55, 1.15]} radius={0.12} smoothness={4} position={[0, 0.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#F4F6F5" roughness={0.35} metalness={0.15} />
      </RoundedBox>
      <RoundedBox args={[1.25, 0.62, 1.05]} radius={0.14} smoothness={4} position={[-0.15, 0.72, 0]} castShadow>
        <meshStandardMaterial color="#F4F6F5" roughness={0.35} metalness={0.15} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.42, 1.08]} radius={0.08} smoothness={4} position={[0.12, 0.73, 0]}>
        <meshStandardMaterial color="#B9D7EA" roughness={0.1} metalness={0.3} transparent opacity={0.85} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.42, 1.08]} radius={0.08} smoothness={4} position={[-0.46, 0.73, 0]}>
        <meshStandardMaterial color="#B9D7EA" roughness={0.1} metalness={0.3} transparent opacity={0.85} />
      </RoundedBox>
      <mesh position={[-0.18, 0.73, 0]} castShadow>
        <boxGeometry args={[0.08, 0.46, 1.1]} />
        <meshStandardMaterial color="#EAEDEC" roughness={0.4} metalness={0.2} />
      </mesh>
      <RoundedBox args={[0.7, 0.06, 0.5]} radius={0.02} smoothness={2} position={[-0.15, 1.06, 0]}>
        <meshStandardMaterial color="#1F5C45" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.36, 0.14, 0.18]} radius={0.03} smoothness={2} position={[-0.15, 1.16, 0]}>
        <meshStandardMaterial color="#F2B85E" roughness={0.4} metalness={0.1} emissive="#E8A44A" emissiveIntensity={0.35} />
      </RoundedBox>
      <mesh position={[1.28, 0.2, 0.38]}>
        <boxGeometry args={[0.06, 0.16, 0.22]} />
        <meshStandardMaterial color="#FFF6D6" emissive="#FFE9A8" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[1.28, 0.2, -0.38]}>
        <boxGeometry args={[0.06, 0.16, 0.22]} />
        <meshStandardMaterial color="#FFF6D6" emissive="#FFE9A8" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[-1.28, 0.24, 0.4]}>
        <boxGeometry args={[0.05, 0.12, 0.2]} />
        <meshStandardMaterial color="#E86A5A" emissive="#D9534F" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[-1.28, 0.24, -0.4]}>
        <boxGeometry args={[0.05, 0.12, 0.2]} />
        <meshStandardMaterial color="#E86A5A" emissive="#D9534F" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[1.3, 0.18, 0]}>
        <boxGeometry args={[0.04, 0.22, 0.5]} />
        <meshStandardMaterial color="#8A9692" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0.58]}>
        <boxGeometry args={[2.2, 0.06, 0.01]} />
        <meshStandardMaterial color="#1F5C45" />
      </mesh>
      <mesh position={[0, 0.08, -0.58]}>
        <boxGeometry args={[2.2, 0.06, 0.01]} />
        <meshStandardMaterial color="#1F5C45" />
      </mesh>
      <RoundedBox args={[0.12, 0.18, 1.0]} radius={0.04} smoothness={2} position={[1.3, 0.0, 0]}>
        <meshStandardMaterial color="#D8DDD9" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.12, 0.18, 1.0]} radius={0.04} smoothness={2} position={[-1.3, 0.02, 0]}>
        <meshStandardMaterial color="#D8DDD9" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <Wheel position={[0.78, -0.12, 0.62]} fRef={wheels[0]} />
      <Wheel position={[0.78, -0.12, -0.62]} fRef={wheels[1]} />
      <Wheel position={[-0.82, -0.12, 0.62]} fRef={wheels[2]} />
      <Wheel position={[-0.82, -0.12, -0.62]} fRef={wheels[3]} />
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 1.6]} />
        <meshBasicMaterial color="#1A2B27" transparent opacity={0.14} />
      </mesh>
    </group>
  );
}

function Road() {
  const dashRef = useRef<any>(null);
  useFrame((state) => {
    if (dashRef.current) {
      dashRef.current.position.x = -((state.clock.elapsedTime * 0.9) % 1.6);
    }
  });
  return (
    <group position={[0, -0.12, 0]}>
      {/* Road surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 4.2]} />
        <meshStandardMaterial color="#C9D2CC" roughness={0.95} metalness={0.02} />
      </mesh>
      {/* Road edge grass strips */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 2.8]}>
        <planeGeometry args={[18, 1.8]} />
        <meshStandardMaterial color="#B7CDB8" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -2.8]}>
        <planeGeometry args={[18, 1.8]} />
        <meshStandardMaterial color="#B7CDB8" roughness={1} />
      </mesh>
      {/* Shoulders */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 1.95]}>
        <planeGeometry args={[18, 0.16]} />
        <meshStandardMaterial color="#EDF1EE" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.95]}>
        <planeGeometry args={[18, 0.16]} />
        <meshStandardMaterial color="#EDF1EE" />
      </mesh>
      {/* Dashes */}
      <group ref={dashRef} position={[0, 0.01, 0]}>
        {Array.from({ length: 16 }).map((_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-9 + i * 1.6, 0, 0]}>
            <planeGeometry args={[0.7, 0.1]} />
            <meshStandardMaterial color="#F6F4EE" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Pine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <coneGeometry args={[0.55, 1.1, 7]} />
        <meshStandardMaterial color="#2F6A52" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <coneGeometry args={[0.42, 0.9, 7]} />
        <meshStandardMaterial color="#34785C" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <coneGeometry args={[0.28, 0.7, 7]} />
        <meshStandardMaterial color="#3E8A6A" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.35, 6]} />
        <meshStandardMaterial color="#7A5A42" roughness={1} />
      </mesh>
    </group>
  );
}

function Mountain({ position, scale = 1, color = '#8FA89A' }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow>
        <coneGeometry args={[2.2, 3.2, 5]} />
        <meshStandardMaterial color={color} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <coneGeometry args={[0.72, 1.0, 5]} />
        <meshStandardMaterial color="#EEF3F1" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

function Cloud({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <Float speed={0.6} rotationIntensity={0} floatIntensity={0.3}>
      <group position={position} scale={scale}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.45, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.45, -0.05, 0]}>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} transparent opacity={0.9} />
        </mesh>
        <mesh position={[-0.42, -0.06, 0]}>
          <sphereGeometry args={[0.32, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.18, 0.18, 0]}>
          <sphereGeometry args={[0.28, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} transparent opacity={0.9} />
        </mesh>
      </group>
    </Float>
  );
}

function Birds() {
  const ref = useRef<any>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.x = Math.sin(state.clock.elapsedTime * 0.18) * 0.6;
      ref.current.position.y = 3.6 + Math.sin(state.clock.elapsedTime * 0.35) * 0.08;
    }
  });
  const Bird = ({ x, y, z, s }: { x: number; y: number; z: number; s: number }) => (
    <mesh position={[x, y, z]} scale={s} rotation={[0.2, 0, 0]}>
      <torusGeometry args={[0.12, 0.012, 6, 12, Math.PI]} />
      <meshBasicMaterial color="#5F716B" />
    </mesh>
  );
  return (
    <group ref={ref}>
      <Bird x={0} y={0} z={0} s={1} />
      <Bird x={0.35} y={-0.1} z={-0.1} s={0.7} />
      <Bird x={-0.32} y={-0.06} z={0.05} s={0.8} />
    </group>
  );
}

function RouteCurve() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.7, 0.35, 2.0),
        new THREE.Vector3(-1.3, 1.35, 1.0),
        new THREE.Vector3(0.3, 1.8, -0.1),
        new THREE.Vector3(1.8, 1.25, -0.9),
        new THREE.Vector3(2.9, 0.45, -1.4),
      ]),
    [],
  );
  const pulses = [useRef<any>(null), useRef<any>(null)];
  useFrame((state) => {
    const t = state.clock.elapsedTime * 0.07;
    pulses.forEach((ref, i) => {
      if (ref.current) {
        const p = curve.getPointAt((t + i * 0.5) % 1);
        ref.current.position.copy(p);
      }
    });
  });
  const Pin = ({ at, color }: { at: [number, number, number]; color: string }) => (
    <Float speed={1.6} rotationIntensity={0.15} floatIntensity={0.5}>
      <group position={at}>
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color={color} roughness={0.35} emissive={color} emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, -0.03, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.07, 0.18, 16]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      </group>
    </Float>
  );
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 72, 0.032, 8, false]} />
        <meshStandardMaterial color="#F2A93B" emissive="#E8912A" emissiveIntensity={0.55} roughness={0.4} transparent opacity={0.92} />
      </mesh>
      {pulses.map((ref, i) => (
        <mesh key={i} ref={ref}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshBasicMaterial color="#FFE3AE" />
        </mesh>
      ))}
      <Pin at={[-2.7, 0.42, 2.0]} color="#1E6A50" />
      <Pin at={[2.9, 0.52, -1.4]} color="#F2A93B" />
    </group>
  );
}

function SceneContents() {
  const group = useRef<any>(null);
  const pointer = useRef({ x: 0, y: 0 });
  useFrame((state) => {
    if (group.current) {
      const t = state.clock.elapsedTime;
      // Pointer parallax, smoothed so the scene leans gently toward the cursor
      pointer.current.x += (state.pointer.x - pointer.current.x) * 0.045;
      pointer.current.y += (state.pointer.y - pointer.current.y) * 0.045;
      group.current.rotation.y = -0.32 + Math.sin(t * 0.12) * 0.015 + pointer.current.x * 0.07;
      group.current.rotation.x = pointer.current.y * 0.03;
      group.current.position.y = -1.1 + Math.sin(t * 0.25) * 0.015 + pointer.current.y * 0.05;
      group.current.position.x = 0.8 + pointer.current.x * 0.18;
    }
  });

  return (
    <group ref={group} position={[0.8, -1.1, 0]} rotation={[0, -0.32, 0]}>
      {/* Ground base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial color="#C9DACA" roughness={1} />
      </mesh>

      <Road />
      <Cab />
      <RouteCurve />

      {/* Mountains back layer */}
      <Mountain position={[-5.5, 1.2, -5.5]} scale={1.8} color="#8FA89A" />
      <Mountain position={[-1.5, 1.0, -6.2]} scale={2.2} color="#7E9A8C" />
      <Mountain position={[3.2, 1.1, -5.8]} scale={1.9} color="#8AA59A" />
      <Mountain position={[7.5, 0.8, -5.2]} scale={1.5} color="#9AB0A3" />
      <Mountain position={[-8.5, 0.7, -4.5]} scale={1.2} color="#A2B5A9" />

      {/* Trees */}
      <Pine position={[-4.2, -0.1, -1.6]} scale={1.1} />
      <Pine position={[-3.4, -0.1, -2.2]} scale={0.85} />
      <Pine position={[-5.1, -0.1, -2.6]} scale={0.95} />
      <Pine position={[4.2, -0.1, -1.8]} scale={1.0} />
      <Pine position={[5.0, -0.1, -2.4]} scale={0.8} />
      <Pine position={[3.4, -0.1, -2.8]} scale={0.7} />
      <Pine position={[-6.2, -0.1, -1.2]} scale={0.75} />
      <Pine position={[6.4, -0.1, -1.1]} scale={0.9} />
      {/* Near trees */}
      <Pine position={[-3.2, -0.1, 2.8]} scale={0.9} />
      <Pine position={[-4.0, -0.1, 3.3]} scale={0.7} />
      <Pine position={[4.8, -0.1, 2.9]} scale={0.85} />

      {/* Clouds */}
      <Cloud position={[-3.5, 3.8, -4]} scale={1.1} />
      <Cloud position={[2.8, 4.1, -4.5]} scale={0.9} />
      <Cloud position={[6.5, 3.6, -3.8]} scale={0.75} />

      {/* Golden dust motes drifting over the valley */}
      <Sparkles count={70} scale={[11, 4.5, 7]} position={[0, 2, -1]} size={2.4} speed={0.35} color="#F2C96B" opacity={0.7} />

      <Birds />

      {/* Sun glow */}
      <mesh position={[5.5, 3.8, -6]}>
        <circleGeometry args={[0.7, 32]} />
        <meshBasicMaterial color="#F7DCA5" transparent opacity={0.85} />
      </mesh>
      <mesh position={[5.5, 3.8, -6.01]}>
        <circleGeometry args={[1.2, 32]} />
        <meshBasicMaterial color="#FBECC8" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

export default function HeroScene3D() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [4.2, 2.2, 6.2], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
    >
      <ambientLight intensity={0.75} color="#FFF7E8" />
      <directionalLight
        position={[8, 10, 6]}
        intensity={1.35}
        color="#FFF2D6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={30}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={[-6, 4, 2]} intensity={0.35} color="#D7E8F5" />
      <hemisphereLight args={['#DCEEF8', '#9DB59E', 0.45]} />
      <fog attach="fog" args={['#EDF4EE', 10, 28]} />
      <SceneContents />
    </Canvas>
  );
}
