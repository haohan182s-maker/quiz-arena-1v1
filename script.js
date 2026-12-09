let currentScore = 0;
let currentCombo = 0;
let maxComboInMatch = 0;
let scoreSavedThisMatch = false;
function executeStrike({
  attacker,
  defender,
  combo = 1,
  baseDmg = 20,
  baseScore = 0,
  side = "a",
  isPlayer = true
}) {
  const result =
    typeof triggerAttackEffects === "function"
      ? triggerAttackEffects({
          attacker,
          defender,
          combo,
          baseDmg,
          baseScore,
          side
        })
      : {
          dmg: baseDmg,
          healed: 0,
          gainedScore: baseScore,
          isCrit: false,
          label: ""
        };

  if (isPlayer) {
    currentScore += result.gainedScore;
    hpB = Math.max(0, hpB - result.dmg);
    if (result.healed > 0) {
      const maxHpA = attacker?.maxHp || 100;
      hpA = Math.min(maxHpA, hpA + result.healed);
    }
  } else {
    hpA = Math.max(0, hpA - result.dmg);
    if (result.healed > 0) {
      const maxHpB = attacker?.maxHp || 100;
      hpB = Math.min(maxHpB, hpB + result.healed);
    }
  }

  if (typeof sfx !== "undefined" && sfx) {
    if (result.isCrit) {
      sfx.crit(attacker?.id);
    } else if (isPlayer) {
      sfx.hit(attacker?.id);
    } else {
      sfx.hurt();
    }
    if (result.healed > 0) {
      setTimeout(() => sfx.heal(), 160);
    }
  }

  const atkEl = isPlayer ? fighterA : fighterB;
  const defEl = isPlayer ? fighterB : fighterA;
  const atkCls = isPlayer ? "attack-a" : "attack-b";
  const dmgEl = isPlayer ? dmgBEl : dmgAEl;

  playAnim(atkEl, atkCls, 260);
  setTimeout(() => {
    playAnim(defEl, "hurt-shake", 400);
    showDamage(dmgEl, result.dmg, result.isCrit);
    updateHP();
    if (!checkEnd()) {
      turnCount++;
      setTimeout(renderQuestion, 700);
    }
  }, 150);

  return result;
}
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

function unlockGameAudio() {
  audioUserUnlocked = true;
  const ctx = getUnlockedAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  if (typeof bgm !== "undefined" && bgm && typeof bgm.onUserGesture === "function") {
    bgm.onUserGesture();
  }
}

