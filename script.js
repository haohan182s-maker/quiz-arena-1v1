let currentScore = 0;
let currentCombo = 0;
let enemyCombo = 0;
let maxComboInMatch = 0;
let scoreSavedThisMatch = false;
let isMatchEnded = false;
let hasRewardedThisMatch = false;
let gameDifficulty = window.gameDifficulty || "easy";
let timerId = null;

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
window.gameDifficulty = gameDifficulty;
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
let startTime = 0;
let isLocked = true; // Chờ chọn nhân vật xong mới mở khóa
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
    if (typeof isMatchEnded !== "undefined") {
  isMatchEnded = false;
}
window.isMatchEnded = false;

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

gameDifficulty = window.gameDifficulty || gameDifficulty || "easy";
window.gameDifficulty = gameDifficulty;

function getDifficultyMult() {
  return gameDifficulty === "hard" ? 2 : 1;
}

function setDifficulty(mode) {
  gameDifficulty = mode === "hard" ? "hard" : "easy";
  window.gameDifficulty = gameDifficulty;

  const easyBtn = document.getElementById("diff-easy-btn");
  const hardBtn = document.getElementById("diff-hard-btn");

  if (easyBtn) easyBtn.classList.toggle("active", gameDifficulty === "easy");
  if (hardBtn) hardBtn.classList.toggle("active", gameDifficulty === "hard");
}
window.setDifficulty = setDifficulty;
function startTimer(customMs = null) {
  stopTimer();
  const bonusMs = Math.max(0, Number(selectedA?.effect?.bonusTimeSec || 0)) * 1000;
  const baseMs = customMs ?? QUESTION_TIME_MS;
  const totalMs = Math.max(1000, Number(baseMs) + bonusMs);

  startTime = performance.now();
  if (timerFill) {
    timerFill.style.width = "100%";
    timerFill.classList.remove("danger");
  }
  if (timerText) {
    timerText.textContent = (totalMs / 1000).toFixed(1) + "s";
  }

  timerId = setInterval(() => {
    if (isLocked || (typeof isPaused !== "undefined" && isPaused)) return;
    const elapsed = performance.now() - startTime;
    const remain = Math.max(0, totalMs - elapsed);
    const pct = (remain / totalMs) * 100;

    if (timerFill) {
      timerFill.style.width = pct.toFixed(1) + "%";
      if (remain <= 3000) {
        timerFill.classList.add("danger");
      }
    }
    if (timerText) {
      timerText.textContent = (remain / 1000).toFixed(1) + "s";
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
const GACHA_STORAGE_KEY = "quiz_battle_gacha_v1";
let currentMatchToken = 1;
let lastRewardedMatchToken = null;

function rewardGachaAfterMatch(won, score = 0, maxCombo = 0, difficulty = "easy", matchToken = currentMatchToken) {
  if (lastRewardedMatchToken === matchToken) {
    return null;
  }
  lastRewardedMatchToken = matchToken;

  try {
    const raw = JSON.parse(localStorage.getItem(GACHA_STORAGE_KEY) || "null") || {
      coins: 250,
      tickets: 2,
      unlocked: ["nobita", "doraemon", "luffy"],
      stars: {}
    };

    const basePts = won ? 80 : 35;
    const scoreBonus = Math.floor(Math.max(0, Number(score) || 0) / 25);
    const comboBonus = Math.max(0, Number(maxCombo) || 0) * 10;
    const diffMult = String(difficulty || "").toLowerCase() === "hard" ? 1.5 : 1;

    const earnedPts = Math.round((basePts + scoreBonus + comboBonus) * diffMult);
    raw.coins = (Number(raw.coins) || 0) + earnedPts;

    let earnedTicket = false;
    if ((won && Math.random() < 0.35) || (Number(maxCombo) || 0) >= 5) {
      raw.tickets = (Number(raw.tickets) || 0) + 1;
      earnedTicket = true;
    }

    localStorage.setItem(GACHA_STORAGE_KEY, JSON.stringify(raw));

    const statusEl = document.getElementById("score-status");
    if (statusEl) {
      statusEl.textContent = `${won ? "Thắng trận" : "Thua trận"}: +${earnedPts} Pts Gacha${
        earnedTicket ? " và +1 Vé quay!" : "!"
      } (Tổng: ${raw.coins} Pts)`;
    }

    return { earnedPts, earnedTicket, totalCoins: raw.coins };
  } catch (err) {
    lastRewardedMatchToken = null;
    console.error("Lỗi cộng Pts Gacha:", err);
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
function renderQuestion() {
  isLocked = false;
  isPaused = false;

  const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";
  const generator =
    typeof window.generateGrade6Question === "function"
      ? window.generateGrade6Question
      : typeof window.generateQuestionByDifficulty === "function"
      ? window.generateQuestionByDifficulty
      : typeof generateHardFractionQuestion === "function" && diff === "hard"
      ? generateHardFractionQuestion
      : typeof generateEasyArithmeticQuestion === "function"
      ? generateEasyArithmeticQuestion
      : null;

  if (generator) {
    currentQuestion = generator(diff);
  } else {
    // Fallback dự phòng tối thiểu để trận đấu vẫn chạy được
    const a = Math.floor(Math.random() * 20) + 5;
    const b = Math.floor(Math.random() * 20) + 5;
    const ans = String(a + b);
    const opts = [ans, String(a + b + 1), String(a + b - 1), String(a + b + 2)];
    currentQuestion = {
      text: `${a} + ${b} = ?`,
      options: opts,
      correctIndex: 0
    };
  }

  if (qEl) qEl.textContent = `Câu ${turnCount + 1}: ${currentQuestion.text}`;
  if (ansBox) {
    ansBox.innerHTML = "";
    currentQuestion.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ans-btn";
      btn.textContent = opt;
      btn.onclick = () => onSelect(idx);
      ansBox.appendChild(btn);
    });
  }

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