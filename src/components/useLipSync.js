import { useEffect, useMemo, useRef } from 'react';
import { LipsyncEn } from '@met4citizen/talkinghead/modules/lipsync-en.mjs';
import { convertToPhonetic } from './phoneticConvert';

const lipsync = new LipsyncEn();

// TalkingHead Oculus viseme → ARKit morph target mapping
const VISEME_MAP = {
  sil: { jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 },
  PP:  { jawOpen: 0.0, mouthFunnel: 0.8, mouthSmileLeft: 0 },
  FF:  { jawOpen: 0.2, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  TH:  { jawOpen: 0.3, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  DD:  { jawOpen: 0.3, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  kk:  { jawOpen: 0.3, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  CH:  { jawOpen: 0.3, mouthFunnel: 0.0, mouthSmileLeft: 0.3 },
  SS:  { jawOpen: 0.1, mouthFunnel: 0.0, mouthSmileLeft: 0.4 },
  nn:  { jawOpen: 0.2, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  RR:  { jawOpen: 0.2, mouthFunnel: 0.3, mouthSmileLeft: 0 },
  aa:  { jawOpen: 0.5, mouthFunnel: 0.0, mouthSmileLeft: 0 },
  E:   { jawOpen: 0.1, mouthFunnel: 0.0, mouthSmileLeft: 0.4 },
  I:   { jawOpen: 0.2, mouthFunnel: 0.0, mouthSmileLeft: 0.4 },
  O:   { jawOpen: 0.4, mouthFunnel: 0.7, mouthSmileLeft: 0 },
  U:   { jawOpen: 0.2, mouthFunnel: 0.8, mouthSmileLeft: 0 },
}



function textToVisemeTimeline(text, audioDurationMs) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  // Get visemes for each word
  const wordResults = words.map(w => {
    const processed = lipsync.preProcessText(w);
    return lipsync.wordsToVisemes(processed);
  });

  // Calculate total relative time units across all words
  let totalUnits = 0;
  const wordMeta = wordResults.map(r => {
    const wordDur = r.times.length
      ? r.times[r.times.length - 1] + r.durations[r.durations.length - 1]
      : 0;
    // Add a small gap between words
    const withGap = wordDur + 0.5;
    totalUnits += withGap;
    return { result: r, duration: wordDur, withGap: withGap };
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


export const useLipSync = (audioRef, isPlaying, onMorphUpdate, spokenText) => {
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isSetupRef = useRef(false);
  const currentMorphRef = useRef({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
  const timelineRef = useRef([]);
  const audioStartTimeRef = useRef(0);

  const startLipSync = (convertedText) => {
    if (!audioRef?.current || !isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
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
  
      // Build viseme timeline from text
      if (convertedText && audio.duration) {
        timelineRef.current = textToVisemeTimeline(convertedText, audio.duration * 1000);
      } else {
        timelineRef.current = [];
      }
      audioStartTimeRef.current = performance.now();
  
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
  
      const animate = () => {
        if (!isPlaying) return;
  
        analyserRef.current.getByteFrequencyData(dataArray);
        const volume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
  
        let target = VISEME_MAP.sil;
  
        if (timelineRef.current.length > 0) {
          // Text-based viseme lookup
          const elapsed = audio.currentTime * 1000;
          const active = timelineRef.current.find(
            v => elapsed >= v.startMs && elapsed < v.startMs + v.durationMs
          );
          if (active && volume > 10) {
            target = VISEME_MAP[active.viseme] || VISEME_MAP.sil;
          }
        } 
        else if (volume > 30) {          
          const lowFreq = dataArray.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
          const midFreq = dataArray.slice(10, 30).reduce((a, b) => a + b, 0) / 20;
          const highFreq = dataArray.slice(30, 60).reduce((a, b) => a + b, 0) / 30;
  
          if (highFreq > 150) target = VISEME_MAP.SS;
          else if (midFreq > 180 && highFreq > 100) target = VISEME_MAP.E;
          else if (midFreq > 150) target = VISEME_MAP.I;
          else if (lowFreq > 200 && highFreq < 100) target = VISEME_MAP.O;
          else if (lowFreq > 180 && highFreq < 120) target = VISEME_MAP.U;
          else if (lowFreq > 150) target = VISEME_MAP.aa;
          else target = VISEME_MAP.DD;
        }
  
        // Lerp smoothing
        const lerpFactor = 0.19;
        currentMorphRef.current.jawOpen += (target.jawOpen - currentMorphRef.current.jawOpen) * lerpFactor;
        currentMorphRef.current.mouthFunnel += (target.mouthFunnel - currentMorphRef.current.mouthFunnel) * lerpFactor;
        currentMorphRef.current.mouthSmileLeft += (target.mouthSmileLeft - currentMorphRef.current.mouthSmileLeft) * lerpFactor;
  
        onMorphUpdate({ ...currentMorphRef.current });
        animationFrameRef.current = requestAnimationFrame(animate);
      };
  
      animate();
    };
  
    const handlePlay = () => setupAudioContext();
    audio.addEventListener('play', handlePlay);
    if (!audio.paused) setupAudioContext();
  
  }

  useEffect(() => {
    if(!spokenText){
      return
    }
    let cancelled = false;
    let convertedText = "";
    const run = async () => {
    
      convertedText = await convertToPhonetic(spokenText);
      if (cancelled) return;
      startLipSync(convertedText);
    };
    
    run();

    return () => {
      cancelled = true;
      // audio.removeEventListener('play', handlePlay);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [audioRef, isPlaying, onMorphUpdate, spokenText]);
};