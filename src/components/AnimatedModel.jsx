import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect, useRef } from 'react';
import useMorphTargets from './useMorphTargets';
import { VRMUtils } from '@pixiv/three-vrm';


function AnimatedModel({ url, visible, animationUrl, morphValues }) {
  useGLTF.preload(url);
  const gltf = useGLTF(url, undefined, undefined, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });
  const { scene, userData } = gltf;
  const vrm = gltf.userData;
  const optimizedRef = useRef(false);

  const { animations } = useGLTF(animationUrl);
  const { actions } = useAnimations(animations, scene);
  
  useMorphTargets(scene, morphValues);

  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh) {
        // console.log('Mesh name:', child.name);
        // console.log('Has morphTargetDictionary:', child.morphTargetDictionary);
        // console.log('Has morphTargetInfluences:', child.morphTargetInfluences);
      }
    });
  }, [scene]);

  useEffect(()=>{
    console.log('vrm: ', vrm);
    if (!vrm || optimizedRef.current) return;
    optimizedRef.current = true;
    console.log('vrm: ', vrm);

					// calling these functions greatly improves the performance
					VRMUtils.removeUnnecessaryVertices(scene);
					VRMUtils.combineSkeletons(scene);
					VRMUtils.combineMorphs(vrm.gltfExtensions.VRM);
  },[scene])

  // Start avaturn_animation once on load and keep it running always
  // Lip sync uses morph targets (blend shapes) which are independent of
  // skeletal animations — both can run simultaneously without conflict
  // useEffect(() => {
  //   actions["avaturn_animation"]?.reset().fadeIn(0.5).play();
  // }, [actions]);

  // Removed: switching between avaturn_animation and talk animation on isPlaying
  // Reason: avaturn_animation should never stop — lip sync handles mouth via
  // morph targets, not via a separate "talk" animation clip

  return <primitive 
    name={url} object={scene} visible={visible} position={[0, -0.85, 0]} rotation={[0,3.14,0]} scale={0.5} />;
}

export default AnimatedModel