["pointerdown", "keydown", "touchstart"].forEach((evtName) => {
  window.addEventListener(evtName, unlockGameAudio, { passive: true });
});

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

 // Tiếng chưởng / đòn đánh trúng (có punch trầm + lực va chạm chắc hơn)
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

    // 1. Cú đấm trầm (thump) tạo lực nặng
    envTone({
      freq: 155 * p,
      endFreq: 38,
      duration: 0.18,
      type: "sine",
      gainPeak: 2.5
    });

    // 2. Thân đòn đánh chắc tay
    envTone({
      freq: 230 * p,
      endFreq: 64 * p,
      duration: 0.15,
      type: "triangle",
      gainPeak: 2.5
    });

    // 3. Tiếng va chạm / chém gió gọn
    noiseBurst({
      duration: 0.12,
      gainPeak: 2.5,
      filterFreq: 1850 * p
    });
  }
  function crit(charId = "") {
    const p = charId === "saitama" || charId === "beerus" ? 0.85 : 1.05;
    noiseBurst({ duration: 0.18, gainPeak: 0.14, filterFreq: 2200 * p });
    envTone({
      freq: 190 * p,
      endFreq: 48 * p,
      duration: 0.24,
      type: "sawtooth",
      gainPeak: 3
    });
    envTone({
      freq: 520 * p,
      endFreq: 980 * p,
      duration: 0.14,
      type: "square",
      gainPeak: 3,
      delay: 0.04
    });
    envTone({
      freq: 784,
      endFreq: 1046.5,
      duration: 0.16,
      type: "triangle",
      gainPeak: 3,
      delay: 0.09
    });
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
    envTone({
      freq: 210,
      endFreq: 68,
      duration: 0.2,
      type: "sawtooth",
      gainPeak: 3.0
    });
    envTone({
      freq: 145,
      endFreq: 55,
      duration: 0.18,
      type: "triangle",
      gainPeak:3.0,
      delay: 0.06
    });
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

window.sfx = sfx;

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

  // Gọi mỗi lần bắt đầu/reset trận để đổi bản nhạc ngẫu nhiên mới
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
    if (audio) {
      audio.pause();
    }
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

window.bgm = bgm;
const CHARACTERS = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
// Danh sách nhân vật — thay link img bằng link ảnh trực tiếp của bạn
function renderPropSvg(prop, shirtColor) {
  if (prop === "glasses") {
    return `
      <circle cx="103" cy="96" r="13" fill="rgba(255,255,255,0.22)" stroke="#0f172a" stroke-width="3.2"/>
      <circle cx="137" cy="96" r="13" fill="rgba(255,255,255,0.22)" stroke="#0f172a" stroke-width="3.2"/>
      <line x1="116" y1="96" x2="124" y2="96" stroke="#0f172a" stroke-width="3.2"/>
    `;
  }
  if (prop === "hat") {
    return `
      <ellipse cx="120" cy="56" rx="64" ry="12" fill="#facc15" stroke="#0f172a" stroke-width="3.5"/>
      <path d="M84 56 Q120 20 156 56 Z" fill="#facc15" stroke="#0f172a" stroke-width="3.5"/>
      <rect x="86" y="49" width="68" height="7" fill="#dc2626"/>
    `;
  }
  if (prop === "spiky") {
    return `
      <polygon points="74,78 62,48 92,62 102,32 120,58 138,30 148,60 178,46 166,78" fill="#0f172a"/>
    `;
  }
  if (prop === "ears") {
    return `
      <polygon points="76,72 56,22 98,56" fill="#7e22ce" stroke="#0f172a" stroke-width="3.5"/>
      <polygon points="164,72 184,22 142,56" fill="#7e22ce" stroke="#0f172a" stroke-width="3.5"/>
    `;
  }
  if (prop === "bell") {
    return `
      <circle cx="120" cy="154" r="11" fill="#facc15" stroke="#0f172a" stroke-width="3"/>
      <line x1="110" y1="154" x2="130" y2="154" stroke="#0f172a" stroke-width="2.5"/>
      <circle cx="120" cy="158" r="3" fill="#0f172a"/>
    `;
  }
  if (prop === "sword") {
    return `
      <line x1="176" y1="70" x2="196" y2="220" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
      <line x1="172" y1="186" x2="202" y2="186" stroke="#facc15" stroke-width="5"/>
    `;
  }
  if (prop === "cape") {
    return `
      <path d="M74 148 L42 242 L198 242 L166 148 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>
    `;
  }
  return `<circle cx="120" cy="152" r="7" fill="${shirtColor}" stroke="#0f172a" stroke-width="2.5"/>`;
}
function computeDamage(attacker, defender, comboCount) {
  const baseAtk = attacker?.stats?.atk ?? 15;
  const def = defender?.stats?.def ?? 0;
  const every = attacker?.effects?.critEveryCombo ?? 0;
  const mult = attacker?.effects?.critMult ?? 1.3;

  const isCrit = every > 0 && comboCount > 0 && comboCount % every === 0;
  const rawDmg = isCrit ? baseAtk * mult : baseAtk;
  const finalDmg = Math.max(5, Math.round(rawDmg - def * 0.4));

  return { finalDmg, isCrit, tag: attacker?.effects?.onHitTag || "" };
}
function getCharacterModelDataUrl(char) {
  const m = CHAR_MODELS[char.id] || {
    bg1: "#1e293b",
    bg2: "#38bdf8",
    hair: "#0f172a",
    shirt: "#38bdf8",
    pants: "#1e293b",
    prop: "none",
    tag: "★"
  };

  const headFill = char.id === "doraemon" ? "#0ea5e9" : char.id === "beerus" ? "#7e22ce" : "#fde68a";
  const hairBlock =
    m.hair === "none"
      ? ""
      : `<path d="M74 84 Q120 34 166 84 Q152 56 120 58 Q88 56 74 84 Z" fill="${m.hair}" stroke="#0f172a" stroke-width="3.5"/>`;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280">
      <defs>
        <radialGradient id="auraGrad" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stop-color="${m.bg2}" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="${m.bg1}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="145" rx="102" ry="118" fill="url(#auraGrad)"/>
      ${renderPropSvg(m.prop, m.shirt)}
      <!-- Thân áo -->
      <path d="M72 152 Q120 134 168 152 L176 212 L64 212 Z" fill="${m.shirt}" stroke="#0f172a" stroke-width="4"/>
      <!-- Chân / Quần -->
      <rect x="82" y="210" width="32" height="36" rx="6" fill="${m.pants}" stroke="#0f172a" stroke-width="3.5"/>
      <rect x="126" y="210" width="32" height="36" rx="6" fill="${m.pants}" stroke="#0f172a" stroke-width="3.5"/>
      <!-- Đầu -->
      <circle cx="120" cy="96" r="44" fill="${headFill}" stroke="#0f172a" stroke-width="4"/>
      ${hairBlock}
      <!-- Mắt & miệng -->
      <circle cx="103" cy="96" r="5" fill="#0f172a"/>
      <circle cx="137" cy="96" r="5" fill="#0f172a"/>
      <path d="M106 115 Q120 125 134 115" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Huy hiệu góc -->
      <circle cx="178" cy="64" r="20" fill="rgba(15,23,42,0.8)" stroke="${m.bg2}" stroke-width="2.5"/>
      <text x="178" y="72" text-anchor="middle" font-size="20">${m.tag}</text>
    </svg>
  `.trim();

  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function getCharVisualSrc(char) {
  if (char && typeof char.img === "string" && char.img.trim() !== "") {
    return char.img.trim();
  }
  return getCharacterModelDataUrl(char);
}
let selectedA = CHARACTERS[0];
let selectedB = CHARACTERS[1];

let hpA = 100;
let hpB = 100;
let turnCount = 0;
let currentQuestion = null;

const QUESTION_TIME_MS = 20000;;
let timerId = null;
let startTime = 0;
let isLocked = true; // Chờ chọn nhân vật xong mới mở khóa

const selectScreen = document.getElementById("char-select-screen");
const pickAList = document.getElementById("pick-a-list");
const pickBList = document.getElementById("pick-b-list");
const hpAText = document.getElementById("hp-a-text");
const hpBText = document.getElementById("hp-b-text");
const hpABar = document.getElementById("hp-a-bar");
const hpBBar = document.getElementById("hp-b-bar");
const dmgAEl = document.getElementById("dmg-a");
const dmgBEl = document.getElementById("dmg-b");

const timerText = document.getElementById("timer-text");
const timerFill = document.getElementById("timer-fill");
const qEl = document.getElementById("question-text");
const ansBox = document.getElementById("answers-box");
const logEl = document.getElementById("status-log");

const winnerOverlay = document.getElementById("winner-overlay");
const winnerTitle = document.getElementById("winner-title");
const winnerSub = document.getElementById("winner-sub");
const restartBtn = document.getElementById("restart-btn");

const fighters = document.querySelectorAll(".fighter");
const fighterA = document.querySelector(".player-a") || fighters[0];
const fighterB = document.querySelector(".player-b") || fighters[1];
const imgA = fighterA ? fighterA.querySelector(".char-img") : null;
const imgB = fighterB ? fighterB.querySelector(".char-img") : null;
const nameTagA = fighterA ? fighterA.querySelector(".name-tag") : null;
const nameTagB = fighterB ? fighterB.querySelector(".name-tag") : null;
document.addEventListener("DOMContentLoaded", () => {
  const btnStart = document.getElementById("start-battle-btn");
  if (btnStart) {
    btnStart.addEventListener("click", safeEnterBattle);
  }

  // Nếu có nút "Đấu lại cặp này" riêng thì tìm và gắn luôn
  document.querySelectorAll("button").forEach((btn) => {
    const label = (btn.textContent || "").trim().toLowerCase();
    if (label.includes("đấu lại") && btn.id !== "start-battle-btn") {
      btn.addEventListener("click", safeEnterBattle);
    }
  });
});
function safeEnterBattle(e) {
  if (e) e.preventDefault();

  try {
    if (typeof stopTimer === "function") stopTimer();
    if (typeof clearAllFx === "function") clearAllFx();

    if (typeof currentScore !== "undefined") currentScore = 0;
    if (typeof currentCombo !== "undefined") currentCombo = 0;
    if (typeof maxComboInMatch !== "undefined") maxComboInMatch = 0;
    if (typeof enemyCombo !== "undefined") enemyCombo = 0;
    if (typeof isMatchEnded !== "undefined") isMatchEnded = false;

    if (typeof updateScoreUI === "function") updateScoreUI();

    if (typeof preloadFighterEffects === "function") {
      if (selectedA) preloadFighterEffects(selectedA);
      if (selectedB) preloadFighterEffects(selectedB);
    }

    isPaused = false;
    isLocked = false;
    turnCount = 0;

    const maxHpA = (selectedA && selectedA.maxHp) || 100;
    const maxHpB = (selectedB && selectedB.maxHp) || 100;
    hpA = maxHpA;
    hpB = maxHpB;

    if (typeof applySelectedCharacters === "function") applySelectedCharacters();

    hpA = maxHpA;
    hpB = maxHpB;

    if (typeof updateHP === "function") updateHP();
    if (typeof setDisabled === "function") setDisabled(false);

    const overlay = document.getElementById("winner-overlay");
    const picker = document.getElementById("char-select-screen");
    if (overlay) overlay.classList.add("hidden");
    if (picker) picker.classList.add("hidden");

    if (logEl && selectedA && selectedB) {
      logEl.textContent = `${selectedA.shortName} (${maxHpA} HP) vs ${selectedB.shortName} (${maxHpB} HP) — Bắt đầu!`;
    }

    if (typeof bgm !== "undefined" && bgm && typeof bgm.start === "function") {
      bgm.start();
    }

    if (typeof renderQuestion === "function") {
      renderQuestion();
    }
  } catch (err) {
    console.error("Lỗi khi vào đấu trường:", err);
    const errLog = typeof logEl !== "undefined" && logEl
      ? logEl
      : document.getElementById("status-log");
    if (errLog) errLog.textContent = "Có lỗi script: " + err.message;
  }
}
function renderPickerButtons() {
  if (!pickAList || !pickBList) return;
  pickAList.innerHTML = "";
  pickBList.innerHTML = "";

  CHARACTERS.forEach((char) => {
    const btnA = document.createElement("button");
    btnA.type = "button";
    btnA.className = "char-option" + (selectedA.id === char.id ? " active" : "");
    btnA.innerHTML = `
      ${char.img ? `<img src="${char.img}" alt="${char.shortName}">` : `<div style="width:54px;height:54px;border-radius:8px;background:#334155;display:grid;place-items:center;font-weight:bold;">${char.shortName[0]}</div>`}
      <span class="char-option-name">${char.shortName}</span>
    `;
    btnA.onclick = () => {
      selectedA = char;
      renderPickerButtons();
    };
    pickAList.appendChild(btnA);

    const btnB = document.createElement("button");
    btnB.type = "button";
    btnB.className = "char-option" + (selectedB.id === char.id ? " active" : "");
    btnB.innerHTML = `
      ${char.img ? `<img src="${char.img}" alt="${char.shortName}">` : `<div style="width:54px;height:54px;border-radius:8px;background:#334155;display:grid;place-items:center;font-weight:bold;">${char.shortName[0]}</div>`}
      <span class="char-option-name">${char.shortName}</span>
    `;
    btnB.onclick = () => {
      selectedB = char;
      renderPickerButtons();
    };
    pickBList.appendChild(btnB);
  });
}

function applyPickedFightersToArena() {
  const urlParams = new URLSearchParams(window.location.search);
  let rawA = urlParams.get("a") || urlParams.get("aId");
  let rawB = urlParams.get("b") || urlParams.get("bId");
  let diff = urlParams.get("diff") || urlParams.get("difficulty");

  if (!rawA || !rawB || !diff) {
    try {
      const picked = JSON.parse(localStorage.getItem("quiz_battle_pick_v1") || "null");
      if (picked && typeof picked === "object") {
        rawA = rawA ?? picked.aId ?? picked.fighterA ?? picked.sideA ?? picked.charA ?? picked.playerA ?? picked.a ?? null;
        rawB = rawB ?? picked.bId ?? picked.fighterB ?? picked.sideB ?? picked.charB ?? picked.playerB ?? picked.b ?? null;
        diff = diff ?? picked.difficulty ?? null;
      }
    } catch (_) {}
  }

  const foundA = findFighterInGame(rawA);
  const foundB = findFighterInGame(rawB);

  if (foundA) {
    selectedA = foundA;
    window.selectedA = foundA;
    if (typeof maxHpA !== "undefined" && foundA.maxHp) maxHpA = foundA.maxHp;
    if (typeof hpA !== "undefined" && foundA.maxHp) hpA = foundA.maxHp;
  }

  if (foundB) {
    selectedB = foundB;
    window.selectedB = foundB;
    if (typeof maxHpB !== "undefined" && foundB.maxHp) maxHpB = foundB.maxHp;
    if (typeof hpB !== "undefined" && foundB.maxHp) hpB = foundB.maxHp;
  }

  if (diff) {
    if (typeof currentDifficulty !== "undefined") currentDifficulty = diff;
    window.currentDifficulty = diff;
  }

  if (typeof renderFighters === "function") renderFighters();
  if (typeof renderArena === "function") renderArena();
  if (typeof updateHP === "function") updateHP();

  return Boolean(foundA || foundB);
}

applyPickedFightersToArena();
window.addEventListener("DOMContentLoaded", () => {
  applyPickedFightersToArena();
  setTimeout(applyPickedFightersToArena, 50);
});

if (typeof window.resetGame === "function") {
  const _origResetGameForPick = window.resetGame;
  window.resetGame = function () {
    const res = _origResetGameForPick.apply(this, arguments);
    applyPickedFightersToArena();
    return res;
  };
}
function openCharacterSelect() {
  stopTimer();
  isLocked = true;
  if (winnerOverlay) winnerOverlay.classList.add("hidden");
  renderPickerButtons();
  if (selectScreen) selectScreen.classList.remove("hidden");
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}
function simplifyFrac(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

function formatFrac(f) {
  if (f.d === 1) return `${f.n}`;
  return `${f.n}/${f.d}`;
}

function fracKey(f) {
  const s = simplifyFrac(f.n, f.d);
  return `${s.n}/${s.d}`;
}

let gameDifficulty = "easy"; // "easy" (x1 điểm) | "hard" (x2 điểm)

function getDifficultyMult() {
  return gameDifficulty === "hard" ? 2 : 1;
}

function setDifficulty(mode) {
  gameDifficulty = mode === "hard" ? "hard" : "easy";
  const easyBtn = document.getElementById("diff-easy-btn");
  const hardBtn = document.getElementById("diff-hard-btn");

  if (easyBtn) easyBtn.classList.toggle("active", gameDifficulty === "easy");
  if (hardBtn) hardBtn.classList.toggle("active", gameDifficulty === "hard");
}

window.setDifficulty = setDifficulty;

function generateEasyArithmeticQuestion() {
  const op = randInt(1, 4); // 1: +, 2: -, 3: *, 4: /

  let text = "";
  let answer = 0;
  const distractors = new Set();

  if (op === 1) {
    const a = randInt(5, 45);
    const b = randInt(5, 45);
    answer = a + b;
    text = `${a} + ${b} = ?`;
  } else if (op === 2) {
    const a = randInt(15, 70);
    const b = randInt(5, a); // luôn >= 0 cho dễ nhẩm
    answer = a - b;
    text = `${a} - ${b} = ?`;
  } else if (op === 3) {
    const a = randInt(2, 12);
    const b = randInt(2, 10);
    answer = a * b;
    text = `${a} × ${b} = ?`;
  } else {
    const b = randInt(2, 10);
    const ans = randInt(2, 12);
    const a = b * ans; // chia hết 100%
    answer = ans;
    text = `${a} : ${b} = ?`;
  }

  const ansStr = String(answer);
  const candidates = [
    answer + 1,
    answer - 1,
    answer + 2,
    answer - 2,
    answer + 10,
    Math.max(0, answer - 10)
  ];

  for (const c of candidates) {
    if (distractors.size >= 3) break;
    if (c !== answer && String(c) !== ansStr) {
      distractors.add(String(c));
    }
  }

  while (distractors.size < 3) {
    const r = answer + randInt(-12, 12);
    if (r !== answer && String(r) !== ansStr) {
      distractors.add(String(r));
    }
  }

  const options = shuffle([ansStr, ...distractors]);
  return {
    text,
    options,
    correctIndex: options.indexOf(ansStr)
  };
}

function generateEasyArithmeticQuestion() {
  const op = randInt(1, 4); // 1: +, 2: -, 3: *, 4: /

  let questionText = "";
  let correctValue = 0;
  const wrongSet = new Set();

  if (op === 1) {
    const a = randInt(5, 45);
    const b = randInt(5, 45);
    correctValue = a + b;
    questionText = `${a} + ${b} = ?`;
  } else if (op === 2) {
    const b = randInt(5, 45);
    const diff = randInt(1, 45);
    const a = b + diff;
    correctValue = diff;
    questionText = `${a} - ${b} = ?`;
  } else if (op === 3) {
    const a = randInt(2, 12);
    const b = randInt(2, 10);
    correctValue = a * b;
    questionText = `${a} × ${b} = ?`;
  } else {
    const divisor = randInt(2, 10);
    const quotient = randInt(2, 12);
    const dividend = divisor * quotient;
    correctValue = quotient;
    questionText = `${dividend} : ${divisor} = ?`;
  }

  const rightLabel = String(correctValue);
  const candidates = [
    correctValue + 1,
    correctValue - 1,
    correctValue + 2,
    correctValue - 2,
    correctValue + 10,
    Math.max(0, correctValue - 10)
  ];

  for (const val of candidates) {
    if (wrongSet.size >= 3) break;
    const strVal = String(val);
    if (val !== correctValue && strVal !== rightLabel) {
      wrongSet.add(strVal);
    }
  }

  while (wrongSet.size < 3) {
    const randVal = correctValue + randInt(-12, 12);
    const strVal = String(randVal);
    if (randVal !== correctValue && strVal !== rightLabel) {
      wrongSet.add(strVal);
    }
  }

  const options = shuffle([rightLabel, ...wrongSet]);
  return {
    text: questionText,
    options,
    correctIndex: options.indexOf(rightLabel)
  };
}

function generateHardFractionQuestion() {
  const mode = randInt(1, 4);

  // Dạng 1: Tìm x (cộng hoặc trừ phân số cùng mẫu nhỏ 2..5)
  if (mode === 1) {
    const den = randInt(2, 5);
    const isPlus = randInt(0, 1) === 0;

    if (isPlus) {
      const aNum = randInt(1, den + 2);
      const xNum = randInt(1, den + 3);
      const sumNum = aNum + xNum;

      const fA = simplifyFrac(aNum, den);
      const fX = simplifyFrac(xNum, den);
      const fSum = simplifyFrac(sumNum, den);

      const rightLabel = formatFrac(fX);
      const optionMap = new Map();
      optionMap.set(fracKey(fX), rightLabel);

      const distractors = [
        simplifyFrac(xNum + 1, den),
        simplifyFrac(Math.max(0, xNum - 1), den),
        simplifyFrac(sumNum, den)
      ];

      for (const d of distractors) {
        if (optionMap.size >= 4) break;
        const k = fracKey(d);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
      }

      while (optionMap.size < 4) {
        const randF = simplifyFrac(randInt(1, 9), den);
        const k = fracKey(randF);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(randF));
      }

      const options = shuffle([...optionMap.values()]);
      return {
        text: `Tìm x: x + ${formatFrac(fA)} = ${formatFrac(fSum)}`,
        options,
        correctIndex: options.indexOf(rightLabel)
      };
    } else {
      const subNum = randInt(1, den + 2);
      const rhsNum = randInt(1, den + 2);
      const xNum = subNum + rhsNum; // x - sub = rhs => x = sub + rhs

      const fSub = simplifyFrac(subNum, den);
      const fRhs = simplifyFrac(rhsNum, den);
      const fX = simplifyFrac(xNum, den);

      const rightLabel = formatFrac(fX);
      const optionMap = new Map();
      optionMap.set(fracKey(fX), rightLabel);

      const distractors = [
        simplifyFrac(rhsNum, den),
        simplifyFrac(Math.max(0, xNum - 1), den),
        simplifyFrac(xNum + 1, den),
        simplifyFrac(Math.abs(xNum - subNum), den)
      ];

      for (const d of distractors) {
        if (optionMap.size >= 4) break;
        const k = fracKey(d);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
      }

      while (optionMap.size < 4) {
        const randF = simplifyFrac(randInt(1, 9), den);
        const k = fracKey(randF);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(randF));
      }

      const options = shuffle([...optionMap.values()]);
      return {
        text: `Tìm x: x - ${formatFrac(fSub)} = ${formatFrac(fRhs)}`,
        options,
        correctIndex: options.indexOf(rightLabel)
      };
    }
  }

  // Dạng 2, 3, 4: Cộng / Trừ / Nhân hai phân số
  const d1 = randInt(2, 5);
  const n1 = randInt(1, d1 + 1);
  const d2 = randInt(2, 5);
  const n2 = randInt(1, d2 + 1);

  const f1 = simplifyFrac(n1, d1);
  const f2 = simplifyFrac(n2, d2);

  let leftFrac = f1;
  let rightFrac = f2;
  let resFrac;
  let opSymbol;

  if (mode === 2) {
    opSymbol = "+";
    resFrac = simplifyFrac(f1.n * f2.d + f2.n * f1.d, f1.d * f2.d);
  } else if (mode === 3) {
    opSymbol = "-";
    const val1 = f1.n / f1.d;
    const val2 = f2.n / f2.d;
    if (val1 >= val2) {
      resFrac = simplifyFrac(f1.n * f2.d - f2.n * f1.d, f1.d * f2.d);
    } else {
      leftFrac = f2;
      rightFrac = f1;
      resFrac = simplifyFrac(f2.n * f1.d - f1.n * f2.d, f2.d * f1.d);
    }
  } else {
    opSymbol = "×";
    resFrac = simplifyFrac(f1.n * f2.n, f1.d * f2.d);
  }

  const rightLabel = formatFrac(resFrac);
  const optionMap = new Map();
  optionMap.set(fracKey(resFrac), rightLabel);

  const distractors = [
    simplifyFrac(leftFrac.n + rightFrac.n, leftFrac.d + rightFrac.d),
    simplifyFrac(resFrac.n + 1, resFrac.d),
    simplifyFrac(Math.max(0, resFrac.n - 1), resFrac.d),
    simplifyFrac(resFrac.n, Math.max(2, resFrac.d + 1))
  ];

  for (const d of distractors) {
    if (optionMap.size >= 4) break;
    const k = fracKey(d);
    if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
  }

  while (optionMap.size < 4) {
    const fallback = simplifyFrac(randInt(1, 9), randInt(2, 6));
    const k = fracKey(fallback);
    if (!optionMap.has(k)) optionMap.set(k, formatFrac(fallback));
  }

  const options = shuffle([...optionMap.values()]);
  return {
    text: `${formatFrac(leftFrac)} ${opSymbol} ${formatFrac(rightFrac)} = ?`,
    options,
    correctIndex: options.indexOf(rightLabel)
  };
}

function generateGrade6Question() {
  if (typeof gameDifficulty !== "undefined" && gameDifficulty === "hard") {
    return generateHardFractionQuestion();
  }
  return generateEasyArithmeticQuestion();
}
function startTimer(customMs = null) {
  stopTimer();
  const bonusMs = Math.max(0, Number(selectedA?.effect?.bonusTimeSec || 0)) * 1000;
  const totalMs = Math.max(1000, Number(customMs ?? QUESTION_TIME_MS) + bonusMs);

  startTime = performance.now();
  timerFill.style.width = "100%";
  timerFill.classList.remove("danger");
  if (timerText) timerText.textContent = (totalMs / 1000).toFixed(1) + "s";

  timerId = setInterval(() => {
    if (isLocked) return;
    const elapsed = performance.now() - startTime;
    const remain = Math.max(0, totalMs - elapsed);
    const pct = (remain / totalMs) * 100;

    timerFill.style.width = pct.toFixed(1) + "%";
    if (timerText) timerText.textContent = (remain / 1000).toFixed(1) + "s";

    if (remain <= 3000) {
      timerFill.classList.add("danger");
    }
    if (remain <= 0) {
      stopTimer();
      onTimeout();
    }
  }, 50);
}
function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function setDisabled(state) {
  ansBox.querySelectorAll("button").forEach((b) => {
    b.disabled = state;
  });
}

function showDamage(el, amount, isCrit = false) {
  if (!el) return;
  el.textContent = isCrit ? `CRIT -${amount} HP!` : `-${amount} HP`;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}
function updateHP() {
  const maxHpA = (selectedA && selectedA.maxHp) || 100;
  const maxHpB = (selectedB && selectedB.maxHp) || 100;

  hpA = Math.max(0, Math.min(maxHpA, hpA));
  hpB = Math.max(0, Math.min(maxHpB, hpB));

  const curHpAText = document.getElementById("hp-a-text");
  const curHpBText = document.getElementById("hp-b-text");
  if (curHpAText) curHpAText.textContent = `${hpA}/${maxHpA}`;
  if (curHpBText) curHpBText.textContent = `${hpB}/${maxHpB}`;

  if (hpABar) hpABar.style.width = ((hpA / maxHpA) * 100).toFixed(1) + "%";
  if (hpBBar) hpBBar.style.width = ((hpB / maxHpB) * 100).toFixed(1) + "%";
}

function onTimeout() {
  if (isLocked) return;
  isLocked = true;
  setDisabled(true);

  enemyCombo += 1;

  const result =
    typeof triggerAttackEffects === "function"
      ? triggerAttackEffects({
          attacker: selectedB,
          defender: selectedA,
          combo: enemyCombo,
          baseDmg: selectedB?.counterAtk || selectedB?.atk || 20,
          baseScore: 0,
          side: "b"
        })
      : {
          dmg: selectedB?.counterAtk || 20,
          healed: 0,
          gainedScore: 0,
          isCrit: false,
          label: ""
        };

  hpA = Math.max(0, hpA - result.dmg);
  if (result.healed > 0) {
    const maxHpB = selectedB?.maxHp || 100;
    hpB = Math.min(maxHpB, hpB + result.healed);
  }

  if (typeof sfx !== "undefined" && sfx) {
    if (result.isCrit) {
      sfx.crit(selectedB?.id);
    } else {
      sfx.hurt();
    }
    if (result.healed > 0) {
      setTimeout(() => sfx.heal(), 160);
    }
  }

  playAnim(fighterB, "attack-b", 260);
  setTimeout(() => {
    playAnim(fighterA, "hurt-shake", 400);
    showDamage(dmgAEl, result.dmg, result.isCrit);
    updateHP();
    if (!checkEnd()) {
      turnCount++;
      setTimeout(renderQuestion, 750);
    }
  }, 150);

  const rightAns = currentQuestion.options[currentQuestion.correctIndex];
  const critTag = result.isCrit ? " [ĐỐI THỦ CHÍ MẠNG!]" : "";
  const healTag = result.healed > 0 ? ` (${selectedB.shortName} +${result.healed} HP)` : "";
  logEl.textContent = `Hết giờ! Đáp án là ${rightAns} — ${selectedB.shortName} phản công (-${result.dmg} HP)${critTag}${healTag}!`;
}

function onSelect(idx) {
  if (isLocked || !currentQuestion) return;
  stopTimer();
  isLocked = true;
  setDisabled(true);

  if (idx === currentQuestion.correctIndex) {
    currentCombo += 1;
    if (currentCombo > maxComboInMatch) {
      maxComboInMatch = currentCombo;
    }

    const timeLeftText = timerText ? parseFloat(timerText.textContent) : 0;
    const remainSec = Number.isFinite(timeLeftText) ? Math.max(0, timeLeftText) : 0;
    const diffMult = getDifficultyMult(); // 1 nếu "easy", 2 nếu "hard"
const rawScore = (100 + (currentCombo - 1) * 25 + Math.round(remainSec * 5)) * diffMult;

    const result =
      typeof triggerAttackEffects === "function"
        ? triggerAttackEffects({
            attacker: selectedA,
            defender: selectedB,
            combo: currentCombo,
            baseDmg: selectedA?.atk || 25,
            baseScore: rawScore,
            side: "a"
          })
        : {
            dmg: selectedA?.atk || 25,
            healed: 0,
            gainedScore: rawScore,
            isCrit: false,
            label: ""
          };

    currentScore += result.gainedScore;
    hpB = Math.max(0, hpB - result.dmg);

    if (result.healed > 0 && typeof hpA === "number") {
      const maxHpA = selectedA?.maxHp || 100;
      hpA = Math.min(maxHpA, hpA + result.healed);
    }

    if (typeof sfx !== "undefined" && sfx) {
      if (result.isCrit) {
        sfx.crit(selectedA?.id);
      } else {
        sfx.hit(selectedA?.id);
      }
      if (result.healed > 0) {
        setTimeout(() => sfx.heal(), 160);
      }
    }

    playAnim(fighterA, "attack-a", 260);
    setTimeout(() => {
      playAnim(fighterB, "hurt-shake", 400);
      showDamage(dmgBEl, result.dmg, result.isCrit);
      updateHP();
      if (!checkEnd()) {
        turnCount++;
        setTimeout(renderQuestion, 700);
      }
    }, 150);

    const critTag = result.isCrit ? ` [CHÍ MẠNG x${currentCombo}!]` : ` (Combo x${currentCombo})`;
    const healTag = result.healed > 0 ? ` (+${result.healed} HP)` : "";
    logEl.textContent = `Chuẩn! ${selectedA.shortName} gây ${result.dmg} sát thương${critTag}${healTag}!`;
  } else {
    currentCombo = 0;
    enemyCombo += 1;

    const result =
      typeof triggerAttackEffects === "function"
        ? triggerAttackEffects({
            attacker: selectedB,
            defender: selectedA,
            combo: enemyCombo,
            baseDmg: selectedB?.counterAtk || selectedB?.atk || 20,
            baseScore: 0,
            side: "b"
          })
        : {
            dmg: selectedB?.counterAtk || selectedB?.atk || 20,
            healed: 0,
            gainedScore: 0,
            isCrit: false,
            label: ""
          };

    hpA = Math.max(0, hpA - result.dmg);
    if (result.healed > 0) {
      const maxHpB = selectedB?.maxHp || 100;
      hpB = Math.min(maxHpB, hpB + result.healed);
    }

    if (typeof sfx !== "undefined" && sfx) {
      if (result.isCrit) {
        sfx.crit(selectedB?.id);
      } else {
        sfx.hurt();
      }
      if (result.healed > 0) {
        setTimeout(() => sfx.heal(), 160);
      }
    }

    playAnim(fighterB, "attack-b", 260);
    setTimeout(() => {
      playAnim(fighterA, "hurt-shake", 400);
      showDamage(dmgBEl, result.dmg, result.isCrit);
      updateHP();
      if (!checkEnd()) {
        turnCount++;
        setTimeout(renderQuestion, 700);
      }
    }, 150);

    const rightAns = currentQuestion.options[currentQuestion.correctIndex];
    const critTag = result.isCrit ? " [ĐỐI THỦ CHÍ MẠNG!]" : "";
    const healTag = result.healed > 0 ? ` (${selectedB.shortName} +${result.healed} HP)` : "";
    logEl.textContent = `Sai rồi! Đáp án đúng là ${rightAns} — ${selectedB.shortName} phản đòn (-${result.dmg} HP)${critTag}${healTag}!`;
  }
}
function startSelectedBattle() {
  currentScore = 0;
  currentCombo = 0;
  maxComboInMatch = 0;
  scoreSavedThisMatch = false;
  stopTimer();
  hpA = selectedA.maxHp || 100;
  hpB = selectedB.maxHp || 100;
  turnCount = 0;
  applySelectedCharacters();
  updateHP();
  if (winnerOverlay) winnerOverlay.classList.add("hidden");
  if (selectScreen) selectScreen.classList.add("hidden");
  if (logEl) {
    logEl.textContent = `${selectedA.shortName} (ATK ${selectedA.atk}) vs ${selectedB.shortName} (ATK ${selectedB.atk}) — Bắt đầu!`;
  }
  renderQuestion();
}
function playAnim(el, cls, ms = 400) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

function showWinner(title, sub) {
  if (winnerTitle) winnerTitle.textContent = title;
  if (winnerSub) winnerSub.textContent = sub;
  if (winnerOverlay) winnerOverlay.classList.remove("hidden");
}

let isMatchEnded = false;

let hasRewardedThisMatch = false;

function checkEnd() {
  if (isMatchEnded) return true;

  if (hpB <= 0) {
    isMatchEnded = true;
    stopTimer();
    if (typeof bgm !== "undefined" && bgm && typeof bgm.stop === "function") {
      bgm.stop();
    }
    isLocked = true;
    setDisabled(true);
    if (logEl) logEl.textContent = `${selectedA.shortName} giành chiến thắng!`;
    finishMatch(
      true,
      `${selectedA.shortName.toUpperCase()} CHIẾN THẮNG!`,
      `${selectedB.shortName} đã cạn toàn bộ HP`
    );
    return true;
  }

  if (hpA <= 0) {
    isMatchEnded = true;
    stopTimer();
    if (typeof bgm !== "undefined" && bgm && typeof bgm.stop === "function") {
      bgm.stop();
    }
    isLocked = true;
    setDisabled(true);
    if (logEl) logEl.textContent = `${selectedA.shortName} đã thất bại!`;
    finishMatch(
      false,
      "BẠN ĐÃ THUA!",
      `${selectedA.shortName} đã cạn toàn bộ HP — Quay lại chọn nhân vật mới`
    );
    return true;
  }

  return false;
}

// Nếu bạn đã có sẵn hàm finishMatch(won, title, sub) ở chỗ khác trong script.js,
// hãy đưa khối `if (!hasRewardedThisMatch) { ... }` vào bên trong hàm finishMatch đó
// và xóa bản finishMatch trùng lặp để tránh ghi đè.
function finishMatch(won, title, sub) {
  const overlay = document.getElementById("winner-overlay");
  const titleEl = document.getElementById("winner-title");
  const subEl = document.getElementById("winner-sub");

  if (titleEl && title) titleEl.textContent = title;
  if (subEl && sub) subEl.textContent = sub;
  if (overlay) overlay.classList.remove("hidden");

  if (!hasRewardedThisMatch) {
    hasRewardedThisMatch = true;
    const currentScore =
      typeof score === "number" ? score : (typeof window.score === "number" ? window.score : 0);
    const currentMaxCombo =
      typeof maxCombo === "number" ? maxCombo :
      (typeof bestCombo === "number" ? bestCombo :
      (typeof window.maxCombo === "number" ? window.maxCombo : 0));
    const currentDiff =
      typeof currentDifficulty === "string" ? currentDifficulty :
      (window.currentDifficulty || window.difficulty || "easy");

    rewardGachaAfterMatch(Boolean(won), currentScore, currentMaxCombo, currentDiff);
  }
}

function rewardGachaAfterMatch(won, score = 0, maxCombo = 0, difficulty = "easy") {
  const GACHA_KEY = "quiz_battle_gacha_v1";
  try {
    const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
      coins: 250,
      tickets: 2,
      unlocked: ["nobita", "doraemon", "luffy"],
      stars: {}
    };

    // Thắng +80 Pts, thua vẫn được +35 Pts để tích lũy quay Gacha
    const basePts = won ? 80 : 35;
    const scoreBonus = Math.floor(Math.max(0, score) / 25);
    const comboBonus = Math.max(0, maxCombo) * 10;
    const diffMult = (difficulty || "").toLowerCase() === "hard" ? 1.5 : 1;

    const earnedPts = Math.round((basePts + scoreBonus + comboBonus) * diffMult);
    raw.coins = (typeof raw.coins === "number" ? raw.coins : 0) + earnedPts;

    let earnedTicket = false;
    if ((won && Math.random() < 0.35) || maxCombo >= 5) {
      raw.tickets = (typeof raw.tickets === "number" ? raw.tickets : 0) + 1;
      earnedTicket = true;
    }

    localStorage.setItem(GACHA_KEY, JSON.stringify(raw));

    const statusEl = document.getElementById("score-status");
    if (statusEl) {
      statusEl.textContent = `${won ? "Thắng trận" : "Thua trận"}: +${earnedPts} Pts Gacha${
        earnedTicket ? " và +1 Vé quay!" : "!"
      } (Tổng: ${raw.coins} Pts)`;
    }

    return { earnedPts, earnedTicket, totalCoins: raw.coins };
  } catch (_) {
    return null;
  }
}
function rewardGachaAfterMatch(won, score = 0, maxCombo = 0, difficulty = "easy") {
  const GACHA_KEY = "quiz_battle_gacha_v1";
  try {
    const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
      coins: 250,
      tickets: 2,
      unlocked: ["nobita", "doraemon", "luffy"],
      stars: {}
    };

    const basePts = won ? 80 : 30;
    const scoreBonus = Math.floor(Math.max(0, score) / 25);
    const comboBonus = Math.max(0, maxCombo) * 10;
    const diffMult = (difficulty || "").toLowerCase() === "hard" ? 1.5 : 1;

    const earnedPts = Math.round((basePts + scoreBonus + comboBonus) * diffMult);
    raw.coins = (typeof raw.coins === "number" ? raw.coins : 0) + earnedPts;

    let earnedTicket = false;
    if ((won && Math.random() < 0.35) || maxCombo >= 5) {
      raw.tickets = (typeof raw.tickets === "number" ? raw.tickets : 0) + 1;
      earnedTicket = true;
    }

    localStorage.setItem(GACHA_KEY, JSON.stringify(raw));

    const statusEl = document.getElementById("score-status");
    if (statusEl) {
      statusEl.textContent = `+${earnedPts} Pts Gacha${earnedTicket ? " và +1 Vé quay!" : "!"} (Tổng: ${raw.coins} Pts)`;
    }

    return { earnedPts, earnedTicket, totalCoins: raw.coins };
  } catch (_) {
    return null;
  }
}
function resetMatchStats() {
  stopTimer();
  if (typeof clearAllFx === "function") {
    clearAllFx();
  }

  currentScore = 0;
  currentCombo = 0;
  maxComboInMatch = 0;
  enemyCombo = 0;
  turnCount = 1;
  isLocked = false;

  const maxHpA = selectedA?.maxHp || 100;
  const maxHpB = selectedB?.maxHp || 100;
  hpA = maxHpA;
  hpB = maxHpB;

  if (typeof updateHP === "function") {
    updateHP();
  }
  if (typeof updateScoreUI === "function") {
    updateScoreUI();
  }
}
function startTimer() {
  stopTimer();
  startTime = performance.now();
  timerFill.style.width = "100%";
  timerFill.classList.remove("danger");
  timerText.textContent = "5.0s";

  timerId = setInterval(() => {
    if (isLocked) return;
    const elapsed = performance.now() - startTime;
    const remain = Math.max(0, QUESTION_TIME_MS - elapsed);
    const pct = (remain / QUESTION_TIME_MS) * 100;

    timerFill.style.width = pct.toFixed(1) + "%";
    timerText.textContent = (remain / 1000).toFixed(1) + "s";

    if (remain <= 1500) {
      timerFill.classList.add("danger");
    }
    if (remain <= 0) {
      stopTimer();
      onTimeout();
    }
  }, 50);
}


function renderQuestion() {
  isLocked = false;
  isPaused = false;
  currentQuestion = generateGrade6Question();
  qEl.textContent = `Câu ${turnCount + 1}: ${currentQuestion.text}`;
  ansBox.innerHTML = "";

  currentQuestion.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ans-btn";
    btn.textContent = opt;
    btn.onclick = () => onSelect(idx);
    ansBox.appendChild(btn);
  });

  startTimer(QUESTION_TIME_MS);
}
window.BATTLE_TIMERS = window.BATTLE_TIMERS || {
  scoreTick: null,
  autoTurn: null,
  nextQuestion: null
};
function clearAllBattleLoops() {
  if (typeof stopTimer === "function") stopTimer();
  if (typeof clearAllFx === "function") clearAllFx();

  Object.keys(window.BATTLE_TIMERS).forEach((key) => {
    clearInterval(window.BATTLE_TIMERS[key]);
    clearTimeout(window.BATTLE_TIMERS[key]);
    window.BATTLE_TIMERS[key] = null;
  });
}
function resetGame() {
  hasRewardedThisMatch = false
  stopTimer();
  isPaused = false;
  isLocked = false;
  turnCount = 0;

  const maxHpA = (selectedA && selectedA.maxHp) || 100;
  const maxHpB = (selectedB && selectedB.maxHp) || 100;
  hpA = maxHpA;
  hpB = maxHpB;

  if (fighterA) fighterA.classList.remove("attack-a", "hurt-shake");
  if (fighterB) fighterB.classList.remove("attack-b", "hurt-shake");
  updateHP();
if (selectedA) preloadFighterEffects(selectedA);
if (selectedB) preloadFighterEffects(selectedB);
  if (winnerOverlay) winnerOverlay.classList.add("hidden");
  if (selectScreen) selectScreen.classList.add("hidden");
  if (logEl) {
    logEl.textContent = `Trận mới: ${selectedA.shortName} (${maxHpA} HP) vs ${selectedB.shortName} (${maxHpB} HP)!`;
  }

  bgm.start();
  renderQuestion();
}
renderPickerButtons();
const CHAR_THEME = {
  nobita:   { color: "#38bdf8", accent: "#facc15", badge: "👓" },
  doraemon: { color: "#0ea5e9", accent: "#ef4444", badge: "🔔" },
  meliodas: { color: "#eab308", accent: "#1e293b", badge: "⚔️" },
  aizen:    { color: "#a855f7", accent: "#f8fafc", badge: "✨" },
  luffy:    { color: "#ef4444", accent: "#facc15", badge: "👒" },
  goku:     { color: "#f97316", accent: "#1d4ed8", badge: "🔥" },
  beerus:   { color: "#9333ea", accent: "#f59e0b", badge: "⚡" },
  saitama:  { color: "#facc15", accent: "#dc2626", badge: "👊" }
};

function getCharacterModelDataUrl(char) {
  const theme = CHAR_THEME[char.id] || { color: "#38bdf8", accent: "#ffd166", badge: "★" };
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280">
      <defs>
        <radialGradient id="glow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stop-color="${theme.color}" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="${theme.color}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="140" rx="95" ry="115" fill="url(#glow)"/>
      <!-- Thân / Áo đấu sĩ -->
      <path d="M68 155 Q120 135 172 155 L186 245 L54 245 Z" fill="${theme.color}" stroke="#0f172a" stroke-width="4"/>
      <path d="M98 150 L120 195 L142 150" fill="none" stroke="${theme.accent}" stroke-width="5"/>
      <!-- Đầu -->
      <circle cx="120" cy="95" r="46" fill="#fde68a" stroke="#0f172a" stroke-width="4"/>
      <!-- Mái tóc / Mũ đặc trưng -->
      <path d="M72 86 Q120 28 168 86 Q152 54 120 56 Q88 54 72 86 Z" fill="${theme.accent}" stroke="#0f172a" stroke-width="3.5"/>
      <!-- Mắt & biểu cảm -->
      <circle cx="103" cy="98" r="5" fill="#0f172a"/>
      <circle cx="137" cy="98" r="5" fill="#0f172a"/>
      <path d="M106 116 Q120 126 134 116" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Biểu tượng đặc trưng -->
      <text x="120" y="226" text-anchor="middle" font-size="28">${theme.badge}</text>
      <text x="120" y="268" text-anchor="middle" font-size="18" font-weight="900" fill="#ffffff" stroke="#0f172a" stroke-width="1">${char.shortName.toUpperCase()}</text>
    </svg>
  `.trim();
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function getCharVisualSrc(char) {
  return char.img && char.img.trim() !== "" ? char.img.trim() : getCharacterModelDataUrl(char);
}
function togglePause() {
  if (typeof isLocked !== "undefined" && isLocked) return;
  if (typeof isMatchEnded !== "undefined" && isMatchEnded) return;

  const btn = document.getElementById("pause-btn");

  if (!isPaused) {
    isPaused = true;

    // Lưu thời gian còn lại nếu có biến/hàm hỗ trợ
    if (typeof remainingMs === "number" && typeof pausedRemainingMs !== "undefined") {
      pausedRemainingMs = Math.max(0, remainingMs);
    }

    if (typeof stopTimer === "function") stopTimer();
    if (typeof bgm !== "undefined" && bgm && typeof bgm.stop === "function") {
      bgm.stop();
    }
    if (typeof setDisabled === "function") setDisabled(true);

    if (btn) {
      btn.textContent = "▶ Tiếp tục";
      btn.classList.add("paused");
    }
    if (logEl) logEl.textContent = "Đang tạm dừng trận đấu...";
  } else {
    isPaused = false;
    if (typeof setDisabled === "function") setDisabled(false);
    if (typeof bgm !== "undefined" && bgm && typeof bgm.start === "function") {
      bgm.start();
    }
    if (logEl) logEl.textContent = "Tiếp tục chiến đấu!";
    if (typeof startTimer === "function") {
      const resumeMs =
        typeof pausedRemainingMs === "number" && pausedRemainingMs > 0
          ? pausedRemainingMs
          : typeof QUESTION_TIME_MS !== "undefined"
          ? QUESTION_TIME_MS
          : 15000;
      startTimer(resumeMs);
    }

    const activeBtn = document.getElementById("pause-btn");
    if (activeBtn) {
      activeBtn.textContent = "⏸ Pause";
      activeBtn.classList.remove("paused");
    }
  }
}
window.togglePause = togglePause;
const LEADERBOARD_KEY = "math_arena_1v1_leaderboard_v1";
function resetBattleStateForRematch() {
  clearAllBattleLoops();

  // Reset chỉ số trận đấu (tên biến khớp với code của bạn)
  if (typeof currentScore !== "undefined") currentScore = 0;
  if (typeof score !== "undefined") score = 0;
  if (typeof currentCombo !== "undefined") currentCombo = 0;
  if (typeof maxCombo !== "undefined") maxCombo = 0;
  if (typeof isLocked !== "undefined") isLocked = false;
  if (typeof isGameOver !== "undefined") isGameOver = false;

  // Khôi phục HP 2 đấu sĩ
  if (selectedA && fighterA) fighterA.hp = fighterA.maxHp ?? selectedA.maxHp;
  if (selectedB && fighterB) fighterB.hp = fighterB.maxHp ?? selectedB.maxHp;

  if (typeof updateHpUI === "function") updateHpUI();
  if (typeof updateScoreUI === "function") updateScoreUI();
}
function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveScoreToLeaderboard(playerName, charName, score, maxCombo, won) {
  const list = loadLeaderboard();
  list.push({
    name: (playerName || charName || "Người chơi").trim().slice(0, 16),
    fighter: charName,
    score: Math.max(0, Math.round(score)),
    maxCombo: maxCombo || 0,
    result: won ? "Thắng" : "Thua",
    date: new Date().toLocaleDateString("vi-VN")
  });

  list.sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo);
  const top10 = list.slice(0, 10);
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top10));
  return top10;
}

