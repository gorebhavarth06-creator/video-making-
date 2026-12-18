// three.js greybox hallway with toon-outlined figures and a crane-over camera move.
// Accents (seconds, local to this shot): scenes -> wireframe fills with flat colour,
// cameras -> camera-path spline draws in, lighting -> sun disc pops + long shadows swing.
import React, { useMemo } from "react";
import { useCurrentFrame, interpolate, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Line, Outlines } from "@react-three/drei";
import * as THREE from "three";

const FPS = 30;
const ez = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.2, 1) });

type P = { scenesAt: number; camerasAt: number; lightingAt: number; dur: number; width: number; height: number };

const Mat: React.FC<{ color: string; fill: number }> = ({ color, fill }) =>
  fill < 0.5
    ? <meshBasicMaterial color="#9AA3B8" wireframe />
    : <meshToonMaterial color={color} />;

const Figure: React.FC<{ x: number; z: number; color: string; fill: number; s?: number }> = ({ x, z, color, fill, s = 1 }) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, 0.85, 0]} castShadow>
      <capsuleGeometry args={[0.32, 0.9, 6, 16]} />
      <Mat color={color} fill={fill} />
      {fill >= 0.5 && <Outlines thickness={0.035} color="#111" />}
    </mesh>
    <mesh position={[0, 1.78, 0]} castShadow>
      <sphereGeometry args={[0.26, 20, 16]} />
      <Mat color="#F2C9A8" fill={fill} />
      {fill >= 0.5 && <Outlines thickness={0.035} color="#111" />}
    </mesh>
  </group>
);

const Scene: React.FC<P> = ({ scenesAt, camerasAt, lightingAt, dur }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const fill = t >= scenesAt ? 1 : 0;
  const sun = ez(t, lightingAt, lightingAt + 0.35);
  const swing = ez(t, lightingAt, dur);
  const lightPos: [number, number, number] = [interpolate(swing, [0, 1], [-6, 4]), 3.2, 14];
  const path = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.7, 2.0, -3.6), new THREE.Vector3(0.4, 3.9, -1.0), new THREE.Vector3(0.1, 4.7, 1.6), new THREE.Vector3(-0.2, 4.4, 5.0),
    ]);
    return c.getPoints(60).map((p) => [p.x, p.y, p.z] as [number, number, number]);
  }, []);
  const draw = ez(t, camerasAt, camerasAt + 0.5);
  const shown = path.slice(0, Math.max(2, Math.round(draw * path.length)));
  return (
    <>
      <color attach="background" args={[fill ? "#1B2233" : "#0E0F14"]} />
      <hemisphereLight args={["#D6DEFF", "#5A4A50", fill ? 2.2 - 1.0 * sun : 0.6]} />
      <ambientLight intensity={fill ? 0.5 : 0.2} />
      <directionalLight position={lightPos} intensity={4.5 * sun} color="#FFC27A" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-6} shadow-camera-right={6}
        shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-far={40} />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4]} receiveShadow>
        <planeGeometry args={[5, 26, 10, 26]} />
        {fill ? <meshToonMaterial color="#3D4A66" /> : <meshBasicMaterial color="#5B6477" wireframe />}
      </mesh>
      {/* walls + lockers */}
      {[-2.5, 2.5].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.8, 4]} receiveShadow castShadow>
            <boxGeometry args={[0.2, 3.6, 26, 1, 4, 13]} />
            {fill ? <meshToonMaterial color="#4B5E8A" /> : <meshBasicMaterial color="#6E7790" wireframe />}
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => (
            <mesh key={i} position={[x * 0.92, 1.0, -4 + i * 1.6]} castShadow receiveShadow>
              <boxGeometry args={[0.3, 2.0, 1.4]} />
              {fill ? <meshToonMaterial color="#2F4F8F" /> : <meshBasicMaterial color="#7D86A0" wireframe />}
            </mesh>
          ))}
        </group>
      ))}
      {/* end window with sun disc */}
      <mesh position={[0, 2.0, 16.8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.6, 2.6]} />
        <meshBasicMaterial color={fill ? (sun > 0 ? "#FFD9A0" : "#9FB0D0") : "#0E0F14"} wireframe={!fill} />
      </mesh>
      {sun > 0 && <mesh position={[0, 2.3, 16.7]} rotation={[0, Math.PI, 0]} scale={0.2 + 0.8 * sun}>
        <circleGeometry args={[0.7, 40]} />
        <meshBasicMaterial color="#FFF1C9" />
      </mesh>}
      <Figure x={0} z={0} color="#E9C24A" fill={fill} s={1.1} />
      <Figure x={-1.3} z={3.5} color="#C85A4A" fill={fill} />
      <Figure x={1.4} z={6.2} color="#7BAA5A" fill={fill} />
      <Figure x={-0.6} z={9.5} color="#B07BD0" fill={fill} />
      {draw > 0 && <Line points={shown} color="#DCA906" lineWidth={6} dashed dashSize={0.25} gapSize={0.12} />}
    </>
  );
};

export const Greybox: React.FC<P> = (p) => (
  <ThreeCanvas width={p.width} height={p.height} shadows
    camera={{ fov: 50, position: [0.7, 2.0, -5.2], near: 0.1, far: 80 }}
    gl={{ antialias: true }}>
    <CamDriver {...p} />
    <Scene {...p} />
  </ThreeCanvas>
);

// drives the default R3F camera each frame (deterministic per Remotion frame)
import { useThree } from "@react-three/fiber";
const CamDriver: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const { camera } = useThree();
  const k = ez(f / FPS, 0, dur);
  camera.position.set(
    interpolate(k, [0, 1], [0.7, -0.1]),
    interpolate(k, [0, 0.55, 1], [2.0, 4.6, 5.2]),
    interpolate(k, [0, 1], [-5.2, 1.2]),
  );
  camera.lookAt(0, interpolate(k, [0, 1], [1.3, 1.6]), interpolate(k, [0, 0.6, 1], [0.5, 4, 12]));
  camera.updateProjectionMatrix();
  return null;
};
