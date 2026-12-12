let currentScore = 0;
let currentCombo = 0;
let enemyCombo = 0;
let maxComboInMatch = 0;
let scoreSavedThisMatch = false;
let isMatchEnded = false;
let hasRewardedThisMatch = false;
let matchDropSequence = 1;
let lastMatchWon = false;
let lastDroppedEquipResult = null;
let gameDifficulty = window.gameDifficulty || "easy";
let timerId = null;

window.gameDifficulty = gameDifficulty;
window.matchDropSequence = matchDropSequence;

(function () {
  const nativeRefresh =
    typeof window.refreshWinnerLeaderboard === "function"
      ? window.refreshWinnerLeaderboard
      : null;

  window.refreshWinnerLeaderboard = function () {
    if (nativeRefresh) {
      return nativeRefresh.apply(this, arguments);
    }
    if (typeof window.renderOnlineLeaderboard === "function") {
      const box =
        document.getElementById("winner-leaderboard-box") ||
        document.getElementById("leaderboard-list") ||
        document.querySelector("#winner-overlay .lb-panel") ||
        document.querySelector("#winner-overlay [id*='leaderboard']");
      if (box) return window.renderOnlineLeaderboard(box);
    }
    if (typeof window.loadLeaderboard === "function") {
      return window.loadLeaderboard.apply(this, arguments);
    }
    if (typeof window.renderLeaderboard === "function") {
      return window.renderLeaderboard.apply(this, arguments);
    }
  };
})();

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

const SCORE_PER_DAMAGE = 0.35;      // ~35 điểm cho mỗi 100 sát thương gây ra
const HEAVY_HIT_THRESHOLD = 40;     // Ngưỡng đòn đánh được coi là dame to
const HEAVY_HIT_BONUS = 25;         // Thưởng thêm khi tung đòn dame to
const CRIT_DAMAGE_MULT = 1.2;       // Nhân thêm 20% điểm sát thương khi chí mạng

function computeDamageScaledScore(dmgAmount, { isCrit = false, combo = 1, baseScore = 0 } = {}) {
  const dmg = Math.max(0, Number(dmgAmount) || 0);
  const cb = Math.max(1, Number(combo) || 1);
  const diffMult = typeof getDifficultyMult === "function" ? getDifficultyMult() : 1;

  const comboMildBonus = 1 + Math.min(cb - 1, 10) * 0.025; // Tối đa +25% từ combo
  const critFactor = isCrit ? CRIT_DAMAGE_MULT : 1;
  const heavyBonus = dmg >= HEAVY_HIT_THRESHOLD ? HEAVY_HIT_BONUS : 0;

  const dmgScore = Math.round(
    (dmg * SCORE_PER_DAMAGE * comboMildBonus * critFactor + heavyBonus) * diffMult
  );

  return Math.max(0, Math.round(Number(baseScore) || 0)) + dmgScore;
}

function updateScoreUI() {
  window.currentScore = currentScore;
  const liveEl =
    document.getElementById("current-score") ||
    document.getElementById("score-value") ||
    document.getElementById("hud-score");
  if (liveEl) liveEl.textContent = String(currentScore);
  const finalEl = document.getElementById("final-score");
  if (finalEl) finalEl.textContent = String(currentScore);
}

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
    const totalGained = computeDamageScaledScore(result.dmg, {
      isCrit: Boolean(result.isCrit),
      combo,
      baseScore: result.gainedScore
    });
    currentScore += totalGained;
    updateScoreUI();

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
const MYTHICAL_BATTLE_STATE = {
  a: { shield: 0, strikes: 0, rebirthUsed: false },
  b: { shield: 0, strikes: 0, rebirthUsed: false }
};

function getMythicalKeys(char) {
  if (!char?.id || typeof window.EquipmentSystem?.getPassives !== "function") return new Set();
  return new Set(window.EquipmentSystem.getPassives(char.id).map((p) => p?.key).filter(Boolean));
}

function resetMythicalBattleState() {
  ["a", "b"].forEach((side) => {
    const char = side === "a" ? selectedA : selectedB;
    const keys = getMythicalKeys(char);
    const maxHp = Math.max(1, Number(char?.maxHp) || 100);
    MYTHICAL_BATTLE_STATE[side] = {
      shield: keys.has("aegis_ward") ? Math.round(maxHp * 0.18) : 0,
      strikes: 0,
      rebirthUsed: false
    };
  });
}

