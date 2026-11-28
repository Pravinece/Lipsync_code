import AnimatedModel from './AnimatedModel';
import { useEffect } from 'react';

function Character({ modelConfigs, onLoaded, audioRef, isPlaying, spokenText, expression }) {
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
          audioRef={audioRef}
          isPlaying={isPlaying}
          spokenText={spokenText}
          expression={expression}
        />
      ))}
    </>
  );
}

export default Character;
