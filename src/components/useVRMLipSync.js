import { useEffect, useRef } from 'react';
import { LipsyncEn } from '@met4citizen/talkinghead/modules/lipsync-en.mjs';
import { convertToPhonetic } from './phoneticConvert';

const lipsync = new LipsyncEn();

// Viseme → VRM expression keys (aa, ih, ou, ee, oh)
const VISEME_MAP = {
  sil: { aa: 0,   ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  PP:  { aa: 0,   ih: 0,   ou: 0.6, ee: 0,   oh: 0 },
  FF:  { aa: 0.2, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  TH:  { aa: 0.3, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  DD:  { aa: 0.3, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  kk:  { aa: 0.3, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  CH:  { aa: 0.3, ih: 0,   ou: 0,   ee: 0.3, oh: 0 },
  SS:  { aa: 0.1, ih: 0,   ou: 0,   ee: 0.4, oh: 0 },
  nn:  { aa: 0.2, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  RR:  { aa: 0.2, ih: 0,   ou: 0.3, ee: 0,   oh: 0 },
  aa:  { aa: 0.9, ih: 0,   ou: 0,   ee: 0,   oh: 0 },
  E:   { aa: 0.1, ih: 0,   ou: 0,   ee: 0.7, oh: 0 },
  I:   { aa: 0,   ih: 0.8, ou: 0,   ee: 0.3, oh: 0 },
  O:   { aa: 0.2, ih: 0,   ou: 0,   ee: 0,   oh: 0.8 },
  U:   { aa: 0,   ih: 0,   ou: 0.9, ee: 0,   oh: 0 },
};

// three-vrm v3 remaps VRM0 preset names
const EXPRESSION_KEYS = ['happy', 'angry', 'sad', 'relaxed', 'surprised'];

// Fixed expression intensity — change this value to adjust strength (0.0 - 1.0)
const EXPRESSION_INTENSITY = 1.0;

// Smooth blend speed — increase for faster blend, decrease for slower
const EXPRESSION_BLEND_SPEED = 0.04;
const LIPSYNC_LERP = 0.19;

function textToVisemeTimeline(text, audioDurationMs) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const wordResults = words.map(w => {
    const processed = lipsync.preProcessText(w);
    return lipsync.wordsToVisemes(processed);
  });

  let totalUnits = 0;
  const wordMeta = wordResults.map(r => {
    const wordDur = r.times.length
      ? r.times[r.times.length - 1] + r.durations[r.durations.length - 1]
      : 0;
    const withGap = wordDur + 0.5;
    totalUnits += withGap;
    return { result: r, duration: wordDur, withGap };
  });

  if (totalUnits === 0) return [];

  const scale = audioDurationMs / totalUnits;
  const timeline = [];
  let offset = 0;

  wordMeta.forEach(({ result, withGap }) => {
    for (let i = 0; i < result.visemes.length; i++) {
      timeline.push({
        viseme: result.visemes[i],
        startMs: offset + result.times[i] * scale,
        durationMs: result.durations[i] * scale,
      });
    }
    offset += withGap * scale;
  });

  return timeline;
}

const defaultLipsync = () => ({ aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 });
const defaultExpression = () => ({ happy: 0, angry: 0, sad: 0, relaxed: 0, surprised: 0 });

export const useVRMLipSync = (audioRef, isPlaying, spokenText, expression) => {
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isSetupRef = useRef(false);
  const currentLipsyncRef = useRef(defaultLipsync());
  const currentExpressionRef = useRef(defaultExpression());
  const timelineRef = useRef([]);
  const expressionRef = useRef(expression);

  // keep expressionRef in sync without triggering re-runs
  useEffect(() => { expressionRef.current = expression; }, [expression]);

  const startLipSync = (convertedText) => {
    if (!audioRef?.current || !isPlaying) {
      cancelAnimationFrame(animationFrameRef.current);
      return;
    }

    const audio = audioRef.current;

    const setupAudioContext = () => {
      if (!isSetupRef.current) {
        try {
          audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
          sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
          analyserRef.current = audioContextRef.current.createAnalyser();
          analyserRef.current.fftSize = 512;
          analyserRef.current.smoothingTimeConstant = 0.8;
          sourceRef.current.connect(analyserRef.current);
          analyserRef.current.connect(audioContextRef.current.destination);
          isSetupRef.current = true;
        } catch (error) {
          console.error('Audio context error:', error);
          return;
        }
      }

      if (convertedText && audio.duration) {
        timelineRef.current = textToVisemeTimeline(convertedText, audio.duration * 1000);
      } else {
        timelineRef.current = [];
      }

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

      const animate = () => {
        if (!isPlaying) return;

        analyserRef.current.getByteFrequencyData(dataArray);
        const volume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

        // --- Lipsync target ---
        let lipsyncTarget = VISEME_MAP.sil;

        if (timelineRef.current.length > 0) {
          const elapsed = audio.currentTime * 1000;
          const active = timelineRef.current.find(
            v => elapsed >= v.startMs && elapsed < v.startMs + v.durationMs
          );
          if (active && volume > 10) {
            lipsyncTarget = VISEME_MAP[active.viseme] || VISEME_MAP.sil;
          }
        } else if (volume > 30) {
          const lowFreq = dataArray.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
          const midFreq = dataArray.slice(10, 30).reduce((a, b) => a + b, 0) / 20;
          const highFreq = dataArray.slice(30, 60).reduce((a, b) => a + b, 0) / 30;

          if (highFreq > 150) lipsyncTarget = VISEME_MAP.SS;
          else if (midFreq > 180 && highFreq > 100) lipsyncTarget = VISEME_MAP.E;
          else if (midFreq > 150) lipsyncTarget = VISEME_MAP.I;
          else if (lowFreq > 200 && highFreq < 100) lipsyncTarget = VISEME_MAP.O;
          else if (lowFreq > 180 && highFreq < 120) lipsyncTarget = VISEME_MAP.U;
          else if (lowFreq > 150) lipsyncTarget = VISEME_MAP.aa;
          else lipsyncTarget = VISEME_MAP.DD;
        }

        // Lerp lipsync
        const ls = currentLipsyncRef.current;
        for (const key of Object.keys(ls)) {
          ls[key] += (lipsyncTarget[key] - ls[key]) * LIPSYNC_LERP;
        }

        // --- Expression target ---
        // To change intensity later: replace EXPRESSION_INTENSITY with a prop/state value
        const expr = currentExpressionRef.current;
        for (const key of EXPRESSION_KEYS) {
          const target = expressionRef.current === key ? EXPRESSION_INTENSITY : 0;
          expr[key] += (target - expr[key]) * EXPRESSION_BLEND_SPEED;
        }

        animationFrameRef.current = requestAnimationFrame(animate);
      };

      animate();
    };

    audio.addEventListener('play', setupAudioContext);
    if (!audio.paused) setupAudioContext();
  };

  useEffect(() => {
    if (!spokenText) return;
    let cancelled = false;

    const run = async () => {
      const convertedText = await convertToPhonetic(spokenText);
      if (cancelled) return;
      startLipSync(convertedText);
    };

    run();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrameRef.current);
    };
  }, [audioRef, isPlaying, spokenText]);

  // return refs so AnimatedModel reads them directly in useFrame
  return { lipsyncRef: currentLipsyncRef, expressionRef: currentExpressionRef };
};