function applyMythicalDamageAndRebirth(targetSide, incomingDmg) {
  const st = MYTHICAL_BATTLE_STATE[targetSide] || { shield: 0, strikes: 0, rebirthUsed: false };
  const char = targetSide === "a" ? selectedA : selectedB;
  const maxHp = Math.max(1, Number(char?.maxHp) || 100);
  const keys = getMythicalKeys(char);

  let dmgLeft = Math.max(0, Number(incomingDmg) || 0);
  let absorbed = 0;
  if (st.shield > 0 && dmgLeft > 0) {
    absorbed = Math.min(st.shield, dmgLeft);
    st.shield -= absorbed;
    dmgLeft -= absorbed;
  }

  let curHp = targetSide === "a" ? hpA : hpB;
  curHp = Math.max(0, curHp - dmgLeft);

  let revivedAmount = 0;
  if (keys.has("phoenix_rebirth") && !st.rebirthUsed && curHp > 0 && curHp < maxHp * 0.3) {
    st.rebirthUsed = true;
    revivedAmount = Math.max(1, Math.round(maxHp * 0.25));
    curHp = Math.min(maxHp, curHp + revivedAmount);
  }

  if (targetSide === "a") hpA = curHp;
  else hpB = curHp;

  return { absorbed, revivedAmount };
}

