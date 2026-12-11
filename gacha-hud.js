(function () {
  const STORAGE_KEY = "quiz_battle_gacha_v1";
  const PULL_COST = 100;

  const RARITY_WEIGHTS = {
    R: 80,     // 80%
    SR: 18,    // 18%
    SSR: 2     // 2%
  };

  function isValidAssetUrl(url) {
    const s = String(url || "").trim();
    if (!s) return false;
    if (s === "..." || s.startsWith("...")) return false;
    if (s.includes("${")) return false;
    return true;
  }

  function isCharacterReady(char) {
    if (!char || !char.id) return false;
    return isValidAssetUrl(char.img) && isValidAssetUrl(char.battleImg);
  }

  function inferRarity(char) {
    if (char && typeof char.rarity === "string" && RARITY_WEIGHTS[char.rarity.toUpperCase()]) {
      return char.rarity.toUpperCase();
    }
    const power = (Number(char?.atk) || 0) * 4 + (Number(char?.maxHp) || 0);
    if (power >= 440) return "SSR";
    if (power >= 370) return "SR";
    return "R";
  }

  function getRoster() {
    const list = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    return list.map((c) => {
      const rarity = inferRarity(c);
      const weight =
        typeof c.gachaWeight === "number" && c.gachaWeight > 0
          ? c.gachaWeight
          : RARITY_WEIGHTS[rarity] || 20;
      return { ...c, rarity, _weight: weight };
    });
  }

  const state = loadState();

  function loadState() {
    const baseList = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const defaultUnlocked = baseList.slice(0, 3).map((c) => c.id);
    const fallback = {
      coins: 250,
      tickets: 2,
      unlocked: defaultUnlocked.length ? defaultUnlocked : ["nobita", "doraemon"],
      stars: {}
    };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!raw) return fallback;
      const validIds = new Set(baseList.map((c) => c.id));
      const cleanUnlocked = Array.isArray(raw.unlocked)
        ? raw.unlocked.filter((id) => validIds.has(id))
        : [];
      return {
        coins: typeof raw.coins === "number" ? raw.coins : fallback.coins,
        tickets: typeof raw.tickets === "number" ? raw.tickets : fallback.tickets,
        unlocked: cleanUnlocked.length ? cleanUnlocked : fallback.unlocked,
        stars: raw.stars && typeof raw.stars === "object" ? raw.stars : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getScaledStats(char) {
    const star = state.stars[char.id] || 0;
    const mult = 1 + star * 0.08;
    const scaledMaxHp = char.maxHp === 1 ? 1 : Math.round(char.maxHp * mult);
    const scaledAtk = Math.round(char.atk * mult);
    return { star, scaledMaxHp, scaledAtk };
  }

  function applyStarsToCharacters() {
    const roster = getRoster();
    roster.forEach((base) => {
      const target = (window.CHARACTERS || []).find((c) => c.id === base.id);
      if (!target) return;
      const { scaledMaxHp, scaledAtk } = getScaledStats(base);
      target.maxHp = scaledMaxHp;
      target.atk = scaledAtk;
      target.rarity = base.rarity;
    });
  }

  function pickRarity(availableRarities) {
    const entries = Object.entries(RARITY_WEIGHTS).filter(
      ([r, w]) => w > 0 && availableRarities.has(r)
    );
    if (!entries.length) return "R";

    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = Math.random() * total;
    for (const [rarity, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return rarity;
    }
    return entries[entries.length - 1][0];
  }

  function pickWeightedItem(items) {
    if (!items.length) return null;
    const weights = items.map((it) =>
      typeof it.gachaWeight === "number" && it.gachaWeight > 0 ? it.gachaWeight : 1
    );
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function rollFromPool(pool) {
    if (!Array.isArray(pool) || !pool.length) return null;

    const byRarity = new Map();
    for (const item of pool) {
      const r = item.rarity || "R";
      if (!byRarity.has(r)) byRarity.set(r, []);
      byRarity.get(r).push(item);
    }

    const chosenRarity = pickRarity(new Set(byRarity.keys()));
    const candidates = byRarity.get(chosenRarity) || pool;
    return pickWeightedItem(candidates);
  }

  function rollChar(roster) {
    const readyPool = roster.filter(isCharacterReady);
    const candidates = readyPool.length ? readyPool : roster;
    return rollFromPool(candidates);
  }

  function pullGacha() {
    const roster = getRoster();
    if (!roster.length) return { ok: false, msg: "Chưa có tướng nào trong danh sách!" };

    const unlockedPool = roster.filter((item) => state.unlocked.includes(item.id));
    const candidates = unlockedPool.length ? unlockedPool : roster;

    if (state.tickets > 0) {
      state.tickets -= 1;
    } else if (state.coins >= PULL_COST) {
      state.coins -= PULL_COST;
    } else {
      return { ok: false, msg: "Không đủ vé hoặc điểm Gacha (cần 100 pts)!" };
    }

    const picked = rollChar(candidates);
    const isNew = !state.unlocked.includes(picked.id);
    if (isNew) {
      state.unlocked.push(picked.id);
      state.stars[picked.id] = 0;
    } else {
      state.stars[picked.id] = (state.stars[picked.id] || 0) + 1;
    }

    applyStarsToCharacters();
    saveState();
    return {
      ok: true,
      picked,
      isNew,
      star: state.stars[picked.id] || 0
    };
  }

  let activeSlot = "A";

  function updateSlotTabs() {
    const a = document.getElementById("hud-slot-a");
    const b = document.getElementById("hud-slot-b");
    if (a) a.classList.toggle("is-active", activeSlot === "A");
    if (b) b.classList.toggle("is-active", activeSlot === "B");
  }

  function renderPreview(elId, char, label, roster) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!char) {
      el.innerHTML = `<div class="vs-empty">Chưa chọn ${label}</div>`;
      return;
    }
    const base = roster.find((r) => r.id === char.id) || char;
    const rarity = base.rarity || "R";
    const star = state.stars[char.id] || 0;
    el.innerHTML = `
      <div class="vs-rarity vs-rarity--${rarity}">${rarity} ${star > 0 ? "★" + star : ""}</div>
      <img src="${char.img}" alt="${char.name}" />
      <div class="vs-name">${char.name}</div>
      <div class="vs-stats">HP ${char.maxHp} • ATK ${char.atk} • Crit ${char.effect?.critMult || 1.5}x</div>
      <div class="vs-skill">${char.effect?.label || ""}</div>
    `;
  }

  function ensureHUD() {
    // Đặt nút Menu ngay trong .vs-actions của ensureHUD()
const menuLink = document.createElement("a");
menuLink.href = "./index.html"; // đổi thành tên file menu của bạn nếu khác
menuLink.textContent = "🏠 Menu";
menuLink.className = "vs-btn";
menuLink.style.cssText =
  "display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;" +
  "border:1px solid rgba(255,209,102,.45);background:rgba(255,209,102,.14);" +
  "color:#ffd166;font-weight:800;text-decoration:none;cursor:pointer;margin-right:6px;";

const gachaBtnEl = document.getElementById("hud-gacha-btn");
if (gachaBtnEl && gachaBtnEl.parentNode) {
  gachaBtnEl.parentNode.insertBefore(menuLink, gachaBtnEl);
}
    const hostScreen = document.getElementById("char-select-screen");
    if (!hostScreen || document.getElementById("vs-arcade-hud")) return;

    const hud = document.createElement("div");
    hud.id = "vs-arcade-hud";
    hud.innerHTML = `
      <div class="vs-topbar">
        <div class="vs-currency">
          <span id="hud-coins">Pts: 0</span>
          <span id="hud-tickets">Vé: 0</span>
        </div>
        <div class="vs-actions">
          <button type="button" id="hud-gacha-btn" class="vs-btn vs-btn--gacha">Quay Gacha (100 pts / 1 vé)</button>
          <button type="button" id="hud-slot-a" class="vs-slot-tab is-active">Chọn Phe A</button>
          <button type="button" id="hud-slot-b" class="vs-slot-tab">Chọn Phe B</button>
        </div>
      </div>

      <div class="vs-stage">
        <div class="vs-card" id="vs-preview-a"></div>
        <div class="vs-emblem">VS</div>
        <div class="vs-card" id="vs-preview-b"></div>
      </div>

      <div id="gacha-result-banner" class="gacha-banner hidden"></div>
      <div id="vs-roster-grid" class="vs-roster-grid"></div>

      <div class="vs-footer-bar">
        <div class="vs-diff-group">
          <button type="button" id="hud-diff-easy" class="vs-diff-btn">🌱 Dễ (x1)</button>
          <button type="button" id="hud-diff-hard" class="vs-diff-btn">🔥 Khó (x2)</button>
        </div>
        <button type="button" id="hud-enter-battle-btn" class="vs-enter-btn">⚔️ Vào đấu trường</button>
      </div>
    `;

    hostScreen.prepend(hud);

    document.getElementById("hud-slot-a").onclick = () => {
      activeSlot = "A";
      updateSlotTabs();
    };
    document.getElementById("hud-slot-b").onclick = () => {
      activeSlot = "B";
      updateSlotTabs();
    };

    document.getElementById("hud-gacha-btn").onclick = () => {
      const res = pullGacha();
      const banner = document.getElementById("gacha-result-banner");
      if (!banner) return;
      banner.classList.remove("hidden");
      if (!res.ok) {
        banner.textContent = res.msg;
        return;
      }
      banner.textContent = res.isNew
        ? `MỞ KHÓA MỚI [${res.picked.rarity}] ${res.picked.name}!`
        : `TRÙNG TƯỚNG [${res.picked.rarity}] ${res.picked.name} — Nâng lên ★${res.star} (+8% HP/ATK)!`;

      const live = (window.CHARACTERS || []).find((c) => c.id === res.picked.id);
      if (live) {
        if (activeSlot === "A") window.selectedA = live;
        else window.selectedB = live;
      }
      renderHUD();
    };

    const syncDiffButtons = () => {
      const mode = (window.currentDifficulty || window.difficulty || "easy").toLowerCase();
      document.getElementById("hud-diff-easy")?.classList.toggle("is-active", mode !== "hard");
      document.getElementById("hud-diff-hard")?.classList.toggle("is-active", mode === "hard");
    };

    document.getElementById("hud-diff-easy").onclick = () => {
      const origEasy = Array.from(hostScreen.querySelectorAll("button")).find((b) =>
        (b.textContent || "").toLowerCase().includes("dễ")
      );
      if (origEasy) origEasy.click();
      window.currentDifficulty = "easy";
      syncDiffButtons();
    };

    document.getElementById("hud-diff-hard").onclick = () => {
      const origHard = Array.from(hostScreen.querySelectorAll("button")).find((b) =>
        (b.textContent || "").toLowerCase().includes("khó")
      );
      if (origHard) origHard.click();
      window.currentDifficulty = "hard";
      syncDiffButtons();
    };

    document.getElementById("hud-enter-battle-btn").onclick = () => {
      if (typeof window.safeEnterBattle === "function") {
        window.safeEnterBattle();
        return;
      }
      const origStart = document.getElementById("start-battle-btn");
      if (origStart) origStart.click();
    };

    syncDiffButtons();
  }

  function renderHUD() {
    ensureHUD();
    applyStarsToCharacters();
    const roster = getRoster();
    const validIds = new Set(roster.map((r) => r.id));

    if (!window.selectedA || !validIds.has(window.selectedA.id)) {
      window.selectedA = (window.CHARACTERS || [])[0] || null;
    }
    if (!window.selectedB || !validIds.has(window.selectedB.id)) {
      window.selectedB = (window.CHARACTERS || [])[1] || (window.CHARACTERS || [])[0] || null;
    }

    const coinsEl = document.getElementById("hud-coins");
    const ticketsEl = document.getElementById("hud-tickets");
    if (coinsEl) coinsEl.textContent = `Pts: ${state.coins}`;
    if (ticketsEl) ticketsEl.textContent = `Vé: ${state.tickets}`;

    renderPreview("vs-preview-a", window.selectedA, "Phe A", roster);
    renderPreview("vs-preview-b", window.selectedB, "Phe B", roster);
    updateSlotTabs();

    const grid = document.getElementById("vs-roster-grid");
    if (!grid) return;
    grid.innerHTML = "";

    roster.forEach((item) => {
      const unlocked = state.unlocked.includes(item.id);
      const star = state.stars[item.id] || 0;
      const isPickedA = window.selectedA?.id === item.id;
      const isPickedB = window.selectedB?.id === item.id;

      const card = document.createElement("button");
      card.type = "button";
      card.className = `roster-item rarity-${item.rarity} ${unlocked ? "" : "is-locked"} ${isPickedA ? "picked-a" : ""} ${isPickedB ? "picked-b" : ""}`;
      card.innerHTML = `
        <span class="r-badge">${item.rarity}${star ? " ★" + star : ""}</span>
        <img src="${item.img}" alt="${item.name}" />
        <strong>${item.name}</strong>
        <small>${unlocked ? `HP ${item.maxHp} | ATK ${item.atk}` : "Chưa mở (Quay Gacha)"}</small>
      `;

      card.onclick = () => {
        if (!unlocked) {
          const banner = document.getElementById("gacha-result-banner");
          if (banner) {
            banner.classList.remove("hidden");
            banner.textContent = `${item.name} chưa mở khóa — bấm "Quay Gacha" để thử vận may!`;
          }
          return;
        }
        const liveChar = (window.CHARACTERS || []).find((c) => c.id === item.id) || item;
        if (activeSlot === "A") {
          window.selectedA = liveChar;
          activeSlot = "B";
        } else {
          window.selectedB = liveChar;
          activeSlot = "A";
        }
        renderHUD();
      };

      grid.appendChild(card);
    });
  }

  window.GachaSystem = {
    pull: pullGacha,
    rewardMatch(won, score = 0) {
      const gainedCoins = (won ? 80 : 30) + Math.floor(score / 25);
      state.coins += gainedCoins;
      if (won && Math.random() < 0.35) state.tickets += 1;
      saveState();
      renderHUD();
      return gainedCoins;
    },
    getState: () => state
  };

  document.addEventListener("DOMContentLoaded", renderHUD);
})();

const FALLBACK_IMG =
  window.CHARACTERS?.[0]?.img ||
  "./nhanvat/Nobita.png";

function safeImgSrc(src) {
  const clean = String(src || "").trim();
  if (!clean || clean === "..." || clean.startsWith("...")) {
    return FALLBACK_IMG;
  }
  return clean;
}

(function () {
  const GACHA_KEY = "quiz_battle_gacha_v1";

  window.GachaReset = function (keepStarters = false) {
    const unlocked = keepStarters
      ? (Array.isArray(window.CHARACTERS) ? window.CHARACTERS.slice(0, 3).map((c) => c.id) : [])
      : [];

    const emptyState = {
      coins: 0,
      tickets: 0,
      unlocked,
      stars: {}
    };

    localStorage.setItem(GACHA_KEY, JSON.stringify(emptyState));
    console.log("Đã reset Gacha về 0:", emptyState);
    location.reload();
  };

  window.GrantGacha = function (pts = 1000, tickets = 5) {
    let current = { coins: 0, tickets: 0, unlocked: [], stars: {} };
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null");
      if (raw && typeof raw === "object") {
        current = {
          coins: Number(raw.coins) || 0,
          tickets: Number(raw.tickets) || 0,
          unlocked: Array.isArray(raw.unlocked) ? raw.unlocked : [],
          stars: raw.stars && typeof raw.stars === "object" ? raw.stars : {}
        };
      }
    } catch (_) {}

    current.coins = Math.max(0, current.coins + (Number(pts) || 0));
    current.tickets = Math.max(0, current.tickets + (Number(tickets) || 0));

    localStorage.setItem(GACHA_KEY, JSON.stringify(current));
    console.log(`Đã cập nhật Gacha -> Pts: ${current.coins}, Vé: ${current.tickets}`);
    location.reload();
  };
})();