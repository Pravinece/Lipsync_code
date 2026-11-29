import { useAnimations, useGLTF } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import useMorphTargets from './useMorphTargets';
import useLipSyncGLB from './useLipSync';

// --- GLB AnimatedModel ---
// Use this component for .glb files with ARKit morph targets
// For VRM files, see AnimatedModel.jsx

function AnimatedModelGLB({ url, visible, animationUrl, audioRef, isPlaying, spokenText }) {
  const { scene, animations } = useGLTF(url);
  const { actions } = useAnimations(animations, scene);
  const morphValuesRef = useRef({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });

  useLipSyncGLB(audioRef, isPlaying, (vals) => { morphValuesRef.current = vals; }, spokenText);
  useMorphTargets(scene, morphValuesRef.current);

  return <primitive
    name={url} object={scene} visible={visible} position={[0, -0.85, 0]} rotation={[0, 3.14, 0]} scale={0.5} />;
}

export default AnimatedModelGLB;