function advanceMythicalAttackerShield(attackerSide) {
  const st = MYTHICAL_BATTLE_STATE[attackerSide];
  const char = attackerSide === "a" ? selectedA : selectedB;
  if (!st || !char) return 0;
  st.strikes += 1;
  const keys = getMythicalKeys(char);
  if (keys.has("aegis_ward") && st.strikes % 3 === 0) {
    const addShield = Math.max(1, Math.round((Number(char.maxHp) || 100) * 0.18));
    st.shield += addShield;
    return addShield;
  }
  return 0;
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
      <path d="M72 152 Q120 134 168 152 L176 212 L64 212 Z" fill="${m.shirt}" stroke="#0f172a" stroke-width="4"/>
      <rect x="82" y="210" width="32" height="36" rx="6" fill="${m.pants}" stroke="#0f172a" stroke-width="3.5"/>
      <rect x="126" y="210" width="32" height="36" rx="6" fill="${m.pants}" stroke="#0f172a" stroke-width="3.5"/>
      <circle cx="120" cy="96" r="44" fill="${headFill}" stroke="#0f172a" stroke-width="4"/>
      ${hairBlock}
      <circle cx="103" cy="96" r="5" fill="#0f172a"/>
      <circle cx="137" cy="96" r="5" fill="#0f172a"/>
      <path d="M106 115 Q120 125 134 115" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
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

const QUESTION_TIME_MS = 20000;
let startTime = 0;
let isLocked = true;

function prepareNewMatchTokenAndUi() {
  matchDropSequence += 1;
  window.matchDropSequence = matchDropSequence;
  hasRewardedThisMatch = false;
  scoreSavedThisMatch = false;
  isMatchEnded = false;
  window.isMatchEnded = false;
  lastDroppedEquipResult = null;
  window.lastDroppedEquipResult = null;
  lastMatchWon = false;
  window.lastMatchWon = undefined;
  window.EquipDropSystem?.resetMatchDropGuard?.();
  const leftBox = document.getElementById("left-endgame-drop-box");
  if (leftBox) leftBox.style.setProperty("display", "none", "important");
}

document.addEventListener("DOMContentLoaded", () => {
  const btnStart = document.getElementById("start-battle-btn");
  if (btnStart) {
    btnStart.addEventListener("click", safeEnterBattle);
  }

  document.querySelectorAll("button").forEach((btn) => {
    const label = (btn.textContent || "").trim().toLowerCase();
    if (label.includes("đấu lại") && btn.id !== "start-battle-btn") {
      btn.addEventListener("click", (e) => {
        prepareNewMatchTokenAndUi();
        safeEnterBattle(e);
      });
    }
  });
});

function safeEnterBattle(e) {
  if (e) e.preventDefault();
  prepareNewMatchTokenAndUi();

  try {
    if (typeof stopTimer === "function") stopTimer();
    if (typeof clearAllFx === "function") clearAllFx();

    currentScore = 0;
    currentCombo = 0;
    maxComboInMatch = 0;
    enemyCombo = 0;
    isMatchEnded = false;
    window.isMatchEnded = false;

    updateScoreUI();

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
      bgm.start(true);
    }

    if (typeof renderQuestion === "function") {
      renderQuestion();
    }
  } catch (err) {
    console.error("Lỗi khi vào đấu trường:", err);
    const errLog =
      typeof logEl !== "undefined" && logEl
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
    btnA.className = "char-option" + (selectedA?.id === char.id ? " active" : "");
    btnA.innerHTML = `
      ${char.img ? `<img src="${char.img}" alt="${char.shortName}">` : `<div style="width:54px;height:54px;border-radius:8px;background:#334155;display:grid;place-items:center;font-weight:bold;">${char.shortName[0]}</div>`}
      <span class="char-option-name">${char.shortName}</span>
    `;
    btnA.onclick = () => {
      selectedA = char;
      window.selectedA = char;
      renderPickerButtons();
    };
    pickAList.appendChild(btnA);

    const btnB = document.createElement("button");
    btnB.type = "button";
    btnB.className = "char-option" + (selectedB?.id === char.id ? " active" : "");
    btnB.innerHTML = `
      ${char.img ? `<img src="${char.img}" alt="${char.shortName}">` : `<div style="width:54px;height:54px;border-radius:8px;background:#334155;display:grid;place-items:center;font-weight:bold;">${char.shortName[0]}</div>`}
      <span class="char-option-name">${char.shortName}</span>
    `;
    btnB.onclick = () => {
      selectedB = char;
      window.selectedB = char;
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
    gameDifficulty = diff;
    window.gameDifficulty = diff;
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

function openCharacterSelect() {
  stopTimer();
  isLocked = true;
  if (winnerOverlay) winnerOverlay.classList.add("hidden");
  renderPickerButtons();
  if (selectScreen) selectScreen.classList.remove("hidden");
}

function getDifficultyMult() {
  return gameDifficulty === "hard" ? 2 : 1;
}
function updateTimerPreviewByDifficulty() {
  const ms = getQuestionTimeMs();
  if (timerText) timerText.textContent = `${(ms / 1000).toFixed(1)}s`;
  if (timerFill) {
    timerFill.style.width = "100%";
    timerFill.classList.remove("danger");
  }
}
function setDifficulty(mode) {
  updateTimerPreviewByDifficulty();
  gameDifficulty = mode === "hard" ? "hard" : "easy";
  window.gameDifficulty = gameDifficulty;
  window.currentDifficulty = gameDifficulty;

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
    const diffMult = getDifficultyMult();
    const rawScore = (80 + (currentCombo - 1) * 15 + Math.round(remainSec * 3)) * diffMult;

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

    currentScore += computeDamageScaledScore(result.dmg, {
      isCrit: Boolean(result.isCrit),
      combo: currentCombo,
      baseScore: result.gainedScore
    });
    updateScoreUI();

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
  prepareNewMatchTokenAndUi();
  currentScore = 0;
  currentCombo = 0;
  maxComboInMatch = 0;
  enemyCombo = 0;
  stopTimer();
  hpA = selectedA.maxHp || 100;
  hpB = selectedB.maxHp || 100;
  turnCount = 0;
  applySelectedCharacters();
  window.warmupMatchNow?.();
  updateHP();
  updateScoreUI();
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
    window.isMatchEnded = true;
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
    window.isMatchEnded = true;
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

function syncLeftEndgameDropBox(won, dropRes) {
  const overlayEl = document.getElementById("winner-overlay");
  let leftBox = document.getElementById("left-endgame-drop-box");
  if (!overlayEl || overlayEl.classList.contains("hidden")) {
    if (leftBox) leftBox.style.setProperty("display", "none", "important");
    return;
  }
  if (!leftBox) {
    leftBox = document.createElement("aside");
    leftBox.id = "left-endgame-drop-box";
    document.body.appendChild(leftBox);
  }

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const isNarrow = window.innerWidth < 1180;
  leftBox.style.cssText = isNarrow
    ? "position:fixed;left:12px;bottom:12px;width:min(250px,calc(100vw - 24px));z-index:2147483647;background:#181b2e;border:2px solid #ffd166;border-radius:14px;padding:12px;color:#f8fafc;box-shadow:0 12px 30px rgba(0,0,0,0.85);visibility:visible;opacity:1;"
    : "position:fixed;left:18px;top:50%;transform:translateY(-50%);width:255px;z-index:2147483647;background:#181b2e;border:2px solid #ffd166;border-radius:14px;padding:14px;color:#f8fafc;box-shadow:0 12px 30px rgba(0,0,0,0.85);visibility:visible;opacity:1;";

  if (!won) {
    leftBox.innerHTML = `<div style="font-size:14px;font-weight:900;color:#ffd166;margin-bottom:8px;">🎁 KẾT QUẢ RỚT ĐỒ</div><div style="font-size:12.5px;color:#cbd5e1;line-height:1.45;">Thua trận không rớt trang bị. Thắng đối thủ máy để có cơ hội rớt <strong>1 trang bị</strong>.</div>`;
  } else if (dropRes && dropRes.dropped && dropRes.item) {
    const eq = dropRes.item;
    const rarity = String(dropRes.rarity || eq.rarity || "common").toUpperCase();
    leftBox.innerHTML = `<div style="font-size:14px;font-weight:900;color:#ffd166;margin-bottom:10px;">🎁 ĐÃ RỚT 1 TRANG BỊ</div><div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:12px;border-radius:10px;background:rgba(74,222,128,0.1);border:1px solid rgba(74,222,128,0.4);"><img src="${esc(eq.img || "")}" alt="${esc(eq.name)}" style="width:64px;height:64px;object-fit:contain;border-radius:8px;background:rgba(0,0,0,0.35);padding:4px;" onerror="this.style.visibility='hidden'" /><div style="font-size:14px;font-weight:800;color:#fff;">${esc(eq.name)}</div><span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(255,209,102,0.2);color:#ffd166;">${esc(rarity)} ${dropRes.isNew ? "• MỚI" : "• ĐÃ CÓ"}</span><div style="font-size:12px;color:#fde68a;">${esc(eq.desc || "")}</div></div>`;
  } else {
    leftBox.innerHTML = `<div style="font-size:14px;font-weight:900;color:#ffd166;margin-bottom:8px;">🎁 KẾT QUẢ RỚT ĐỒ</div><div style="font-size:12.5px;color:#cbd5e1;line-height:1.45;">Trận này không rớt trang bị nào.</div>`;
  }

  leftBox.style.setProperty("display", "block", "important");
}

function finishMatch(won, titleText, subText) {
  lastMatchWon = Boolean(won);
  window.lastMatchWon = lastMatchWon;

  const scoreEl = document.getElementById("final-score");
  const comboEl = document.getElementById("final-combo");
  const statusEl = document.getElementById("score-status");
  const saveBtn = document.getElementById("submit-score-btn");

  if (scoreEl) scoreEl.textContent = String(currentScore);
  if (comboEl) comboEl.textContent = `x${maxComboInMatch}`;
  if (statusEl) statusEl.textContent = "";
  if (saveBtn) saveBtn.disabled = false;

  if (!hasRewardedThisMatch) {
    hasRewardedThisMatch = true;
    rewardGachaAfterMatch(lastMatchWon, currentScore, maxComboInMatch, gameDifficulty, matchDropSequence);

    if (lastMatchWon) {
      window.EquipDropSystem?.resetMatchDropGuard?.();
      lastDroppedEquipResult =
        window.EquipDropSystem?.rollOnceForMatch?.({
          difficulty: gameDifficulty,
          enemyChar: selectedB,
          matchToken: matchDropSequence
        }) ||
        window.EquipDropSystem?.roll?.({
          difficulty: gameDifficulty,
          enemyChar: selectedB
        }) ||
        null;
    } else {
      lastDroppedEquipResult = null;
    }
  }

  window.lastDroppedEquipResult = lastDroppedEquipResult;

  if (typeof showWinner === "function") {
    showWinner(titleText, subText);
  }

  syncLeftEndgameDropBox(lastMatchWon, lastDroppedEquipResult);
  window.refreshWinnerLeaderboard?.();
}

const GACHA_STORAGE_KEY = "quiz_battle_gacha_v1";
let lastRewardedMatchToken = null;

function rewardGachaAfterMatch(won, score = 0, maxCombo = 0, difficulty = "easy", matchToken = matchDropSequence) {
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
function getQuestionTimeMs() {
  const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";
  if (typeof window.getTimeLimitByDifficulty === "function") {
    return window.getTimeLimitByDifficulty(diff);
  }
  // Mặc định: Dễ = 10000ms (10s), Khó = 15000ms (15s) -> đổi số tùy ý
  return diff === "hard" ? 15000 : 10000;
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

  startTimer(getQuestionTimeMs());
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
  clearAllBattleLoops();
  prepareNewMatchTokenAndUi();
  currentScore = 0;
  currentCombo = 0;
  maxComboInMatch = 0;
  enemyCombo = 0;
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
  updateScoreUI();
  if (selectedA && typeof preloadFighterEffects === "function") preloadFighterEffects(selectedA);
  if (selectedB && typeof preloadFighterEffects === "function") preloadFighterEffects(selectedB);
  if (winnerOverlay) winnerOverlay.classList.add("hidden");
  if (selectScreen) selectScreen.classList.add("hidden");
  if (logEl && selectedA && selectedB) {
    logEl.textContent = `Trận mới: ${selectedA.shortName} (${maxHpA} HP) vs ${selectedB.shortName} (${maxHpB} HP)!`;
  }

  if (typeof bgm !== "undefined" && bgm && typeof bgm.start === "function") {
    bgm.start(true);
  }
  renderQuestion();
}

renderPickerButtons();

function togglePause() {
  if (typeof isLocked !== "undefined" && isLocked) return;
  if (typeof isMatchEnded !== "undefined" && isMatchEnded) return;

  const btn = document.getElementById("pause-btn");

  if (!isPaused) {
    isPaused = true;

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
      bgm.start(false);
    }
    if (logEl) logEl.textContent = "Tiếp tục chiến đấu!";
    if (typeof startTimer === "function") {
      const resumeMs =
        typeof pausedRemainingMs === "number" && pausedRemainingMs > 0
          ? pausedRemainingMs
          : QUESTION_TIME_MS;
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

const SUPABASE_URL = "https://ugcpvgdetoxofxapwzcm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_yde2bmmODe3dT_AAUTdpUQ_SzG1CK98";
const LEADERBOARD_TABLE = "leaderboard";
const LOCAL_LB_KEY = "quiz_battle_local_leaderboard_v1";

function isSupabaseConfigured() {
  return (
    SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

function readLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LOCAL_LB_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function writeLocalLeaderboard(entry) {
  try {
    const list = readLocalLeaderboard();
    list.push(entry);
    list.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(list.slice(0, 20)));
  } catch (_) {}
}

function normalizeLeaderboardRow(row) {
  const rawCombo = row.combo ?? row.max_combo ?? 1;
  const comboStr = String(rawCombo).startsWith("x") ? String(rawCombo) : `x${Number(rawCombo) || 1}`;
  return {
    player_name: row.player_name ?? row.name ?? "Người chơi",
    fighter: row.fighter ?? row.character ?? "—",
    score: Number(row.score ?? 0),
    combo: comboStr
  };
}

async function fetchOnlineLeaderboard(limit = 10) {
  if (!isSupabaseConfigured()) return [];

  const endpoints = [
    `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}?select=*&order=score.desc&limit=${limit}`,
    `${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}?select=*&limit=${limit}`
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        }
      });
      if (!res.ok) continue;
      const rows = await res.json();
      if (Array.isArray(rows)) {
        return rows
          .map(normalizeLeaderboardRow)
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);
      }
    } catch (_) {}
  }

  return [];
}

async function submitScoreOnline({ playerName, fighterName, score, maxCombo, won }) {
  const cleanName = (playerName || fighterName || "Người chơi").trim().slice(0, 18);
  const safeScore = Math.max(0, Math.round(Number(score) || 0));
  const safeCombo = Math.max(0, Math.round(Number(maxCombo) || 0));
  const localEntry = {
    player_name: cleanName,
    fighter: fighterName || "Unknown",
    score: safeScore,
    combo: `x${Math.max(1, safeCombo)}`
  };
  writeLocalLeaderboard(localEntry);

  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "config" };
  }

  const headers = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    Prefer: "return=representation"
  };

  const payloads = [
    {
      player_name: cleanName,
      player_key: cleanName.toLowerCase(),
      fighter: fighterName || "Unknown",
      score: safeScore,
      max_combo: safeCombo,
      result: won ? "Thắng" : "Thua"
    },
    {
      player_name: cleanName,
      fighter: fighterName || "Unknown",
      score: safeScore,
      combo: `x${Math.max(1, safeCombo)}`
    },
    {
      player_name: cleanName,
      score: safeScore
    }
  ];

  for (const body of payloads) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${LEADERBOARD_TABLE}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
      });
      if (res.ok) {
        return { ok: true, beaten: true, bestScore: safeScore };
      }
    } catch (_) {}
  }

  return { ok: false, reason: "write_error" };
}

