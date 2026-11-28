import { useThree } from '@react-three/fiber';
import AnimatedModel from './AnimatedModel';
import { useEffect } from 'react';

function Character({ modelConfigs,  onLoaded, isPlaying, morphValues, lipsyncValues, expressionValues }) {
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
          lipsyncValues={lipsyncValues}
          expressionValues={expressionValues}
        />
      ))}
    </>
  );
}


export default Character