function renderLeaderboardHtml() {
  const list = loadLeaderboard();
  if (!list.length) {
    return `<div class="lb-empty">Chưa có kỷ lục nào. Đấu một trận để ghi tên lên bảng xếp hạng!</div>`;
  }

  return `
    <table class="lb-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Người chơi</th>
          <th>Đấu sĩ</th>
          <th>Điểm</th>
          <th>Combo</th>
        </tr>
      </thead>
      <tbody>
        ${list
          .map(
            (item, i) => `
          <tr>
            <td>${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</td>
            <td>${item.name}</td>
            <td>${item.fighter}</td>
            <td><strong>${item.score}</strong></td>
            <td>x${item.maxCombo}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}
const SUPABASE_URL = "https://ugcpvgdetoxofxapwzcm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_yde2bmmODe3dT_AAUTdpUQ_SzG1CK98";
const LEADERBOARD_TABLE = "leaderboard";

function isSupabaseConfigured() {
  return (
    SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

async function submitScoreOnline({ playerName, fighterName, score, maxCombo, won }) {
  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "config" };
  }

  const cleanName = (playerName || fighterName || "Người chơi").trim().slice(0, 18);
  const playerKey = cleanName.toLowerCase();
  const safeScore = Math.max(0, Math.round(score || 0));
  const safeCombo = Math.max(0, Math.round(maxCombo || 0));

  // 1. Kiểm tra xem tên này đã có trên BXH chưa
  const checkUrl =
    `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}` +
    `?select=id,score,max_combo` +
    `&player_key=eq.${encodeURIComponent(playerKey)}` +
    `&limit=1`;

  const checkRes = await fetch(checkUrl, {
    headers: { apikey: SUPABASE_ANON_KEY }
  });

  if (!checkRes.ok) {
    return { ok: false, reason: "read_error" };
  }

  const existing = await checkRes.json();
  const prev = Array.isArray(existing) && existing.length ? existing[0] : null;

  // 2. Nếu đã có và điểm mới không cao hơn kỷ lục cũ thì không ghi đè
  if (prev && (safeScore < prev.score || (safeScore === prev.score && safeCombo <= prev.max_combo))) {
    return { ok: true, beaten: false, bestScore: prev.score };
  }

  const payload = {
    player_name: cleanName,
    player_key: playerKey,
    fighter: fighterName || "Unknown",
    score: safeScore,
    max_combo: safeCombo,
    result: won ? "Thắng" : "Thua"
  };

  // 3. Nếu đã có kỷ lục cũ thì PATCH cập nhật; chưa có thì POST mới
  const targetUrl = prev
    ? `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}?id=eq.${prev.id}`
    : `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}`;

  const saveRes = await fetch(targetUrl, {
    method: prev ? "PATCH" : "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Prefer: "return=minimal"
    },
    body: JSON.stringify(payload)
  });

  if (!saveRes.ok) {
    return { ok: false, reason: "write_error" };
  }

  return { ok: true, beaten: true, bestScore: safeScore };
}
async function fetchOnlineLeaderboard(limit = 10) {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const url =
    `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}` +
    `?select=id,player_name,fighter,score,max_combo,result,created_at` +
    `&order=score.desc,max_combo.desc,created_at.desc` +
    `&limit=${limit}`;

const res = await fetch(url, {
  headers: {
    apikey: SUPABASE_ANON_KEY
  }
});

  if (!res.ok) return [];
  const rows = await res.json();
  return Array.isArray(rows) ? rows : [];
}
async function renderOnlineLeaderboard(containerEl) {
  if (!containerEl) return;
  containerEl.innerHTML = `<div class="lb-loading">Đang tải bảng xếp hạng...</div>`;

  const rows = await fetchOnlineLeaderboard(10);
  if (!rows.length) {
    containerEl.innerHTML = `<div class="lb-empty">Chưa có điểm nào trên bảng xếp hạng.</div>`;
    return;
  }

  containerEl.innerHTML = `
    <table class="lb-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Người chơi</th>
          <th>Đấu sĩ</th>
          <th>Điểm</th>
          <th>Combo</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r, idx) => `
          <tr>
            <td>${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}</td>
            <td>${escapeHtml(r.player_name)}</td>
            <td>${escapeHtml(r.fighter)}</td>
            <td><strong>${r.score}</strong></td>
            <td>x${r.max_combo}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
currentScore = 0;
currentCombo = 0;
enemyCombo = 0;
maxComboInMatch = 0;
scoreSavedThisMatch = false;
// Đặt ở nhánh TRẢ LỜI ĐÚNG:

function finishMatch(won, titleText, subText) {
  lastMatchWon = Boolean(won);
  const scoreEl = document.getElementById("final-score");
  const comboEl = document.getElementById("final-combo");
  const statusEl = document.getElementById("score-status");
  const saveBtn = document.getElementById("submit-score-btn");

  if (scoreEl) scoreEl.textContent = String(currentScore);
  if (comboEl) comboEl.textContent = `x${maxComboInMatch}`;
  if (statusEl) statusEl.textContent = "";
  if (saveBtn) saveBtn.disabled = false;

  if (typeof showWinner === "function") {
    showWinner(titleText, subText);
  }
  refreshWinnerLeaderboard();
}

async function refreshWinnerLeaderboard() {
  const box = document.getElementById("winner-leaderboard-box");
  if (typeof renderOnlineLeaderboard === "function") {
    await renderOnlineLeaderboard(box);
  }
}

async function handleSaveScore() {
  const inputEl = document.getElementById("player-name-input");
  const statusEl = document.getElementById("score-status");
  const saveBtn = document.getElementById("submit-score-btn");

  if (scoreSavedThisMatch) {
    if (statusEl) statusEl.textContent = "Trận này đã lưu điểm rồi!";
    return;
  }

  const playerName = (
    (inputEl && inputEl.value) ||
    (selectedA && selectedA.shortName) ||
    "Người chơi"
  ).trim();

  if (saveBtn) saveBtn.disabled = true;
  if (statusEl) statusEl.textContent = "Đang gửi điểm lên bảng xếp hạng...";

  const res = await submitScoreOnline({
    playerName,
    fighterName: (selectedA && selectedA.shortName) || "Unknown",
    score: currentScore,
    maxCombo: maxComboInMatch,
    won: lastMatchWon
  });

  if (res.ok) {
    scoreSavedThisMatch = true;
    if (statusEl) {
      statusEl.textContent = res.beaten
        ? `Đã cập nhật kỷ lục ${res.bestScore} điểm cho "${playerName}"!`
        : `Chưa vượt kỷ lục cũ (${res.bestScore} điểm) của "${playerName}".`;
    }
    await refreshWinnerLeaderboard();
  } else {
    if (saveBtn) saveBtn.disabled = false;
    if (statusEl) {
      statusEl.textContent = "Chưa lưu được — kiểm tra lại SUPABASE_URL, ANON_KEY hoặc quyền Supabase.";
    }
  }
}

window.FX_TIMERS = window.FX_TIMERS || { target: null, self: null };

function ensureFxElements() {
  const host =
    document.querySelector(".fighters-stage") ||
    document.querySelector(".arena") ||
    document.body;

  if (host && getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }

  let targetEl = document.getElementById("fx-target-img");
  if (!targetEl && host) {
    targetEl = document.createElement("img");
    targetEl.id = "fx-target-img";
    targetEl.className = "fx-layer";
    targetEl.alt = "";
    host.appendChild(targetEl);
  }

  let selfEl = document.getElementById("fx-self-img");
  if (!selfEl && host) {
    selfEl = document.createElement("img");
    selfEl.id = "fx-self-img";
    selfEl.className = "fx-layer fx-layer--self";
    selfEl.alt = "";
    host.appendChild(selfEl);
  }

  return { targetEl, selfEl };
}

function getFighterEffectImg(fighter, type = "hit") {
  const eff = fighter?.effect || {};
  const shared = window.EFFECT_ASSETS || {};

  if (type === "crit") {
    return eff.critImg || eff.effectImg || shared.crit || shared.hit || "";
  }
  if (type === "heal") {
    return eff.healImg || shared.heal || "";
  }
  return eff.effectImg || eff.hitImg || shared.hit || "";
}

function clearAllFx() {
  clearTimeout(window.FX_TIMERS.target);
  clearTimeout(window.FX_TIMERS.self);
  window.FX_TIMERS.target = null;
  window.FX_TIMERS.self = null;

  const { targetEl, selfEl } = ensureFxElements();
  [targetEl, selfEl].forEach((el) => {
    if (!el) return;
    el.classList.remove("is-show", "fx-fly-a", "fx-fly-b");
  });
}

function preloadFighterEffects(fighter) {
  const eff = fighter?.effect || {};
  const shared = window.EFFECT_ASSETS || {};
  const urls = [
    eff.effectImg,
    eff.hitImg,
    eff.critImg,
    eff.healImg,
    shared.hit,
    shared.crit,
    shared.heal
  ].filter((u) => typeof u === "string" && u.trim() !== "");

  urls.forEach((url) => {
    const img = new Image();
    img.src = url.trim();
  });
}

function playFxOnSlot(slotKey, imgUrl, durationMs = 500, side = "a", isCrit = false) {
  const host =
    document.querySelector(".fighters-stage") ||
    document.querySelector(".arena") ||
    document.body;
  if (!host) return;

  if (getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }

  const slotId = slotKey === "self" ? "fx-self-img" : "fx-target-img";
  const extraCls = slotKey === "self" ? "fx-layer--self" : "";

  clearTimeout(window.FX_TIMERS[slotKey]);

  const oldEl = document.getElementById(slotId);
  if (oldEl) oldEl.remove();

  if (!imgUrl) return;

  const freshEl = document.createElement("img");
  freshEl.id = slotId;
  freshEl.className = `fx-layer ${extraCls} ${isCrit ? "fx-layer--crit" : ""}`.trim();
  freshEl.alt = "";
  freshEl.src = imgUrl;

  if (slotKey === "target") {
    freshEl.classList.add(side === "b" ? "fx-fly-b" : "fx-fly-a");
  }

  host.appendChild(freshEl);

  const showNow = () => {
    requestAnimationFrame(() => {
      freshEl.classList.add("is-show");
    });
  };

  if (typeof freshEl.decode === "function") {
    freshEl.decode().then(showNow).catch(showNow);
  } else {
    freshEl.onload = showNow;
    freshEl.onerror = showNow;
  }

  window.FX_TIMERS[slotKey] = setTimeout(() => {
    freshEl.classList.remove("is-show", "fx-fly-a", "fx-fly-b", "fx-layer--crit");
    freshEl.remove();
  }, durationMs);
}
window.preloadFighterEffects = preloadFighterEffects;
function triggerAttackEffects({
  attacker,
  defender,
  combo = 1,
  baseDmg = null,
  baseScore = 10,
  side = "a"
}) {
  const atkEff = attacker?.effect || {};
  const defEff = defender?.effect || {};

  const rawAtk = Number(baseDmg ?? attacker?.atk ?? 20);
  const critEvery = Number(atkEff.critEveryCombo ?? 0);
  const critMult = Number(atkEff.critMult ?? 1.4);
  const isCrit = critEvery > 0 && combo > 0 && combo % critEvery === 0;

  let dmg = isCrit ? rawAtk * critMult : rawAtk;
  const reduction = Math.min(0.8, Math.max(0, Number(defEff.damageReduction ?? 0)));
  dmg = Math.max(1, Math.round(dmg * (1 - reduction)));

  const healEvery = Number(atkEff.healEveryCombo ?? 0);
  const healAmount = Number(atkEff.healAmount ?? 0);
  const healed = healEvery > 0 && combo > 0 && combo % healEvery === 0 ? healAmount : 0;

  const scoreMult = Number(atkEff.scoreMult ?? 1);
  const gainedScore = Math.max(
    1,
    Math.round(baseScore * (Number.isFinite(scoreMult) ? scoreMult : 1))
  );

  const attackImg = getFighterEffectImg(attacker, isCrit ? "crit" : "hit");
const hitDurationMs = isCrit ? 1200 : 950;
playFxOnSlot("target", attackImg, hitDurationMs, side, isCrit);

if (healed > 0) {
  const healImg = getFighterEffectImg(attacker, "heal");
  playFxOnSlot("self", healImg, 900, side, false);
}

  return { dmg, healed, gainedScore, isCrit, label: atkEff.label || "" };
}

window.ensureFxElements = ensureFxElements;
window.getFighterEffectImg = getFighterEffectImg;
window.clearAllFx = clearAllFx;
window.playFxOnSlot = playFxOnSlot;
window.triggerAttackEffects = triggerAttackEffects;
(function ensureMatchPtsReward() {
  const GACHA_KEY = "quiz_battle_gacha_v1";
  let rewardedMatchToken = null;
  let matchCounter = 1;

  function getCurrentMatchToken() {
    return `${matchCounter}`;
  }

  function rewardPtsOnce(wonOverride = null) {
    const token = getCurrentMatchToken();
    if (rewardedMatchToken === token) return;
    rewardedMatchToken = token;

    const titleText = (document.getElementById("winner-title")?.textContent || "").toUpperCase();
    const won =
      typeof wonOverride === "boolean"
        ? wonOverride
        : !(titleText.includes("THUA") || titleText.includes("THẤT BẠI"));

    const sc =
      typeof currentScore === "number" ? currentScore :
      typeof score === "number" ? score :
      typeof window.score === "number" ? window.score : 0;

    const cb =
      typeof maxComboInMatch === "number" ? maxComboInMatch :
      typeof maxCombo === "number" ? maxCombo :
      typeof bestCombo === "number" ? bestCombo : 0;

    const diff =
      typeof currentDifficulty === "string" ? currentDifficulty :
      (window.currentDifficulty || window.difficulty || "easy");

    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
        coins: 250,
        tickets: 2,
        unlocked: ["nobita", "doraemon", "luffy"],
        stars: {}
      };

      const basePts = won ? 80 : 35;
      const scoreBonus = Math.floor(Math.max(0, sc) / 25);
      const comboBonus = Math.max(0, cb) * 10;
      const diffMult = String(diff).toLowerCase() === "hard" ? 1.5 : 1;
      const earnedPts = Math.round((basePts + scoreBonus + comboBonus) * diffMult);

      raw.coins = (Number(raw.coins) || 0) + earnedPts;

      let earnedTicket = false;
      if ((won && Math.random() < 0.35) || cb >= 5) {
        raw.tickets = (Number(raw.tickets) || 0) + 1;
        earnedTicket = true;
      }

      localStorage.setItem(GACHA_KEY, JSON.stringify(raw));

      const statusEl = document.getElementById("score-status");
      if (statusEl) {
        statusEl.textContent = `${won ? "Thắng trận" : "Thua trận"}: +${earnedPts} Pts Gacha${
          earnedTicket ? " và +1 Vé quay!" : "!"
        } (Tổng: ${raw.coins} Pts)`;
      }
    } catch (err) {
      console.error("Lỗi cộng Pts Gacha:", err);
    }
  }

  // Bọc finishMatch nếu hàm này tồn tại
  if (typeof window.finishMatch === "function") {
    const origFinishMatch = window.finishMatch;
    window.finishMatch = function (won, title, sub) {
      const res = origFinishMatch.apply(this, arguments);
      rewardPtsOnce(Boolean(won));
      return res;
    };
  }

  // Bọc resetGame để sang ván mới cho phép cộng Pts lại
  if (typeof window.resetGame === "function") {
    const origResetGame = window.resetGame;
    window.resetGame = function () {
      matchCounter++;
      return origResetGame.apply(this, arguments);
    };
  }

  // Dự phòng: nếu #winner-overlay hiện lên theo cách khác vẫn cộng Pts
  const overlay = document.getElementById("winner-overlay");
  if (overlay && typeof MutationObserver !== "undefined") {
    const obs = new MutationObserver(() => {
      if (!overlay.classList.contains("hidden")) {
        rewardPtsOnce(null);
      }
    });
    obs.observe(overlay, { attributes: true, attributeFilter: ["class"] });
  }
})();
window.grantGachaTest = function (pts = 1000, tickets = 5) {
  const KEY = "quiz_battle_gacha_v1";
  const data = JSON.parse(localStorage.getItem(KEY) || "null") || {
    coins: 250,
    tickets: 2,
    unlocked: ["nobita", "doraemon", "luffy"],
    stars: {}
  };

  data.coins = Math.max(0, (Number(data.coins) || 0) + Number(pts || 0));
  data.tickets = Math.max(0, (Number(data.tickets) || 0) + Number(tickets || 0));

  localStorage.setItem(KEY, JSON.stringify(data));
  if (typeof renderGachaHud === "function") renderGachaHud();
  if (typeof updateGachaUi === "function") updateGachaUi();
  return data;
};
function findFighterInGame(idOrObj) {
  const pool =
    (Array.isArray(window.CHARACTERS) && window.CHARACTERS) ||
    (typeof CHARACTERS !== "undefined" && Array.isArray(CHARACTERS) && CHARACTERS) ||
    (Array.isArray(window.FIGHTERS) && window.FIGHTERS) ||
    [];

  if (!idOrObj) return null;
  if (typeof idOrObj === "object" && idOrObj.id) {
    const found = pool.find((f) => f && f.id === idOrObj.id);
    return found ? { ...found, ...idOrObj } : { ...idOrObj };
  }
  return pool.find((f) => f && f.id === idOrObj) || null;
}