function findLeaderboardMount() {
  const candidates = [
    document.getElementById("winner-leaderboard-box"),
    document.getElementById("leaderboard-list"),
    document.getElementById("winner-leaderboard"),
    document.getElementById("leaderboard-body"),
    document.querySelector("#winner-overlay .lb-panel"),
    document.querySelector("#winner-overlay [id*='leaderboard']"),
    document.querySelector("#winner-overlay .leaderboard")
  ];
  for (const el of candidates) {
    if (el) return el;
  }

  const overlay = document.getElementById("winner-overlay");
  if (!overlay) return null;
  for (const box of overlay.querySelectorAll("div, section")) {
    const txt = (box.textContent || "").toUpperCase();
    if (txt.includes("BẢNG XẾP HẠNG") && box.children.length >= 2) {
      return box.lastElementChild;
    }
  }
  return null;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function renderOnlineLeaderboard(containerEl = findLeaderboardMount()) {
  if (!containerEl) return;
  containerEl.innerHTML = `<div class="lb-loading">Đang tải bảng xếp hạng...</div>`;

  let rows = await fetchOnlineLeaderboard(10);
  let fromLocal = false;

  if (!rows.length) {
    rows = readLocalLeaderboard()
      .map(normalizeLeaderboardRow)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    fromLocal = true;
  }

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
            <td>${escapeHtml(r.combo)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
    ${fromLocal ? `<div style="font-size:11px;color:#94a3b8;text-align:right;margin-top:4px;">Đang hiển thị bản lưu cục bộ</div>` : ""}
  `;
}

window.refreshWinnerLeaderboard = function () {
  return renderOnlineLeaderboard(findLeaderboardMount());
};

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const label = (btn.textContent || "").trim().toLowerCase();

  if (btn.id === "submit-score-btn" || label.includes("lưu điểm")) {
    const nameInput =
      document.getElementById("player-name-input") ||
      document.querySelector("#winner-overlay input[type='text']");
    const playerName = (nameInput?.value || "").trim() || "Người chơi";
    const score = Number(document.getElementById("final-score")?.textContent || currentScore || 0);
    const comboNum = parseInt(
      String(document.getElementById("final-combo")?.textContent || maxComboInMatch || 0).replace(/\D+/g, ""),
      10
    ) || 0;
    const fighter = selectedA?.shortName || selectedA?.name || selectedA?.id || "Đấu sĩ";

    const res = await submitScoreOnline({
      playerName,
      fighterName: fighter,
      score,
      maxCombo: comboNum,
      won: Boolean(lastMatchWon)
    });

    const statusEl = document.getElementById("score-status");
    if (statusEl) {
      statusEl.textContent = res.ok
        ? "Đã lưu điểm lên BXH Online!"
        : "Đã lưu điểm cục bộ (kiểm tra quyền RLS/cột trên Supabase nếu chưa lên online).";
    }
    await window.refreshWinnerLeaderboard();
  } else if (label.includes("tải lại") || btn.id === "refresh-leaderboard-btn") {
    await window.refreshWinnerLeaderboard();
  }
});

window.grantGachaTest = function (pts = 1000, tickets = 5) {
  const data = JSON.parse(localStorage.getItem(GACHA_STORAGE_KEY) || "null") || {
    coins: 250,
    tickets: 2,
    unlocked: ["nobita", "doraemon", "luffy"],
    stars: {}
  };

  data.coins = Math.max(0, (Number(data.coins) || 0) + Number(pts || 0));
  data.tickets = Math.max(0, (Number(data.tickets) || 0) + Number(tickets || 0));

  localStorage.setItem(GACHA_STORAGE_KEY, JSON.stringify(data));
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

setInterval(() => {
  const overlay = document.getElementById("winner-overlay");
  if (overlay && !overlay.classList.contains("hidden")) {
    syncLeftEndgameDropBox(Boolean(window.lastMatchWon), window.lastDroppedEquipResult ?? null);
  } else {
    const box = document.getElementById("left-endgame-drop-box");
    if (box) box.style.setProperty("display", "none", "important");
  }
}, 250);

window.addEventListener("resize", () => {
  syncLeftEndgameDropBox(Boolean(window.lastMatchWon), window.lastDroppedEquipResult ?? null);
});