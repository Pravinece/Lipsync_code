import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export default function useMorphTargets(scene, morphValues) {
  // console.log('morphValues: ', morphValues);
  const meshesWithMorphs = useRef([]);

  useEffect(() => {
    meshesWithMorphs.current = [];
    scene.traverse((child) => {
      if (child.isMesh && child.morphTargetDictionary && Object.keys(child.morphTargetDictionary).length > 0) {
        meshesWithMorphs.current.push(child);
      }
    });
  }, [scene]);

  useEffect(()=>{
    meshesWithMorphs.current.forEach(mesh => {
      // console.log('mesh: ',mesh.name, mesh.morphTargetDictionary);
    })
  },[morphValues])

  useFrame(() => {
    meshesWithMorphs.current.forEach(mesh => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;

      if (morphValues.jawOpen !== undefined && dict.jawOpen !== undefined) {
        influences[dict.jawOpen] = morphValues.jawOpen;
      }
      if (morphValues.mouthFunnel !== undefined && dict.mouthFunnel !== undefined) {
        influences[dict.mouthFunnel] = morphValues.mouthFunnel;
      }
      if (morphValues.mouthSmileLeft !== undefined && dict.mouthSmileLeft !== undefined) {
        influences[dict.mouthSmileLeft] = morphValues.mouthSmileLeft;
        influences[dict.mouthSmileRight] = morphValues.mouthSmileLeft;
      }
    });
  });
}
