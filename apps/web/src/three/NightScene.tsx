// Ночная 3D-сцена: спальня на чердакЕ/в коммунальной квартире, пациент на кровати
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useRef } from 'react'
import type { Group } from 'three'
import GltfModel from './GltfModel'
import { MODEL_URL } from './models'
import type { NightAction, RoleKey } from '../domain/types'

function BobbingChibi({ url, position, rotationY = 0, lying = false }: { url: string; position: [number, number, number]; rotationY?: number; lying?: boolean }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current || lying) return
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.6) * 0.02
    ref.current.rotation.y = rotationY + Math.sin(clock.elapsedTime * 0.5) * 0.04
  })
  return (
    <group ref={ref} position={position} rotation={lying ? [0, rotationY, Math.PI / 2] : [0, rotationY, 0]}>
      <GltfModel url={url} />
    </group>
  )
}

export default function NightScene({ action, actorRole }: { action: NightAction | null; actorRole: RoleKey }) {
  const isKiller = action === 'kill'
  const actorUrl = isKiller ? MODEL_URL('chibi_mafia') : MODEL_URL('chibi_classic')
  const actorX = actorRole === 'doctor' ? 0.15 : -0.35
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [2.6, 1.7, 2.2], fov: 52 }} gl={{ antialias: true }} style={{ width: '100%', height: '100%', background: '#070a1c' }}>
      <Suspense fallback={null}>
        {/* свет: лунный из окна + тёплая лампа */}
        <ambientLight intensity={0.35} color="#8fa3d9" />
        <directionalLight position={[1.5, 2.2, -4]} intensity={0.7} color="#bcd6ff" />
        <pointLight position={[-1.55, 1.35, -1.85]} intensity={1.6} color="#ffd9a0" distance={6.5} decay={2} />

        {/* пол и стены */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[7, 6]} />
          <meshStandardMaterial color="#241a12" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.6, -2.6]}>
          <planeGeometry args={[7, 3.2]} />
          <meshStandardMaterial color="#2a2033" roughness={0.95} />
        </mesh>
        <mesh position={[-3.5, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[6, 3.2]} />
          <meshStandardMaterial color="#241c2b" roughness={0.95} />
        </mesh>

        {/* окно с луной на задней стене */}
        <mesh position={[1.15, 2.0, -2.59]}>
          <boxGeometry args={[1.5, 1.15, 0.08]} />
          <meshStandardMaterial color="#14101c" />
        </mesh>
        <mesh position={[1.15, 2.0, -2.54]}>
          <planeGeometry args={[1.3, 0.95]} />
          <meshStandardMaterial color="#0b1030" emissive="#4a5da8" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[1.35, 2.12, -2.5]}>
          <circleGeometry args={[0.17, 32]} />
          <meshStandardMaterial color="#eef4ff" emissive="#dceaff" emissiveIntensity={1.6} />
        </mesh>

        {/* лампа */}
        <GltfModel url={MODEL_URL('lamp')} position={[-1.55, 0, -1.9]} />

        {/* кровать с пациентом */}
        <GltfModel url={MODEL_URL('bed')} position={[0.62, 0, -1.15]} rotation={[0, 0.08, 0]} />
        <BobbingChibi url={MODEL_URL('chibi_classic')} position={[0.62, 0.68, -1.12]} lying rotationY={0.08} />

        {/* сам актор у кровати */}
        <BobbingChibi url={actorUrl} position={[actorX, 0, -0.35]} rotationY={Math.PI * 0.12} />
      </Suspense>
    </Canvas>
  )
}