function syncPickedFightersFromStorage() {
  const urlParams = new URLSearchParams(window.location.search);
  let rawA = urlParams.get("a") || urlParams.get("aId");
  let rawB = urlParams.get("b") || urlParams.get("bId");
  let diff = urlParams.get("diff") || urlParams.get("difficulty");

  if (!rawA || !rawB || !diff) {
    try {
      const picked = JSON.parse(localStorage.getItem("quiz_battle_pick_v1") || "null");
      if (picked && typeof picked === "object") {
        rawA = rawA ?? picked.aId ?? picked.fighterA ?? picked.sideA ?? picked.a ?? null;
        rawB = rawB ?? picked.bId ?? picked.fighterB ?? picked.sideB ?? picked.b ?? null;
        diff = diff ?? picked.difficulty ?? null;
      }
    } catch (_) {}
  }

  const foundA = typeof findFighterInGame === "function" ? findFighterInGame(rawA) : null;
  const foundB = typeof findFighterInGame === "function" ? findFighterInGame(rawB) : null;

  if (foundA && typeof selectedA !== "undefined") selectedA = foundA;
  if (foundB && typeof selectedB !== "undefined") selectedB = foundB;
  if (diff && typeof currentDifficulty !== "undefined") currentDifficulty = diff;

  return Boolean(foundA || foundB);
}

