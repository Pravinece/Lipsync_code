# 3D Avatar Lip-Sync — R&D Documentation

## 1. Objective

Build a real-time lip-sync system for browser-based 3D avatars (GLB/glTF models rendered via React Three Fiber) that synchronizes mouth movements with Text-to-Speech (TTS) audio output. The system must support multiple languages including English and Indian regional languages (Hindi, Tamil, Telugu, Kannada, Malayalam, etc.).

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| 3D Rendering | [Three.js](https://threejs.org/) via [React Three Fiber](https://github.com/pmndrs/react-three-fiber) |
| Avatar Format | GLB/glTF with ARKit blend shapes (morph targets) |
| UI Framework | React 19 + Vite + Ant Design |
| TTS Providers | Azure Neural TTS, Sarvam AI, Google Cloud TTS |
| Lip-Sync Engine | Custom (multiple approaches evaluated below) |

The 3D models use **ARKit-compatible blend shapes** — specifically `jawOpen`, `mouthFunnel`, `mouthSmileLeft`, and `mouthSmileRight` — to control facial deformation. These morph targets are driven every animation frame (~60fps) by the lip-sync engine.

---

## 3. Approaches Evaluated

### 3.1 Approach 1 — Audio Frequency Analysis (FFT-Based)

**Concept:** Analyze the audio waveform in real-time using the Web Audio API's `AnalyserNode`, extract frequency bands, and guess which mouth shape (viseme) to display based on energy thresholds.

**How it works:**
1. Create an `AudioContext` and connect the TTS audio element to an `AnalyserNode`
2. Every animation frame, read frequency data via `getByteFrequencyData()`
3. Split the frequency spectrum into three bands:
   - Low frequencies (bins 0–10) — vowels like "ah", "oh"
   - Mid frequencies (bins 10–30) — vowels like "ee", "eh"
   - High frequencies (bins 30–60) — consonants like "ss", "sh"
4. Use hardcoded thresholds to map energy levels to Oculus viseme IDs
5. Map viseme IDs to morph target values and apply with lerp smoothing

**Code reference:** Original `useLipSync.js` — frequency-based `detectViseme()` function.

**Result:** ❌ Not suitable. The mouth moves, but the shapes are often wrong. The word "see" and "fee" have nearly identical frequency profiles but require completely different mouth shapes (wide smile vs. teeth-on-lip). This approach has no knowledge of what word is being spoken — it only reacts to audio energy. The lip-sync looks generic and robotic.

**References:**
- [Web Audio API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [AnalyserNode.getByteFrequencyData — MDN](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getByteFrequencyData)

---

### 3.2 Approach 2 — Wawa Sensei Lip-Sync (rhubarb-lip-sync Based)

**Concept:** Use pre-computed viseme data from [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync), a popular offline tool that analyzes audio files and outputs timed viseme sequences. The [Wawa Sensei tutorial](https://www.youtube.com/watch?v=ABzuHGCUvME) demonstrates this approach with React Three Fiber.

**How it works:**
1. Pre-process the audio file through Rhubarb Lip Sync (CLI tool) to generate a JSON file containing viseme IDs with timestamps
2. Load the JSON alongside the audio in the browser
3. During playback, look up the current audio time in the JSON to find the active viseme
4. Apply the corresponding morph target values

**Result:** ❌ Not suitable for our use case. Rhubarb requires **offline pre-processing** of each audio file — it cannot work in real-time with dynamically generated TTS audio. Every time the user types new text, we would need to send the audio to a server running Rhubarb, wait for processing, then download the viseme JSON. This adds unacceptable latency and server-side complexity. Additionally, Rhubarb is a native C++ binary, not a JavaScript library, making browser-only deployment impossible.

**References:**
- [Rhubarb Lip Sync — GitHub](https://github.com/DanielSWolf/rhubarb-lip-sync)
- [Wawa Sensei Lip-Sync Tutorial — YouTube](https://www.youtube.com/watch?v=ABzuHGCUvME)
- [Wawa Sensei R3F Lip-Sync Code — GitHub](https://github.com/wass08/r3f-virtual-girlfriend-frontend)

---

### 3.3 Approach 3 — Oculus Lipsync / Meta Lipsync (WASM)

**Concept:** Use Meta's (formerly Oculus) official lip-sync SDK which performs real-time audio-to-viseme conversion using a trained ML model. Available as a WebAssembly module for browser use.

**How it works:**
1. Load the Oculus Lipsync WASM module
2. Feed PCM audio samples into the processor in real-time
3. The ML model outputs 15 Oculus viseme weights (sil, PP, FF, TH, DD, kk, CH, SS, nn, RR, aa, E, I, O, U) per audio frame
4. Apply weights directly to morph targets

**Result:** ⚠️ Promising but impractical. The SDK is designed for Unity/Unreal and the WASM port is unofficial and poorly maintained. The binary is large (~2MB), documentation is sparse, and integration with React Three Fiber requires significant custom bridging code. The viseme output quality is good when it works, but the engineering overhead is too high for a web-first project.

**References:**
- [Oculus Lipsync SDK — Meta Developer](https://developer.oculus.com/documentation/native/audio-ovrlipsync-native/)
- [Oculus Lipsync WASM Port — GitHub](https://github.com/nicklassundin/oculus-lip-sync-js)
- [Oculus Viseme Reference](https://developer.oculus.com/documentation/unity/audio-ovrlipsync-viseme-reference/)

---

### 3.4 Approach 4 — Azure Viseme Events (Speech SDK)

**Concept:** Microsoft Azure Speech SDK can emit real-time viseme events during TTS synthesis. Each event contains a viseme ID and timestamp, providing server-side phoneme analysis synced to the generated audio.

**How it works:**
1. Use Azure Speech SDK's `SpeechSynthesizer` with `visemeReceived` event
2. As the TTS audio is synthesized, Azure emits viseme events with IDs (0–21) and audio offsets
3. Collect all viseme events, then during playback look up the active viseme by audio time
4. Map Azure viseme IDs to morph target values

**Result:** ⚠️ Good quality but vendor-locked. The viseme data is accurate since Azure performs proper phoneme analysis server-side. However, this ties the entire lip-sync pipeline to Azure's TTS service. If we switch TTS providers (e.g., to Sarvam AI for Indian languages, or Google Cloud TTS), we lose viseme data entirely. Not suitable for a multi-provider architecture.

**References:**
- [Azure Speech SDK — Viseme Events](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme)
- [Azure Viseme ID Reference](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme?tabs=visemeid)
- [Azure Speech SDK for JavaScript — npm](https://www.npmjs.com/package/microsoft-cognitiveservices-speech-sdk)

---

### 3.5 Approach 5 — TalkingHead Text-to-Viseme (Linguistic Rules) ✅ Selected

**Concept:** Use the lip-sync engine from [TalkingHead](https://github.com/met4citizen/TalkingHead), an open-source 3D avatar library. Instead of analyzing audio, it converts the **known text** into viseme sequences using linguistic letter-to-sound rules, then scales the timing to match the audio duration.

**How it works:**
1. Import only the `LipsyncEn` module from the `@met4citizen/talkinghead` package — no 3D scene, no animations, just the text-to-viseme converter
2. When the user submits text for TTS, pass the same text to `LipsyncEn.wordsToVisemes()`
3. The engine applies ~200 regex-based rules (derived from the 1976 NRL research paper "Automatic Translation of English Text to Phonetics") to convert English letters → Oculus viseme IDs with relative timing
4. Scale the relative timing to match the actual TTS audio duration
5. During playback, use `audio.currentTime` to look up the active viseme from the pre-computed timeline
6. Map the viseme to morph target values and apply with lerp smoothing

**Key advantage:** This approach is **TTS-provider agnostic**. The viseme timeline is generated from text alone, so it works identically whether the audio comes from Azure, Sarvam AI, Google Cloud, or any other TTS provider. No server-side processing, no WASM binaries, no vendor lock-in.

**Code reference:** Current `useLipSync.js` — `textToVisemeTimeline()` function.

**Result:** ✅ Best approach. Accurate mouth shapes that match the spoken words, zero server dependency, works with any TTS provider, and runs entirely in the browser with minimal bundle size (~15KB for the lipsync module).

**References:**
- [TalkingHead — GitHub](https://github.com/met4citizen/TalkingHead)
- [NRL Report 7948 — Letter-to-Sound Rules (1976 PDF)](https://apps.dtic.mil/sti/pdfs/ADA021929.pdf)
- [Oculus Viseme Reference](https://developer.oculus.com/documentation/unity/audio-ovrlipsync-viseme-reference/)


---

## 4. Comparison Summary

| Approach | Accuracy | Real-Time | TTS Agnostic | Multilingual | Browser-Only | Selected |
|---|---|---|---|---|---|---|
| FFT Frequency Analysis | Low | ✅ | ✅ | ✅ | ✅ | ❌ |
| Wawa Sensei / Rhubarb | High | ❌ | ❌ | ❌ | ❌ | ❌ |
| Oculus Lipsync WASM | High | ✅ | ✅ | ✅ | ⚠️ | ❌ |
| Azure Viseme Events | High | ✅ | ❌ | ✅ | ✅ | ❌ |
| TalkingHead Text-to-Viseme | Good | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 5. Architecture — Final Implementation

```
User types text
       │
       ▼
┌──────────────┐     ┌─────────────────────┐
│  TTS API     │     │  LipsyncEn Engine   │
│  (any provider)│     │  (text → visemes)   │
│              │     │                     │
│  text → audio│     │  text → timeline    │
└──────┬───────┘     └──────────┬──────────┘
       │                        │
       ▼                        ▼
┌──────────────┐     ┌─────────────────────┐
│  Audio       │     │  Viseme Timeline    │
│  Playback    │────▶│  Lookup by time     │
│  (HTML5)     │     │                     │
└──────────────┘     └──────────┬──────────┘
                                │
                                ▼
                     ┌─────────────────────┐
                     │  Morph Target       │
                     │  Application        │
                     │  (jawOpen, etc.)    │
                     │  with lerp smoothing│
                     └──────────┬──────────┘
                                │
                                ▼
                     ┌─────────────────────┐
                     │  3D Avatar (R3F)    │
                     │  GLB with ARKit     │
                     │  blend shapes       │
                     └─────────────────────┘
```

---

## 6. Morph Target Mapping

The 15 Oculus viseme IDs are mapped to 3 ARKit blend shapes on our model:

| Viseme | Sound | jawOpen | mouthFunnel | mouthSmileLeft |
|---|---|---|---|---|
| sil | silence | 0.0 | 0.0 | 0.0 |
| PP | P, B, M | 0.0 | 0.8 | 0.0 |
| FF | F, V | 0.2 | 0.0 | 0.0 |
| TH | TH | 0.3 | 0.0 | 0.0 |
| DD | D, T | 0.3 | 0.0 | 0.0 |
| kk | K, G | 0.3 | 0.0 | 0.0 |
| CH | CH, J, SH | 0.3 | 0.0 | 0.3 |
| SS | S, Z | 0.1 | 0.0 | 0.4 |
| nn | N, L | 0.2 | 0.0 | 0.0 |
| RR | R | 0.2 | 0.3 | 0.0 |
| aa | "ah" | 0.5 | 0.0 | 0.0 |
| E | "eh" | 0.1 | 0.0 | 0.4 |
| I | "ee" | 0.2 | 0.0 | 0.4 |
| O | "oh" | 0.4 | 0.7 | 0.0 |
| U | "oo" | 0.2 | 0.8 | 0.0 |

---

## 7. Key Files

| File | Purpose |
|---|---|
| `useLipSync.js` | Core lip-sync hook — builds viseme timeline from text, syncs to audio playback, drives morph targets |

| `useMorphTargets.js` | Applies morph target values to all meshes in the 3D scene every frame |
| `AnimatedModel.jsx` | Loads GLB model, manages idle/talk animations, connects morph targets |
| `App.jsx` | Main component — TTS API call, audio playback, UI |

---

## 8. Additional References

### Lip-Sync Libraries & Tools
- [TalkingHead — GitHub](https://github.com/met4citizen/TalkingHead) — Selected engine
- [Rhubarb Lip Sync — GitHub](https://github.com/DanielSWolf/rhubarb-lip-sync) — Offline audio-to-viseme
- [Oculus Lipsync SDK — Meta](https://developer.oculus.com/documentation/native/audio-ovrlipsync-native/)
- [Wawa Sensei R3F Tutorial — GitHub](https://github.com/wass08/r3f-virtual-girlfriend-frontend)
- [NVIDIA Audio2Face](https://www.nvidia.com/en-us/omniverse/apps/audio2face/) — GPU-based, not browser-compatible
- [Wav2Lip — GitHub](https://github.com/Rudrabha/Wav2Lip) — Video-based, not 3D
- [SadTalker — GitHub](https://github.com/OpenTalker/SadTalker) — Video-based, not 3D

### 3D Avatar & Rendering
- [React Three Fiber — GitHub](https://github.com/pmndrs/react-three-fiber)
- [Three.js — GitHub](https://github.com/mrdoob/three.js)
- [Ready Player Me](https://readyplayer.me/) — Avatar creation with ARKit blend shapes
- [ARKit Blend Shape Reference — Apple](https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation)

### TTS Providers Tested
- [Azure Neural TTS](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech)
- [Sarvam AI TTS](https://www.sarvam.ai/) — Indian language support
- [Google Cloud TTS](https://cloud.google.com/text-to-speech)

### Research Papers
- [NRL Report 7948 — Automatic Translation of English Text to Phonetics (1976)](https://apps.dtic.mil/sti/pdfs/ADA021929.pdf) — Foundation for TalkingHead's letter-to-sound rules
- [Oculus Viseme Reference](https://developer.oculus.com/documentation/unity/audio-ovrlipsync-viseme-reference/) — The 15 viseme standard used in our mapping

---

## 9. Conclusion

After evaluating five different approaches to 3D lip-sync, the **TalkingHead text-to-viseme** method was selected as the best fit for our requirements. It provides accurate, text-aware mouth movements without any server-side processing, works with any TTS provider, supports multilingual input through phonetic transliteration, and runs entirely in the browser. The frequency-based approach was too inaccurate, Rhubarb required offline processing, Oculus WASM was too heavy, and Azure visemes created vendor lock-in. The selected approach strikes the optimal balance between accuracy, performance, flexibility, and maintainability.
