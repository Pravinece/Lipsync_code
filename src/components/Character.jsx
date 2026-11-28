import { useThree } from '@react-three/fiber';
import AnimatedModel from './AnimatedModel';
import { useEffect } from 'react';

function Character({ modelConfigs,  onLoaded, isPlaying, morphValues }) {
  useEffect(() => {
    onLoaded?.();
  }, []);

  return (
    <>
      {modelConfigs?.glb?.map((model, id) => (
        <AnimatedModel
          key={id}
          url={model.file}
          animationUrl={modelConfigs.animation}
          visible={true}
          isPlaying={isPlaying}
          morphValues={morphValues}
        />
      ))}
    </>
  );
}


export default Character


