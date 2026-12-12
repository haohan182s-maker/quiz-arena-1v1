// equip-drop.js
(function () {
  const STORAGE_KEY = "quiz_battle_owned_equip_v1";

  const RARITY_WEIGHTS = {
    common: 50,
    uncommon: 28,
    epic: 14,
    legendary: 6,
    mythical: 2
  };

  function getList() {
    return Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
  }

  function loadOwned() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(raw)) return new Set(raw);
      const first = getList().find((x) => x.rarity === "common");
      const init = new Set(first ? [first.id] : []);
      saveOwned(init);
      return init;
    } catch (_) {
      return new Set();
    }
  }

  let owned = loadOwned();
  let rolledToken = null;

  function saveOwned(setObj = owned) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...setObj]));
    } catch (_) {}
  }

  function pickRarity(rarities, diff = "easy") {
    const isHard = String(diff).toLowerCase() === "hard";
    const entries = [...rarities].map((r) => {
      let w = window.EQUIPMENT_RARITIES?.[r]?.dropWeight ?? RARITY_WEIGHTS[r] ?? 1;
      if (isHard) {
        if (r === "epic") w *= 1.3;
        if (r === "legendary") w *= 1.6;
        if (r === "mythical") w *= 2;
      }
      return [r, Math.max(0, w)];
    }).filter(([, w]) => w > 0);

    if (!entries.length) return "common";
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let roll = Math.random() * total;
    for (const [r, w] of entries) {
      roll -= w;
      if (roll <= 0) return r;
    }
    return entries[entries.length - 1][0];
  }

  function rollOne({ difficulty = "easy", enemyChar = null, forceDrop = false } = {}) {
    const pool = getList();
    if (!pool.length) return { dropped: false, item: null, isNew: false };

    const diff = String(difficulty || window.gameDifficulty || window.currentDifficulty || "easy").toLowerCase();
    let chance = diff === "hard" ? 0.85 : 0.55;
    if (String(enemyChar?.rarity || "").toUpperCase() === "SSR") chance = Math.min(1, chance + 0.1);

    if (!forceDrop && Math.random() > chance) {
      return { dropped: false, item: null, isNew: false };
    }

    const byRarity = new Map();
    for (const eq of pool) {
      const r = String(eq.rarity || "common").toLowerCase();
      if (!byRarity.has(r)) byRarity.set(r, []);
      byRarity.get(r).push(eq);
    }

    const rarity = pickRarity(byRarity.keys(), diff);
    const group = byRarity.get(rarity) || pool;
    const item = group[Math.floor(Math.random() * group.length)];

    const isNew = !owned.has(item.id);
    owned.add(item.id);
    saveOwned();
    window.EquipmentSystem?.refresh?.();

    return { dropped: true, item, rarity, isNew };
  }
function rollStoryDrop({ isBoss = false, isElite = false, chapterId = 1 } = {}) {
    const pool = getList();
    if (!pool.length) return { dropped: false, item: null, isNew: false };

    // Tỉ lệ rớt cơ bản thấp hơn nhiều so với Quiz Game (55% - 85%)
    // Thường: 3%, Tinh Anh: 9%, Boss: 25% (cộng nhẹ 0.5% mỗi chương)
    let chance = isBoss ? 0.25 : isElite ? 0.09 : 0.03;
    chance = Math.min(0.45, chance + Math.max(0, chapterId - 1) * 0.005);

    if (Math.random() > chance) {
      return { dropped: false, item: null, isNew: false };
    }

    const byRarity = new Map();
    for (const eq of pool) {
      const r = String(eq.rarity || "common").toLowerCase();
      if (!byRarity.has(r)) byRarity.set(r, []);
      byRarity.get(r).push(eq);
    }

    // Story Mode thiên về đồ Common / Uncommon; Boss mới tăng nhẹ tỉ lệ đồ hiếm
    const storyWeights = {
      common: isBoss ? 48 : isElite ? 62 : 76,
      uncommon: isBoss ? 32 : isElite ? 26 : 19,
      epic: isBoss ? 14 : isElite ? 9 : 4.2,
      legendary: isBoss ? 5 : isElite ? 2.6 : 0.7,
      mythical: isBoss ? 1 : isElite ? 0.4 : 0.1
    };

    const entries = [...byRarity.keys()]
      .map((r) => [r, storyWeights[r] ?? 1])
      .filter(([, w]) => w > 0);

    const total = entries.reduce((s, [, w]) => s + w, 0);
    let roll = Math.random() * total;
    let rarity = entries[entries.length - 1][0];
    for (const [r, w] of entries) {
      roll -= w;
      if (roll <= 0) {
        rarity = r;
        break;
      }
    }

    const group = byRarity.get(rarity) || pool;
    const item = group[Math.floor(Math.random() * group.length)];

    const isNew = !owned.has(item.id);
    owned.add(item.id);
    saveOwned();
    window.EquipmentSystem?.refresh?.();

    return { dropped: true, item, rarity, isNew };
  }
  function rollOnceForMatch({ difficulty = "easy", enemyChar = null, matchToken = null, forceDrop = false } = {}) {
    if (!forceDrop && matchToken !== null && rolledToken === matchToken) {
      return { dropped: false, item: null, isNew: false };
    }
    const res = rollOne({ difficulty, enemyChar, forceDrop });
    if (matchToken !== null) rolledToken = matchToken;
    return res;
  }

 window.EquipDropSystem = {
    roll: rollOne,
    rollStoryDrop,
    rollOnceForMatch,
    resetMatchDropGuard() {
      rolledToken = null;
    },
    getOwnedIds: () => [...owned],
    hasItem: (id) => owned.has(id),
    grantAll() {
      getList().forEach((eq) => owned.add(eq.id));
      saveOwned();
      window.EquipmentSystem?.refresh?.();
      return [...owned];
    },
    resetDrops() {
      const first = getList().find((eq) => eq.rarity === "common");
      owned = new Set(first ? [first.id] : []);
      saveOwned();
      window.EquipmentSystem?.refresh?.();
    }
  };
})();