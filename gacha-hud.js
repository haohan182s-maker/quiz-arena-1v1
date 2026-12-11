(function () {
  const GACHA_KEY = "quiz_battle_gacha_v1";
  const PULL_COST = 100;
  const STORY_URL = "./story-mode.html";
  const RARITY_WEIGHTS = {
    R: 55,
    SR: 18,
    SSR: 2,
    LIMITED: 25
  };

  function inferRarity(char) {
    const raw = String(char?.rarity || "").trim().toUpperCase();
    if (raw === "LIMITED" || RARITY_WEIGHTS[raw]) return raw;
    const power = (Number(char?.atk) || 0) * 4 + (Number(char?.maxHp) || 0);
    if (power >= 480) return "LIMITED";
    if (power >= 440) return "SSR";
    if (power >= 370) return "SR";
    return "R";
  }

  const isReady = (c) =>
    Boolean(c?.id) &&
    ![c?.img, c?.battleImg].some((u) => {
      const s = String(u || "").trim();
      return !s || s === "..." || s.startsWith("...") || s.includes("${");
    });

  const getRarity = (c) => {
    const r = String(c?.rarity || "").toUpperCase();
    if (RARITY_WEIGHTS[r]) return r;
    const p = (Number(c?.atk) || 0) * 4 + (Number(c?.maxHp) || 0);
    return p >= 480 ? "LIMITED" : p >= 440 ? "SSR" : p >= 370 ? "SR" : "R";
  };

  function loadState() {
    const list = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const ids = new Set(list.map((c) => c.id));
    const fallback = {
      coins: 250,
      tickets: 2,
      unlocked: list.slice(0, 3).map((c) => c.id),
      stars: {}
    };
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null");
      if (!raw) return fallback;
      const unlocked = Array.isArray(raw.unlocked) ? raw.unlocked.filter((id) => ids.has(id)) : [];
      return {
        coins: typeof raw.coins === "number" ? raw.coins : fallback.coins,
        tickets: typeof raw.tickets === "number" ? raw.tickets : fallback.tickets,
        unlocked: unlocked.length ? unlocked : fallback.unlocked,
        stars: raw.stars && typeof raw.stars === "object" ? raw.stars : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  const state = loadState();
  const save = () => {
    try {
      localStorage.setItem(GACHA_KEY, JSON.stringify(state));
    } catch (_) {}
  };

  function applyStats() {
  if (!Array.isArray(window.CHARACTERS)) return;
  const sorted = sortByRarityOrder(window.CHARACTERS);
  window.CHARACTERS.length = 0;
  sorted.forEach((c) => {
    const star = state.stars[c.id] || 0;
    const mult = 1 + star * 0.08;
    c.rarity = getRarity(c);
    c.maxHp = c.maxHp === 1 ? 1 : Math.round(c.maxHp * mult);
    c.atk = Math.round(c.atk * mult);
    window.CHARACTERS.push(c);
  });
}
window.UnlockAllCharacters = () => {
  const allIds = (window.CHARACTERS || []).map((c) => c.id).filter(Boolean);
  const current = window.GachaSystem?.getState?.() || { coins: 250, tickets: 2, unlocked: [], stars: {} };
  current.unlocked = Array.from(new Set([...(current.unlocked || []), ...allIds]));
  allIds.forEach((id) => {
    if (typeof current.stars[id] !== "number") current.stars[id] = 0;
  });
  try {
    localStorage.setItem(GACHA_KEY, JSON.stringify(current));
  } catch (_) {}
  location.reload();
};
  function pickWeighted(items, getW) {
    const total = items.reduce((s, x) => s + Math.max(0, getW(x)), 0);
    if (total <= 0) return items[items.length - 1] || null;
    let roll = Math.random() * total;
    for (const item of items) {
      roll -= Math.max(0, getW(item));
      if (roll <= 0) return item;
    }
    return items[items.length - 1] || null;
  }

  function pullGacha() {
    const list = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    if (!list.length) return { ok: false, msg: "Chưa có tướng nào!" };
    if (state.tickets > 0) state.tickets -= 1;
    else if (state.coins >= PULL_COST) state.coins -= PULL_COST;
    else return { ok: false, msg: "Không đủ vé hoặc điểm Gacha (cần 100 pts)!" };

    const pool = list.filter(isReady);
    const candidates = pool.length ? pool : list;
    const byRarity = new Map();
    candidates.forEach((c) => {
      const r = getRarity(c);
      if (!byRarity.has(r)) byRarity.set(r, []);
      byRarity.get(r).push(c);
    });

    const rarity = pickWeighted([...byRarity.keys()], (r) => RARITY_WEIGHTS[r] || 1);
    const picked = pickWeighted(byRarity.get(rarity) || candidates, (c) => c.gachaWeight || 1);
    const isNew = !state.unlocked.includes(picked.id);

    if (isNew) {
      state.unlocked.push(picked.id);
      state.stars[picked.id] = 0;
    } else {
      state.stars[picked.id] = (state.stars[picked.id] || 0) + 1;
    }

    applyStats();
    save();
    return { ok: true, picked: { ...picked, rarity }, isNew, star: state.stars[picked.id] || 0 };
  }

  function ensureStoryButton() {
    if (document.getElementById("btn-story-mode")) return;
    const host = document.querySelector(".controls") || document.querySelector(".topbar");
    if (!host) return;

    const link = document.createElement("a");
    link.id = "btn-story-mode";
    link.href = STORY_URL;
    link.className = "btn-slot btn-story";
    link.textContent = "📖 Story";
    link.style.textDecoration = "none";
    link.style.display = "inline-flex";
    link.style.alignItems = "center";
    link.addEventListener("click", () => save());
    host.appendChild(link);
  }

  window.GachaSystem = {
    pull: pullGacha,
    rewardMatch(won, score = 0) {
      const gained = (won ? 80 : 30) + Math.floor(score / 25);
      state.coins += gained;
      if (won && Math.random() < 0.35) state.tickets += 1;
      save();
      return gained;
    },
    getState: () => state,
    goStory: () => {
      save();
      window.location.href = STORY_URL;
    }
  };

  window.GachaReset = (keepStarters = false) => {
    const unlocked = keepStarters ? (window.CHARACTERS || []).slice(0, 3).map((c) => c.id) : [];
    localStorage.setItem(GACHA_KEY, JSON.stringify({ coins: 0, tickets: 0, unlocked, stars: {} }));
    location.reload();
  };

  window.GrantGacha = (pts = 1000, tickets = 5) => {
    state.coins = Math.max(0, state.coins + (Number(pts) || 0));
    state.tickets = Math.max(0, state.tickets + (Number(tickets) || 0));
    save();
    location.reload();
  };

  document.addEventListener("DOMContentLoaded", () => {
    applyStats();
    ensureStoryButton();
  });
})();
const RARITY_ORDER = ["R", "SR", "SSR", "LIMITED"];

function getRarityRank(charOrRarity) {
  const raw = typeof charOrRarity === "string"
    ? charOrRarity
    : getRarity(charOrRarity);
  const idx = RARITY_ORDER.indexOf(String(raw || "").trim().toUpperCase());
  return idx === -1 ? RARITY_ORDER.length : idx;
}

function sortByRarityOrder(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const diff = getRarityRank(a.item) - getRarityRank(b.item);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .map((entry) => entry.item);
}