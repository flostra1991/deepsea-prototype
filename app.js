const sampleInput = document.getElementById("sampleInput");
const playButton = document.getElementById("playButton");
const stopButton = document.getElementById("stopButton");
const depthSlider = document.getElementById("depthSlider");
const moonSlider = document.getElementById("moonSlider");
const stage = document.querySelector(".stage");
const sampleName = document.getElementById("sampleName");
const moonValue = document.getElementById("moonValue");
const depthValue = document.getElementById("depthValue");
const textureValue = document.getElementById("textureValue");
const statusText = document.getElementById("statusText");

const state = {
  audioContext: null,
  audioBuffer: null,
  currentSource: null,
  noiseSource: null,
  loopDuration: 0,
  estimatedTempo: 120,
  nodes: null,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function setStatus(message) {
  statusText.textContent = message;
}

function ensureAudio() {
  if (!state.audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    state.audioContext = new AudioContextClass();

    const inputGain = state.audioContext.createGain();
    const lowpass = state.audioContext.createBiquadFilter();
    const toneFilter = state.audioContext.createBiquadFilter();
    const wetGain = state.audioContext.createGain();
    const dryGain = state.audioContext.createGain();
    const convolver = state.audioContext.createConvolver();
    const textureSend = state.audioContext.createGain();
    const textureBandpass = state.audioContext.createBiquadFilter();
    const textureHighpass = state.audioContext.createBiquadFilter();
    const textureDelay = state.audioContext.createDelay(0.5);
    const textureFeedback = state.audioContext.createGain();
    const textureMix = state.audioContext.createGain();
    const phaseMix = state.audioContext.createGain();
    const allpassA = state.audioContext.createBiquadFilter();
    const allpassB = state.audioContext.createBiquadFilter();
    const allpassC = state.audioContext.createBiquadFilter();
    const shimmerDrive = state.audioContext.createWaveShaper();
    const shimmerTone = state.audioContext.createBiquadFilter();
    const waveNoiseGain = state.audioContext.createGain();
    const waveNoiseRhythm = state.audioContext.createGain();
    const waveNoiseBandpass = state.audioContext.createBiquadFilter();
    const waveNoiseHighpass = state.audioContext.createBiquadFilter();
    const wavePulseOsc = state.audioContext.createOscillator();
    const wavePulseDepth = state.audioContext.createGain();
    const wavePulseBase = state.audioContext.createConstantSource();
    const waveSwellOsc = state.audioContext.createOscillator();
    const waveSwellDepth = state.audioContext.createGain();
    const outputGain = state.audioContext.createGain();
    const stereoPanner = typeof state.audioContext.createStereoPanner === "function"
      ? state.audioContext.createStereoPanner()
      : null;
    const lfo = state.audioContext.createOscillator();
    const lfoToFilter = state.audioContext.createGain();
    const lfoToPan = state.audioContext.createGain();
    const lfoToTextureFilter = state.audioContext.createGain();
    const lfoToDelay = state.audioContext.createGain();
    const lfoToAllpass = state.audioContext.createGain();

    lowpass.type = "lowpass";
    toneFilter.type = "peaking";
    toneFilter.Q.value = 1.7;
    textureBandpass.type = "bandpass";
    textureBandpass.Q.value = 1.4;
    textureHighpass.type = "highpass";
    allpassA.type = "allpass";
    allpassB.type = "allpass";
    allpassC.type = "allpass";
    shimmerTone.type = "highshelf";
    shimmerTone.frequency.value = 2600;
    shimmerDrive.curve = createDriveCurve(70);
    shimmerDrive.oversample = "4x";
    waveNoiseBandpass.type = "bandpass";
    waveNoiseBandpass.Q.value = 0.7;
    waveNoiseHighpass.type = "highpass";
    wavePulseOsc.type = "triangle";
    waveSwellOsc.type = "sine";
    wavePulseBase.offset.value = 0.15;
    convolver.buffer = createImpulseResponse(state.audioContext, 2.4, 3.1);

    inputGain.connect(lowpass);
    lowpass.connect(toneFilter);
    toneFilter.connect(dryGain);
    toneFilter.connect(wetGain);
    toneFilter.connect(textureSend);
    toneFilter.connect(allpassA);
    wetGain.connect(convolver);
    textureSend.connect(textureBandpass);
    textureBandpass.connect(textureHighpass);
    textureHighpass.connect(textureDelay);
    textureDelay.connect(textureFeedback);
    textureFeedback.connect(textureDelay);
    textureDelay.connect(textureMix);
    allpassA.connect(allpassB);
    allpassB.connect(allpassC);
    allpassC.connect(shimmerDrive);
    shimmerDrive.connect(shimmerTone);
    shimmerTone.connect(phaseMix);
    dryGain.connect(outputGain);
    convolver.connect(outputGain);
    textureMix.connect(outputGain);
    phaseMix.connect(outputGain);
    waveNoiseBandpass.connect(waveNoiseHighpass);
    waveNoiseHighpass.connect(waveNoiseRhythm);
    waveNoiseRhythm.connect(waveNoiseGain);
    waveNoiseGain.connect(outputGain);

    if (stereoPanner) {
      outputGain.connect(stereoPanner);
      stereoPanner.connect(state.audioContext.destination);
      lfo.connect(lfoToPan);
      lfoToPan.connect(stereoPanner.pan);
    } else {
      outputGain.connect(state.audioContext.destination);
    }

    lfo.type = "sine";
    lfo.connect(lfoToFilter);
    lfo.connect(lfoToTextureFilter);
    lfo.connect(lfoToDelay);
    lfo.connect(lfoToAllpass);
    lfoToFilter.connect(toneFilter.frequency);
    lfoToTextureFilter.connect(textureBandpass.frequency);
    lfoToDelay.connect(textureDelay.delayTime);
    lfoToAllpass.connect(allpassA.frequency);
    lfoToAllpass.connect(allpassB.frequency);
    lfoToAllpass.connect(allpassC.frequency);
    lfo.start();
    wavePulseOsc.connect(wavePulseDepth);
    wavePulseDepth.connect(waveNoiseRhythm.gain);
    wavePulseBase.connect(waveNoiseRhythm.gain);
    waveSwellOsc.connect(waveSwellDepth);
    waveSwellDepth.connect(waveNoiseBandpass.frequency);
    wavePulseOsc.start();
    wavePulseBase.start();
    waveSwellOsc.start();

    startNoiseSource(waveNoiseBandpass);
    state.nodes = {
      inputGain,
      lowpass,
      toneFilter,
      wetGain,
      dryGain,
      textureSend,
      textureBandpass,
      textureHighpass,
      textureDelay,
      textureFeedback,
      textureMix,
      phaseMix,
      allpassA,
      allpassB,
      allpassC,
      shimmerDrive,
      shimmerTone,
      waveNoiseGain,
      waveNoiseRhythm,
      waveNoiseBandpass,
      waveNoiseHighpass,
      wavePulseOsc,
      wavePulseDepth,
      wavePulseBase,
      waveSwellOsc,
      waveSwellDepth,
      outputGain,
      stereoPanner,
      lfo,
      lfoToFilter,
      lfoToPan,
      lfoToTextureFilter,
      lfoToDelay,
      lfoToAllpass,
    };
  }

  if (state.audioContext.state === "suspended") {
    return state.audioContext.resume();
  }

  return Promise.resolve();
}

function createDriveCurve(amount) {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const drive = Math.max(amount, 1);

  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + drive) * x * 20 * (Math.PI / 180)) / (Math.PI + drive * Math.abs(x));
  }

  return curve;
}

