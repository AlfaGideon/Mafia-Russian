import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
type Props = {
  url: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

export default function GltfModel({ url, ...props }: Props) {
  const gltf = useLoader(GLTFLoader, url)
  return <primitive object={gltf.scene} {...props} />
}
