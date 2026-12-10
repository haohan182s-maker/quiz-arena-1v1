(function initAudioSystem() {
  const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
  let sharedAudioCtx = null;
  let audioUserUnlocked = false;

  function getUnlockedAudioContext() {
    if (!AudioCtxClass || !audioUserUnlocked) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtxClass();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  const sfx = (() => {
    let muted = false;

    function ensureCtx() {
      if (muted || !audioUserUnlocked) return null;
      const c = getUnlockedAudioContext();
      if (!c || c.state !== "running") return null;
      return c;
    }

    function envTone({
      freq = 440,
      endFreq = null,
      duration = 0.16,
      type = "triangle",
      gainPeak = 0.14,
      delay = 0
    }) {
      const c = ensureCtx();
      if (!c) return;

      const start = c.currentTime + delay;
      const stop = start + duration;

      const osc = c.createOscillator();
      const gain = c.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, stop);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.015, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      gain.connect(c.destination);

      osc.start(start);
      osc.stop(stop + 0.02);
    }

    function noiseBurst({ duration = 0.12, gainPeak = 0.09, filterFreq = 1400, delay = 0 }) {
      const c = ensureCtx();
      if (!c) return;

      const sampleCount = Math.max(1, Math.floor(c.sampleRate * duration));
      const buffer = c.createBuffer(1, sampleCount, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }

      const src = c.createBufferSource();
      src.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq, c.currentTime + delay);
      filter.Q.value = 1.4;

      const gain = c.createGain();
      const start = c.currentTime + delay;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);

      src.start(start);
      src.stop(start + duration + 0.02);
    }

    function hit(charId = "") {
      const pitchMap = {
        nobita: 1.05,
        doraemon: 1.1,
        meliodas: 0.9,
        aizen: 1.15,
        luffy: 0.85,
        goku: 0.96,
        beerus: 0.8,
        saitama: 0.7
      };
      const p = pitchMap[charId] || 1;

      envTone({ freq: 155 * p, endFreq: 38, duration: 0.18, type: "sine", gainPeak: 2.5 });
      envTone({ freq: 230 * p, endFreq: 64 * p, duration: 0.15, type: "triangle", gainPeak: 2.5 });
      noiseBurst({ duration: 0.12, gainPeak: 2.5, filterFreq: 1850 * p });
    }

    function crit(charId = "") {
      const p = charId === "saitama" || charId === "beerus" ? 0.85 : 1.05;
      noiseBurst({ duration: 0.18, gainPeak: 0.14, filterFreq: 2200 * p });
      envTone({ freq: 190 * p, endFreq: 48 * p, duration: 0.24, type: "sawtooth", gainPeak: 3 });
      envTone({ freq: 520 * p, endFreq: 980 * p, duration: 0.14, type: "square", gainPeak: 3, delay: 0.04 });
      envTone({ freq: 784, endFreq: 1046.5, duration: 0.16, type: "triangle", gainPeak: 3, delay: 0.09 });
    }

    function heal() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        envTone({
          freq: n,
          endFreq: n * 1.02,
          duration: 0.12,
          type: "sine",
          gainPeak: 2.5,
          delay: idx * 0.055
        });
      });
    }

    function hurt() {
      envTone({ freq: 210, endFreq: 68, duration: 0.2, type: "sawtooth", gainPeak: 3.0 });
      envTone({ freq: 145, endFreq: 55, duration: 0.18, type: "triangle", gainPeak: 3.0, delay: 0.06 });
    }

    function end(won = true) {
      if (won) {
        const fanfare = [523.25, 659.25, 783.99, 1046.5];
        fanfare.forEach((n, i) => {
          envTone({
            freq: n,
            endFreq: n,
            duration: i === fanfare.length - 1 ? 0.32 : 0.13,
            type: "triangle",
            gainPeak: 0.13,
            delay: i * 0.1
          });
        });
      } else {
        const down = [392.0, 349.23, 311.13, 261.63];
        down.forEach((n, i) => {
          envTone({
            freq: n,
            endFreq: n * 0.94,
            duration: 0.18,
            type: "sawtooth",
            gainPeak: 0.1,
            delay: i * 0.13
          });
        });
      }
    }

    function setMuted(v) {
      muted = Boolean(v);
    }

    function isMuted() {
      return muted;
    }

    return { hit, crit, heal, hurt, end, setMuted, isMuted };
  })();

  const bgm = (() => {
    const TRACK_LIST = [
      "./assets/audio/bgm-battle.mp3"
      // Thêm bài khác cùng thư mục assets/audio:
      // "./assets/audio/ten-bai-nhac-2.mp3",
      // "./assets/audio/ten-bai-nhac-3.mp3"
    ];

    let audio = null;
    let enabled = true;
    let shouldPlay = false;
    let volume = 0.18;
    let lastIndex = -1;

    function pickRandomTrack() {
      if (!TRACK_LIST.length) return "";
      if (TRACK_LIST.length === 1) return TRACK_LIST[0];

      let idx = Math.floor(Math.random() * TRACK_LIST.length);
      if (idx === lastIndex) {
        idx = (idx + 1) % TRACK_LIST.length;
      }
      lastIndex = idx;
      return TRACK_LIST[idx];
    }

    function ensureAudio() {
      if (!audio) {
        audio = new Audio();
        audio.loop = true;
        audio.preload = "auto";
        audio.volume = volume;
      }
      return audio;
    }

    function start(forceNewTrack = false) {
      shouldPlay = true;
      if (!enabled || !TRACK_LIST.length) return;

      const el = ensureAudio();
      if (forceNewTrack || !el.src) {
        el.src = pickRandomTrack();
        el.load();
      }
      el.volume = volume;
      el.play().catch(() => {});
    }

    function stop() {
      shouldPlay = false;
      if (audio) audio.pause();
    }

    function pause() {
      if (audio) audio.pause();
    }

    function resume() {
      if (shouldPlay && enabled) start(false);
    }

    function setVolume(v) {
      volume = Math.max(0, Math.min(1, Number(v) || 0));
      if (audio) audio.volume = volume;
    }

    function setEnabled(v) {
      enabled = Boolean(v);
      if (!enabled) pause();
      else if (shouldPlay) start(false);
    }

    function onUserGesture() {
      if (shouldPlay && enabled) {
        start(false);
      }
    }

    return { start, stop, pause, resume, setVolume, setEnabled, onUserGesture };
  })();

  function unlockGameAudio() {
    audioUserUnlocked = true;
    const ctx = getUnlockedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    bgm.onUserGesture();
  }

  ["pointerdown", "keydown", "touchstart"].forEach((evtName) => {
    window.addEventListener(evtName, unlockGameAudio, { passive: true });
  });

  window.getUnlockedAudioContext = getUnlockedAudioContext;
  window.unlockGameAudio = unlockGameAudio;
  window.sfx = sfx;
  window.bgm = bgm;
})();