function estimateTempoFromLoop(durationSeconds) {
  const barOptions = [1, 2, 4, 8, 16];
  let best = { bpm: 120, score: Number.POSITIVE_INFINITY };

  for (const bars of barOptions) {
    const bpm = (240 * bars) / durationSeconds;
    const inRange = bpm >= 70 && bpm <= 170;
    const score = (inRange ? 0 : 1000) + Math.abs(bpm - 118);

    if (score < best.score) {
      best = { bpm, score };
    }
  }

  return clamp(best.bpm, 70, 170);
}

function createImpulseResponse(context, seconds, decay) {
  const length = Math.floor(context.sampleRate * seconds);
  const impulse = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const t = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * t;
    }
  }

  return impulse;
}

function createNoiseBuffer(context, seconds) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  return buffer;
}

function startNoiseSource(destination) {
  const noise = state.audioContext.createBufferSource();
  noise.buffer = createNoiseBuffer(state.audioContext, 2.0);
  noise.loop = true;
  noise.connect(destination);
  noise.start();
  state.noiseSource = noise;
}

function updateReadouts() {
  depthValue.textContent = `Depth ${Number(depthSlider.value).toFixed(0)}`;
  moonValue.textContent = `Moon ${Number(moonSlider.value).toFixed(2)}`;
}

