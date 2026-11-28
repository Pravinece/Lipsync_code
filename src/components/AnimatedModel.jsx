import { useAnimations, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/Addons.js';
import useVRMMorphTargets from './useVRMMorphTargets';
import { useVRMLipSync } from './useVRMLipSync';

function AnimatedModel({ url, visible, animationUrl, audioRef, isPlaying, spokenText, expression }) {
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });

  const vrm = gltf.userData.vrm;
  const { scene } = gltf;

  const { animations } = useGLTF(animationUrl);
  const { actions } = useAnimations(animations, scene);

  const { lipsyncRef, expressionRef } = useVRMLipSync(audioRef, isPlaying, spokenText, expression);
  useVRMMorphTargets(vrm, lipsyncRef, expressionRef);

  useMemo(() => {
    if (!vrm) return;
    VRMUtils.removeUnnecessaryVertices(scene);
    VRMUtils.combineSkeletons(scene);
  }, [gltf]);

  return <primitive
    name={url} object={scene} visible={visible} position={[0, -0.85, 0]} rotation={[0, 3.14, 0]} scale={0.5} />;
}

export default AnimatedModel;
