import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect, useRef } from 'react';
import useMorphTargets from './useMorphTargets';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/Addons.js';
import useVRMMorphTargets from './useVRMMorphTargets';


function AnimatedModel({ url, visible, animationUrl, morphValues,lipsyncValues ,expressionValues }) {
  // useGLTF.preload(url);
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });

  const vrm = gltf.userData.vrm;
  const { scene } = gltf;

  const optimizedRef = useRef(false);

  const { animations } = useGLTF(animationUrl);
  const { actions } = useAnimations(animations, scene);
  
  // useMorphTargets(scene, morphValues);
  useVRMMorphTargets(vrm, lipsyncValues, expressionValues);

  useEffect(()=>{
    console.log('vrm: ', vrm)
    if (!vrm || optimizedRef.current) return;
    optimizedRef.current = true;

    // calling these functions greatly improves the performance
    VRMUtils.removeUnnecessaryVertices(scene);
    VRMUtils.combineSkeletons(scene);
    // VRMUtils.combineMorphs(vrm);
  },[scene])


  return <primitive 
    name={url} object={scene} visible={visible} position={[0, -0.85, 0]} rotation={[0,3.14,0]} scale={0.5} />;
}

export default AnimatedModel