function updateVisuals(depth, moon) {
  const waveSize = 1 + moon * 1.9;
  const waveOpacity = 0.12 + moon * 0.34;
  const waveLift = 6 + moon * 34;
  const moonX = 12 + moon * 68;
  stage.style.setProperty("--depth-dim", depth.toFixed(3));
  stage.style.setProperty("--wave-size", waveSize.toFixed(3));
  stage.style.setProperty("--wave-opacity", waveOpacity.toFixed(3));
  stage.style.setProperty("--wave-lift", `${waveLift.toFixed(1)}px`);
  stage.style.setProperty("--moon-x", `${moonX}%`);
}

function updateSound() {
  updateReadouts();

  const depth = clamp(Number(depthSlider.value), 0, 100) / 100;
  const moon = clamp(Number(moonSlider.value), 0, 1);
  updateVisuals(depth, moon);

  if (!state.nodes || !state.audioContext) {
    return;
  }

  const now = state.audioContext.currentTime;
  const loopDuration = state.loopDuration > 0 ? state.loopDuration : 4;
  const beatHz = state.estimatedTempo / 60;
  const syncedCycle = Math.max(loopDuration / (1 + moon * 5), 0.18);

  const cutoff = 650 + Math.pow(1 - depth, 2.2) * 17350;
  const wetMix = 0.06 + depth * 0.48;
  const dryMix = 1 - depth * 0.4;
  const outputTrim = 1 - depth * 0.2;
  const toneFrequency = 240 + moon * 2600;
  const toneGain = -5 + moon * 12 - depth * 4;
  const lfoRate = 1 / syncedCycle;
  const lfoAmount = 40 + moon * 380 + depth * 110;
  const panAmount = 0.04 + moon * 0.45;
  const textureCenter = 380 + moon * 3000;
  const textureHighpass = 160 + moon * 1500;
  const textureSend = 0.015 + moon * 0.34 + depth * 0.08;
  const textureMix = 0.01 + moon * 0.32;
  const textureFeedback = 0.14 + moon * 0.62;
  const textureDelayTime = 0.016 + moon * 0.09;
  const textureDelayMod = 0.001 + moon * 0.014;
  const textureFilterMod = 90 + moon * 1500;
  const phaseBase = 420 + moon * 1400;
  const phaseMod = 110 + moon * 1800;
  const phaseMix = 0.008 + moon * 0.12;
  const shimmerGain = -6 + moon * 5;
  const waveNoiseLevel = 0.0001 + Math.pow(moon, 2.1) * 0.05 + depth * 0.006;
  const waveNoiseBand = 320 + moon * 1500;
  const waveNoiseHigh = 120 + depth * 420;
  const wavePulseRate = beatHz * 0.5;
  const wavePulseDepth = 0.05 + Math.pow(moon, 1.7) * 0.7;
  const wavePulseBase = 0.06 + Math.pow(moon, 1.5) * 0.28;
  const waveSwellRate = beatHz * 0.125;
  const waveSwellDepth = 80 + Math.pow(moon, 1.6) * 900;

  state.nodes.lowpass.frequency.setTargetAtTime(cutoff, now, 0.08);
  state.nodes.lowpass.Q.setTargetAtTime(0.25 + depth * 0.8, now, 0.08);
  state.nodes.toneFilter.frequency.setTargetAtTime(toneFrequency, now, 0.1);
  state.nodes.toneFilter.gain.setTargetAtTime(toneGain, now, 0.1);
  state.nodes.wetGain.gain.setTargetAtTime(wetMix, now, 0.12);
  state.nodes.dryGain.gain.setTargetAtTime(dryMix, now, 0.12);
  state.nodes.textureSend.gain.setTargetAtTime(textureSend, now, 0.12);
  state.nodes.textureBandpass.frequency.setTargetAtTime(textureCenter, now, 0.12);
  state.nodes.textureHighpass.frequency.setTargetAtTime(textureHighpass, now, 0.12);
  state.nodes.textureDelay.delayTime.setTargetAtTime(textureDelayTime, now, 0.12);
  state.nodes.textureFeedback.gain.setTargetAtTime(textureFeedback, now, 0.12);
  state.nodes.textureMix.gain.setTargetAtTime(textureMix, now, 0.12);
  state.nodes.phaseMix.gain.setTargetAtTime(phaseMix, now, 0.12);
  state.nodes.allpassA.frequency.setTargetAtTime(phaseBase, now, 0.12);
  state.nodes.allpassB.frequency.setTargetAtTime(phaseBase * 1.45, now, 0.12);
  state.nodes.allpassC.frequency.setTargetAtTime(phaseBase * 2.1, now, 0.12);
  state.nodes.shimmerTone.gain.setTargetAtTime(shimmerGain, now, 0.12);
  state.nodes.waveNoiseGain.gain.setTargetAtTime(waveNoiseLevel, now, 0.18);
  state.nodes.waveNoiseRhythm.gain.setTargetAtTime(wavePulseBase, now, 0.18);
  state.nodes.waveNoiseBandpass.frequency.setTargetAtTime(waveNoiseBand, now, 0.18);
  state.nodes.waveNoiseHighpass.frequency.setTargetAtTime(waveNoiseHigh, now, 0.18);
  state.nodes.wavePulseOsc.frequency.setTargetAtTime(wavePulseRate, now, 0.18);
  state.nodes.wavePulseDepth.gain.setTargetAtTime(wavePulseDepth, now, 0.18);
  state.nodes.wavePulseBase.offset.setTargetAtTime(wavePulseBase, now, 0.18);
  state.nodes.waveSwellOsc.frequency.setTargetAtTime(waveSwellRate, now, 0.2);
  state.nodes.waveSwellDepth.gain.setTargetAtTime(waveSwellDepth, now, 0.2);
  state.nodes.outputGain.gain.setTargetAtTime(outputTrim, now, 0.12);
  state.nodes.lfo.frequency.setTargetAtTime(lfoRate, now, 0.12);
  state.nodes.lfoToFilter.gain.setTargetAtTime(lfoAmount, now, 0.12);
  state.nodes.lfoToTextureFilter.gain.setTargetAtTime(textureFilterMod, now, 0.12);
  state.nodes.lfoToDelay.gain.setTargetAtTime(textureDelayMod, now, 0.12);
  state.nodes.lfoToAllpass.gain.setTargetAtTime(phaseMod, now, 0.12);

  if (state.nodes.stereoPanner) {
    state.nodes.lfoToPan.gain.setTargetAtTime(panAmount, now, 0.12);
  }

  const textureLabel =
    moon < 0.2 ? "Quiet tide" :
    moon < 0.45 ? "Moonlit drift" :
    moon < 0.72 ? "Tidal shimmer" :
    "Lunar current";
  textureValue.textContent = textureLabel;
}

