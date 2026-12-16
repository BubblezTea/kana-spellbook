(function () {
  let audioCtx = null;
  let soundEnabled = true;
  let voiceEnabled = true;
  let cachedJpVoice = null;
  let activeVoiceSource = null;
  const decodedBufferCache = new Map();

  function ensureCtx() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function loadJapaneseVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    cachedJpVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ja')) || null;
  }

  if ('speechSynthesis' in window) {
    loadJapaneseVoice();
    window.speechSynthesis.onvoiceschanged = loadJapaneseVoice;
  }

  function base64ToArrayBuffer(base64) {
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function playDecodedVoiceBuffer(audioBuffer) {
    const ctx = ensureCtx();
    if (!ctx || !audioBuffer) return;
    if (activeVoiceSource) {
      try {
        activeVoiceSource.stop();
      } catch (err) {
        void err;
      }
      activeVoiceSource = null;
    }
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    const gain = ctx.createGain();
    gain.gain.value = 0.95;
    src.connect(gain);
    gain.connect(ctx.destination);
    activeVoiceSource = src;
    src.onended = () => {
      if (activeVoiceSource === src) activeVoiceSource = null;
    };
    src.start(0);
  }

  function fallbackPhoneticSpeech(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      if (cachedJpVoice) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        u.voice = cachedJpVoice;
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
        return;
      }
      const jData = window.japaneseData;
      const rom = jData
        ? Array.from(text).map((ch) => jData.romajiLookup[ch] || ch).join(' ')
        : text;
      const utter = new SpeechSynthesisUtterance(rom);
      utter.rate = 0.88;
      window.speechSynthesis.speak(utter);
    } catch (err) {
      void err;
    }
  }

  async function speakJapanese(text) {
    if (!voiceEnabled || !text) return false;
    const clean = String(text).trim();
    if (!clean) return false;

    const ctx = ensureCtx();
    if (ctx && decodedBufferCache.has(clean)) {
      playDecodedVoiceBuffer(decodedBufferCache.get(clean));
      return true;
    }

    if (ctx && window.desktopApi && window.desktopApi.fetchJapaneseSpeech) {
      try {
        const b64 = await window.desktopApi.fetchJapaneseSpeech(clean);
        if (b64) {
          const arrBuf = base64ToArrayBuffer(b64);
          const decoded = await ctx.decodeAudioData(arrBuf);
          decodedBufferCache.set(clean, decoded);
          if (voiceEnabled) {
            playDecodedVoiceBuffer(decoded);
          }
          return true;
        }
      } catch (err) {
        void err;
      }
    }

    fallbackPhoneticSpeech(clean);
    return false;
  }

  function playTone(freq, type, duration, gainPeak, freqEnd) {
    if (!soundEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.13, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration, filterType, filterFreq, gainVal) {
    if (!soundEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.value = filterFreq || 1000;
    const gain = ctx.createGain();
    gain.gain.value = gainVal || 0.12;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  function playBrushStart() {
    playNoiseBurst(0.055, 'bandpass', 950, 0.07);
  }

  function playRuneLock(stepIndex) {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = pentatonic[stepIndex % pentatonic.length];
    playTone(140, 'triangle', 0.11, 0.18, 65);
    playTone(base, 'triangle', 0.22, 0.14, base * 1.02);
    setTimeout(() => playTone(base * 1.5, 'sine', 0.24, 0.09), 40);
  }

  function playKanaImpact(impactType, isFinisher) {
    const boost = isFinisher ? 1.25 : 1.0;
    if (impactType === 'slash') {
      playNoiseBurst(0.14, 'highpass', 2200, 0.16 * boost);
      playTone(1480, 'sawtooth', 0.16, 0.11 * boost, 420);
      playTone(2350, 'sine', 0.22, 0.08 * boost, 1880);
    } else if (impactType === 'crush') {
      playNoiseBurst(0.24, 'lowpass', 340, 0.26 * boost);
      playTone(135, 'sawtooth', 0.34, 0.22 * boost, 32);
      playTone(78, 'sine', 0.38, 0.24 * boost, 26);
    } else if (impactType === 'ensoNova') {
      playTone(360, 'sine', 0.12, 0.12 * boost, 1080);
      setTimeout(() => {
        playNoiseBurst(0.18, 'bandpass', 1600, 0.15 * boost);
        playTone(1046.5, 'triangle', 0.32, 0.13 * boost, 523.25);
        playTone(1567.98, 'sine', 0.36, 0.1 * boost);
      }, 65);
    } else if (impactType === 'galeFlurry') {
      playNoiseBurst(0.19, 'bandpass', 1350, 0.14 * boost);
      playTone(587.33, 'triangle', 0.15, 0.11 * boost, 880);
      setTimeout(() => playTone(880, 'triangle', 0.18, 0.11 * boost, 1174.66), 55);
    } else {
      playTone(261.63, 'triangle', 0.32, 0.15 * boost, 130.81);
      playTone(523.25, 'sine', 0.34, 0.13 * boost);
      setTimeout(() => playTone(783.99, 'sine', 0.36, 0.11 * boost), 45);
    }
  }

  function playSpellCast(element, isCrit) {
    playKanaImpact(element === 'flame' ? 'slash' : element === 'tide' ? 'arcanePillar' : 'galeFlurry', isCrit);
  }

  function playEnemyHit() {
    playNoiseBurst(0.16, 'lowpass', 420, 0.2);
    playTone(140, 'sawtooth', 0.24, 0.17, 48);
  }

  function playCardSelect() {
    playTone(480, 'triangle', 0.075, 0.07, 620);
  }

  function playCardHover() {
    playTone(680, 'sine', 0.04, 0.025, 740);
  }

  function playMiss() {
    playTone(210, 'sawtooth', 0.18, 0.09, 140);
  }

  function playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, 'triangle', 0.36, 0.13), idx * 90);
    });
  }

  window.audioEngine = {
    speakJapanese,
    playBrushStart,
    playRuneLock,
    playKanaImpact,
    playSpellCast,
    playEnemyHit,
    playCardSelect,
    playCardHover,
    playMiss,
    playVictory,
    setSoundEnabled: (val) => { soundEnabled = Boolean(val); },
    setVoiceEnabled: (val) => { voiceEnabled = Boolean(val); },
    isSoundEnabled: () => soundEnabled,
    isVoiceEnabled: () => voiceEnabled
  };
})();
