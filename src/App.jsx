import React, { useState, useRef, Suspense } from "react";
import { Html, Loader } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import styles from "./App.module.css";
import { Button, Input, Select } from "antd";
const { TextArea } = Input;
import Character from "./components/Character";
import Lights from "./components/Lights";
import axios from 'axios';

const VOICES = [
  { label: "English (India) - Prabhat", value: "en-IN-PrabhatNeural" },
  { label: "English (India) - Neerja", value: "en-IN-NeerjaNeural" },
  { label: "Hindi - Madhur", value: "hi-IN-MadhurNeural" },
  { label: "Hindi - Swara", value: "hi-IN-SwaraNeural" },
  { label: "Tamil - Valluvar", value: "ta-IN-ValluvarNeural" },
  { label: "Telugu - Mohan", value: "te-IN-MohanNeural" },
  { label: "Kannada - Gagan", value: "kn-IN-GaganNeural" },
  { label: "Malayalam - Midhun", value: "ml-IN-MidhunNeural" },
  { label: "Bengali - Bashkar", value: "bn-IN-BashkarNeural" },
  { label: "Marathi - Manohar", value: "mr-IN-ManoharNeural" },
];

const EXPRESSIONS = [
  { label: 'None', value: null },
  { label: 'Happy', value: 'happy' },
  { label: 'Angry', value: 'angry' },
  { label: 'Sad', value: 'sad' },
  { label: 'Relaxed', value: 'relaxed' },
  { label: 'Surprised', value: 'surprised' },
];

// --- VRM model config ---
// Replace file/animation with your own .vrm or .glb path
const avatars = {
  persona_id: [{ name: "Trainer" }],
  glb: [
    {
      file: "public/Character/model.vrm", // your VRM/GLB file
      thumbnail: "string",
      name: "model",
    },
  ],
  animation: "public/Character/model.vrm", // your animation file
};

function App() {
  const [text, setText] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [voiceId, setVoiceId] = useState("en-IN-PrabhatNeural");
  const [expression, setExpression] = useState(null);
  const audioRef = useRef(new Audio());

  const setupAudioPlayback = (audioUrl) => {
    if (audioRef.current.src) URL.revokeObjectURL(audioRef.current.src);
    audioRef.current.src = audioUrl;
    audioRef.current.load();
    audioRef.current.oncanplaythrough = () => {
      setIsPlaying(true);
      audioRef.current.play().catch(err => console.error("Play error:", err));
    };
    audioRef.current.onended = () => {
      URL.revokeObjectURL(audioUrl);
      setIsPlaying(false);
    };
  };

  const handleTTS = async () => {
    const formData = new FormData();
    formData.append("message", text);
    formData.append("voice_id", voiceId);
    try {
      // Replace with your TTS API endpoint
      const response = await axios.post("https://your-api/tts", formData, { responseType: "arraybuffer" });
      setSpokenText(text);
      const audioBlob = new Blob([response.data], { type: "audio/wav" });
      setupAudioPlayback(URL.createObjectURL(audioBlob));
    } catch (err) {
      console.error("TTS error:", err);
      setIsPlaying(false);
    }
  };

  const handleSpeak = (e) => {
    e?.preventDefault();
    handleTTS();
  };

  return (
    <div className={styles.modelContainer}>
      <div className={styles.sceneContainer}>
        <Canvas
          gl={{ preserveDrawingBunffer: true, logarithmicDepthBuffer: true }}
          camera={{ position: [0, 1, 2], fov: 45 }}
          shadows
        >
          <Lights />
          <Suspense
            fallback={
              <Html>
                <Loader
                  containerStyles={{ backgroundColor: "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}
                  innerStyles={{}}
                  barStyles={{ backgroundColor: "#0085db" }}
                  dataStyles={{ color: "#0085db" }}
                  dataInterpolation={(p) => `Loading ${p.toFixed(2)}%`}
                  initialState={(active) => active}
                />
              </Html>
            }>
            <Character
              modelConfigs={avatars}
              audioRef={audioRef}
              isPlaying={isPlaying}
              spokenText={spokenText}
              expression={expression}
            />
          </Suspense>
          <OrbitControls enablePan={true} makeDefault />
        </Canvas>
      </div>
      <div className={styles.footer}>
        <div className={styles.container}>
          <form onSubmit={handleSpeak} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Select
              value={expression}
              onChange={setExpression}
              options={EXPRESSIONS}
              style={{ width: '400px' }}
              placeholder="Select Expression"
            />
            <Select
              value={voiceId}
              onChange={setVoiceId}
              options={VOICES}
              style={{ width: '400px' }}
              showSearch
              optionFilterProp="label"
            />
            <TextArea
              placeholder="Enter Text..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSpeak(); }
              }}
              style={{ width: '400px', height: '80px', resize: 'none' }}
            />
            <Button type="primary" htmlType="submit">Speak</Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;