async function decodeSelectedFile() {
  const [file] = sampleInput.files;
  if (!file) {
    return;
  }

  await ensureAudio();
  const arrayBuffer = await file.arrayBuffer();
  const decoded = await state.audioContext.decodeAudioData(arrayBuffer.slice(0));

  state.audioBuffer = decoded;
  state.loopDuration = decoded.duration;
  state.estimatedTempo = estimateTempoFromLoop(decoded.duration);
  sampleName.textContent = file.name;
  setStatus("Sample ready");
  updateSound();
}

function stopCurrentSource() {
  if (!state.currentSource) {
    return;
  }

  try {
    state.currentSource.stop();
  } catch (error) {
    console.error(error);
  }

  state.currentSource.disconnect();
  state.currentSource = null;
}

function startCurrentSource() {
  stopCurrentSource();

  if (!state.audioBuffer || !state.nodes) {
    return;
  }

  const source = state.audioContext.createBufferSource();
  source.buffer = state.audioBuffer;
  source.loop = true;
  source.connect(state.nodes.inputGain);
  source.start(0);
  state.currentSource = source;
}

sampleInput.addEventListener("change", () => {
  decodeSelectedFile().catch((error) => {
    console.error(error);
    setStatus("Could not load file");
  });
});

depthSlider.addEventListener("input", updateSound);
moonSlider.addEventListener("input", updateSound);

playButton.addEventListener("click", async () => {
  if (!state.audioBuffer) {
    setStatus("Load a sample first");
    return;
  }

  try {
    await ensureAudio();
    updateSound();
    startCurrentSource();
    setStatus("Playing");
  } catch (error) {
    console.error(error);
    setStatus("Playback failed");
  }
});

stopButton.addEventListener("click", () => {
  stopCurrentSource();
  setStatus(state.audioBuffer ? "Stopped" : "Load a sample");
});

updateReadouts();
