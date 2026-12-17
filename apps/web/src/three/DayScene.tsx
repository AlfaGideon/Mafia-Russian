// Дневная 3D-сцена: вечерние посиделки за круглым столом
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import GltfModel from './GltfModel'
import { MODEL_URL } from './models'

export default function DayScene({ seats }: { seats: number }) {
  const n = Math.max(3, Math.min(12, seats))
  const radius = 1.6
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 2.75, 3.35], fov: 50 }} gl={{ antialias: true }} style={{ width: '100%', height: '100%', background: '#0d1226' }}>
      <Suspense fallback={null}>
        <ambientLight intensity={0.45} color="#cdd6ff" />
        <pointLight position={[0, 2.1, 0]} intensity={1.7} color="#ffd9a0" distance={6} decay={2} />
        <directionalLight position={[3, 4, 2]} intensity={0.35} color="#bcd6ff" />

        {/* пол */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial color="#1d1712" roughness={0.95} />
        </mesh>

        {/* стол */}
        <GltfModel url={MODEL_URL('table')} position={[0, 0, 0]} />

        {/* свеча на столе */}
        <mesh position={[0, 0.86, 0]}>
          <cylinderGeometry args={[0.035, 0.045, 0.14, 16]} />
          <meshStandardMaterial color="#e8dcc0" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.955, 0]}>
          <coneGeometry args={[0.02, 0.05, 12]} />
          <meshStandardMaterial color="#ffca6a" emissive="#ff9a1f" emissiveIntensity={2.2} />
        </mesh>

        {/* чиби за столом */}
        {Array.from({ length: n }).map((_, i) => {
          const angle = (i / n) * Math.PI * 2
          const x = Math.cos(angle) * radius
          const z = Math.sin(angle) * radius
          return (
            <group key={i} position={[x, 0, z]} rotation={[0, -angle + Math.PI / 2 + Math.PI, 0]}>
              <GltfModel url={MODEL_URL(i % 3 === 0 ? 'chibi_mafia' : 'chibi_classic')} />
            </group>
          )
        })}
      </Suspense>
    </Canvas>
  )
}