const ARENA_FALLBACK_IMG =
  (Array.isArray(window.CHARACTERS) &&
    window.CHARACTERS.find((c) => c.battleImg && !String(c.battleImg).startsWith("..."))?.battleImg) ||
  (Array.isArray(window.CHARACTERS) && window.CHARACTERS[0]?.img) ||
  "";

function getSafeBattleImg(char) {
  const candidates = [char?.battleImg, char?.img, ARENA_FALLBACK_IMG];
  for (const raw of candidates) {
    const s = String(raw || "").trim();
    if (s && s !== "..." && !s.startsWith("...") && !s.includes("${")) {
      return s;
    }
  }
  return "";
}

function bindSafeImage(imgEl, char) {
  if (!imgEl) return;
  const targetSrc = getSafeBattleImg(char);
  imgEl.onerror = () => {
    if (ARENA_FALLBACK_IMG && imgEl.src !== ARENA_FALLBACK_IMG) {
      imgEl.src = ARENA_FALLBACK_IMG;
    } else {
      imgEl.style.visibility = "hidden";
    }
  };
  imgEl.style.visibility = "";
  if (targetSrc) {
    imgEl.src = targetSrc;
  } else {
    imgEl.style.visibility = "hidden";
  }
}

function applyArenaFighterImages() {
  const charA = typeof selectedA !== "undefined" ? selectedA : window.selectedA;
  const charB = typeof selectedB !== "undefined" ? selectedB : window.selectedB;

  // Tìm thẻ img của Phe A / Phe B theo id phổ biến hoặc alt/data attribute
  const imgA =
    document.getElementById("fighter-a-img") ||
    document.getElementById("img-a") ||
    document.getElementById("arena-img-a") ||
    document.querySelector('img[alt*="Fighter A" i], img[alt*="Phe A" i], [data-fighter="A"] img');

  const imgB =
    document.getElementById("fighter-b-img") ||
    document.getElementById("img-b") ||
    document.getElementById("arena-img-b") ||
    document.querySelector('img[alt*="Fighter B" i], img[alt*="Phe B" i], [data-fighter="B"] img');

  bindSafeImage(imgA, charA);
  bindSafeImage(imgB, charB);
}

syncPickedFightersFromStorage();
window.addEventListener("DOMContentLoaded", () => {
  syncPickedFightersFromStorage();
  applyArenaFighterImages();
  setTimeout(applyArenaFighterImages, 60);
});

if (typeof window.resetGame === "function") {
  const _origResetGameForPick = window.resetGame;
  window.resetGame = function () {
    syncPickedFightersFromStorage();
    const res = _origResetGameForPick.apply(this, arguments);
    if (typeof hpA !== "undefined" && selectedA?.maxHp) hpA = selectedA.maxHp;
    if (typeof hpB !== "undefined" && selectedB?.maxHp) hpB = selectedB.maxHp;
    if (typeof renderFighters === "function") renderFighters();
    if (typeof updateHP === "function") updateHP();
    applyArenaFighterImages();
    return res;
  };
}
