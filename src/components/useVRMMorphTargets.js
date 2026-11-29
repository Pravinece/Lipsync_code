import { useFrame } from '@react-three/fiber';

// VRM expressionManager preset name mapping
const LIPSYNC_KEYS = ['aa', 'ih', 'ou', 'ee', 'oh'];
// three-vrm v3 remaps VRM0 preset names
const EXPRESSION_KEYS = ['happy', 'angry', 'sad', 'relaxed', 'surprised'];

export default function useVRMMorphTargets(vrm, lipsyncRef, expressionRef) {
  useFrame((_, delta) => {
    if (!vrm?.expressionManager) return;

    const lipsyncValues = lipsyncRef?.current;
    const expressionValues = expressionRef?.current;

    LIPSYNC_KEYS.forEach(key => {
      if (lipsyncValues?.[key] !== undefined)
        vrm.expressionManager.setValue(key, lipsyncValues[key]);
    });

    EXPRESSION_KEYS.forEach(key => {
      if (expressionValues?.[key] !== undefined)
        vrm.expressionManager.setValue(key, expressionValues[key]);
    });

    // handles expressions + spring bone hair physics together
    vrm.update(delta);
  });
}
