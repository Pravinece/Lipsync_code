import { useFrame } from '@react-three/fiber';

export default function useMorphTargets(scene, morphValues) {
  const meshesWithMorphs = [];

  scene?.traverse((child) => {
    if (child.isMesh && child.morphTargetDictionary && Object.keys(child.morphTargetDictionary).length > 0) {
      meshesWithMorphs.push(child);
    }
  });

  useFrame(() => {
    meshesWithMorphs.forEach(mesh => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;

      if (morphValues.jawOpen !== undefined && dict.jawOpen !== undefined)
        influences[dict.jawOpen] = morphValues.jawOpen;
      if (morphValues.mouthFunnel !== undefined && dict.mouthFunnel !== undefined)
        influences[dict.mouthFunnel] = morphValues.mouthFunnel;
      if (morphValues.mouthSmileLeft !== undefined && dict.mouthSmileLeft !== undefined) {
        influences[dict.mouthSmileLeft] = morphValues.mouthSmileLeft;
        influences[dict.mouthSmileRight] = morphValues.mouthSmileLeft;
      }
    });
  });
}
