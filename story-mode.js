let waveAtkFlat = 0;
  let dropToastTimer = null;
  let selectedBagItemId = null;
const style = document.createElement('style');
style.textContent = `
  /* Đảm bảo nút kỹ năng là gốc tọa độ cho badge CD */
#sk-1, #sk-2, #sk-3, #sk-4 {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: linear-gradient(180deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.96));
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition: transform 0.14s ease, border-color 0.16s ease, box-shadow 0.16s ease, filter 0.16s ease;
}

/* Trạng thái sẵn sàng */
#sk-1.is-ready:hover,
#sk-2.is-ready:hover,
#sk-3.is-ready:hover,
#sk-4.is-ready:hover {
  transform: translateY(-2px);
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 10px 22px rgba(2, 6, 23, 0.6), 0 0 14px rgba(56, 189, 248, 0.18);
}

#sk-1.is-ready:active,
#sk-2.is-ready:active,
#sk-3.is-ready:active,
#sk-4.is-ready:active {
  transform: translateY(1px);
}

/* Khi đang hồi chiêu: không đè chữ, chỉ đẩy badge lên góc phải và làm dịu nền */
#sk-1.is-cooling,
#sk-2.is-cooling,
#sk-3.is-cooling,
#sk-4.is-cooling {
  opacity: 0.72;
  border-color: rgba(100, 116, 139, 0.25);
  filter: saturate(0.65);
}

#sk-1-cd, #sk-2-cd, #sk-3-cd, #sk-4-cd {
  position: absolute !important;
  top: 6px !important;
  right: 8px !important;
  bottom: auto !important;
  left: auto !important;
  width: auto !important;
  height: auto !important;
  padding: 2px 7px !important;
  border-radius: 999px !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(2, 6, 23, 0.92);
  border: 1px solid rgba(250, 204, 21, 0.55);
  color: #fde047;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.2;
  pointer-events: none;
  z-index: 4;
}
  /* Khung đấu trường tổng thể */
.arena-stage,
#battle-arena,
.battle-stage {
  position: relative;
  border-radius: 18px;
  padding: 16px;
  background:
    radial-gradient(circle at 20% 25%, rgba(56, 189, 248, 0.12), transparent 45%),
    radial-gradient(circle at 80% 25%, rgba(239, 68, 68, 0.14), transparent 48%),
    linear-gradient(180deg, rgba(15, 23, 42, 0.94), rgba(9, 13, 24, 0.98));
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 14px 32px rgba(2, 6, 23, 0.55);
}

/* Hai thẻ tướng và quái */
#ally-card,
#foe-card {
  position: relative;
  border-radius: 15px;
  background: linear-gradient(180deg, rgba(24, 35, 56, 0.88), rgba(12, 18, 32, 0.94));
  border: 1px solid rgba(148, 163, 184, 0.22);
  box-shadow: 0 8px 20px rgba(2, 6, 23, 0.45);
  transition: transform 0.15s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

#ally-card {
  border-color: rgba(56, 189, 248, 0.32);
}

/* Nhấn mạnh thẻ khi gặp Boss */
#foe-card.is-boss,
#foe-card:has(.tier-boss) {
  border-color: rgba(248, 113, 113, 0.65);
  box-shadow: 0 0 24px rgba(239, 68, 68, 0.2), 0 10px 24px rgba(2, 6, 23, 0.55);
}

/* Thanh HP dày và rõ hơn */
#ally-hp-bar,
#foe-hp-bar {
  height: 100%;
  border-radius: 999px;
  transition: width 0.22s ease-out;
}

#ally-hp-bar {
  background: linear-gradient(90deg, #16a34a, #4ade80);
  box-shadow: 0 0 10px rgba(74, 222, 128, 0.35);
}

#foe-hp-bar {
  background: linear-gradient(90deg, #dc2626, #f97316);
  box-shadow: 0 0 10px rgba(248, 113, 113, 0.35);
}
  
`;
document.head.appendChild(style);
  function renderPngVisual(item, sizePx = 40) {
    const imgSrc = String(item?.img || "").trim();
    const safeAlt = String(item?.name || "Item").replace(/"/g, "&quot;");
    if (!imgSrc) {
      return `<img alt="${safeAlt}" style="display:none;width:${sizePx}px;height:${sizePx}px;object-fit:contain;vertical-align:middle;" />`;
    }
    return `<img src="${imgSrc}" alt="${safeAlt}" style="width:${sizePx}px;height:${sizePx}px;object-fit:contain;display:inline-block;vertical-align:middle;" onerror="this.style.display='none';" />`;
  }
  window.renderItemVisual = renderPngVisual;
(function () {
  const EQUIP_KEY = "quiz_battle_equipped_v1";
  const EQUIP_LV_KEY = "quiz_battle_equip_levels_v1";
  const RPG_KEY = "quiz_battle_story_rpg_v1";

  const FALLBACK_HERO =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/><circle cx="60" cy="46" r="18" fill="#38bdf8" opacity="0.4"/><path d="M28 98 C32 74, 88 74, 92 98" fill="#38bdf8" opacity="0.55"/></svg>`);

  const FALLBACK_GEAR =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="12" fill="#1e293b" stroke="#c084fc" stroke-width="2.5"/><polygon points="40,14 64,40 40,66 16,40" fill="#a855f7" opacity="0.35" stroke="#e879f9" stroke-width="2"/></svg>`);

  const FALLBACK_FX_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="28" fill="#facc15" opacity="0.45"/><polygon points="12,40 64,16 50,40 64,64" fill="#fde047"/></svg>`);

  const DEFAULT_ROSTER_FALLBACK = [
    { id: "nobita", name: "Nobita", shortName: "Nobita", rarity: "R", img: "./icon/Nobita.png", battleImg: "./nhanvat/Nobita.png", maxHp: 240, atk: 36, damageReduction: 0.12 },
    { id: "doraemon", name: "Doraemon", shortName: "Doraemon", rarity: "R", img: "./icon/Doraemon.png", battleImg: "./nhanvat/Doraemon.png", maxHp: 270, atk: 32, damageReduction: 0.2 },
    { id: "meliodas", name: "Meliodas", shortName: "Meliodas", rarity: "SR", img: "./icon/Meliodas.png", battleImg: "./nhanvat/Meliodas.png", maxHp: 340, atk: 26, damageReduction: 0.15 },
    { id: "aizen", name: "Aizen", shortName: "Aizen", rarity: "SR", img: "./icon/Aizen.png", battleImg: "./nhanvat/Aizen.png", maxHp: 180, atk: 44, damageReduction: 0.15 },
    { id: "luffy", name: "Luffy", shortName: "Luffy", rarity: "SR", img: "./icon/Luffy.png", battleImg: "./nhanvat/Luffy.png", maxHp: 330, atk: 30, damageReduction: 0.15 },
    { id: "goku", name: "Goku", shortName: "Goku", rarity: "SR", img: "./icon/Goku.png", battleImg: "./nhanvat/Goku.png", maxHp: 300, atk: 34, damageReduction: 0.12 },
    { id: "beerus", name: "Beerus", shortName: "Beerus", rarity: "SSR", img: "./icon/Beerus.png", battleImg: "./nhanvat/Beerus.png", maxHp: 420, atk: 22, damageReduction: 0.18 },
    { id: "saitama", name: "Saitama", shortName: "Saitama", rarity: "SSR", img: "./icon/Saitama.png", battleImg: "./nhanvat/Saitama.png", maxHp: 1, atk: 65, damageReduction: 0 },
    { id: "gojo", name: "Gojo", shortName: "Gojo", rarity: "SSR", img: "./icon/Gojo.png", battleImg: "./nhanvat/Gojo.png", maxHp: 310, atk: 42, damageReduction: 0.15 },
    { id: "win", name: "Win", shortName: "Win", rarity: "LIMITED", img: "./icon/Win.png", battleImg: "./nhanvat/Win.png", maxHp: 290, atk: 35, damageReduction: 0.14 },
    { id: "luc", name: "Lực", shortName: "Lực", rarity: "LIMITED", img: "./icon/Luc.png", battleImg: "./nhanvat/Luc.png", maxHp: 380, atk: 38, damageReduction: 0.2 },
    { id: "trump", name: "Trump", shortName: "Trump", rarity: "SSR", img: "./icon/Trump.png", battleImg: "./nhanvat/Trump.png", maxHp: 350, atk: 39, damageReduction: 0.16 },
    { id: "elonmusk", name: "ElonMusk", shortName: "Elon Musk", rarity: "SSR", img: "./icon/ElonMusk.png", battleImg: "./nhanvat/ElonMusk.png", maxHp: 300, atk: 43, damageReduction: 0.12 },
    { id: "sinhvienhust", name: "SinhVienHust", shortName: "SV HUST", rarity: "LIMITED", img: "./icon/SinhVienHust.png", battleImg: "./nhanvat/SinhVienHust.png", maxHp: 220, atk: 46, damageReduction: 0.1 },
    { id: "j97", name: "J97", shortName: "J97", rarity: "SR", img: "./icon/J97.png", battleImg: "./nhanvat/J97.png", maxHp: 285, atk: 35, damageReduction: 0.14 }
  ];

  let rawRosterRef = null;
  let proxiedRosterRef = null;
  let lastRosterSig = "";
  function computeRosterSignature(list) {
    if (!Array.isArray(list)) return "";
    return list
      .map((c) => `${c?.id || ""}:${c?.name || ""}:${c?.shortName || ""}:${c?.rarity || ""}:${c?.maxHp || ""}:${c?.atk || ""}:${c?.damageReduction || ""}:${c?.img || ""}:${c?.battleImg || ""}`)
      .join("|");
  }

  function wrapRosterWithProxy(arr) {
    if (!Array.isArray(arr) || arr.__storyObserved) return arr;
    const proxy = new Proxy(arr, {
      set(target, prop, value, receiver) {
        const ok = Reflect.set(target, prop, value, receiver);
        scheduleRosterSync();
        return ok;
      },
      deleteProperty(target, prop) {
        const ok = Reflect.deleteProperty(target, prop);
        scheduleRosterSync();
        return ok;
      }
    });
    Object.defineProperty(arr, "__storyObserved", { value: true, enumerable: false });
    return proxy;
  }
function clampHeroHp() {
    if (!hero) return;
    const maxHp = Math.max(1, Number(hero.maxHp) || 1);
    if (maxHp === 1) {
      heroHp = 1;
      return;
    }
    if (!Number.isFinite(heroHp) || heroHp < 0) heroHp = 0;
    if (heroHp > maxHp) heroHp = maxHp;
  }
  function getCharacterRoster() {
    if (!Array.isArray(window.CHARACTERS) || window.CHARACTERS.length === 0) {
      window.CHARACTERS = DEFAULT_ROSTER_FALLBACK.map((c) => ({ ...c }));
    }
    if (window.CHARACTERS !== proxiedRosterRef) {
      rawRosterRef = window.CHARACTERS;
      proxiedRosterRef = wrapRosterWithProxy(rawRosterRef);
      window.CHARACTERS = proxiedRosterRef;
    }
    return window.CHARACTERS;
  }

  let syncTimer = null;
  function scheduleRosterSync() {
    if (syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      syncWithLatestRoster(false);
    }, 30);
  }

  function syncWithLatestRoster(forceResetBattle) {
    const chars = getCharacterRoster();
    const sig = computeRosterSignature(chars);
    if (!forceResetBattle && sig === lastRosterSig) return;
    lastRosterSig = sig;

    const currentId = hero?.id || rpg.heroId;
    const matched = chars.find((c) => c.id === currentId) || chars[0] || null;
    if (matched) {
      rpg.heroId = matched.id;
      saveRpg();
    }

    const prevMaxHp = hero?.maxHp || 1;
    hero = buildHero(matched);
    if (forceResetBattle) {
      heroHp = hero.maxHp;
      heroShield = hero.passives.has("aegis_ward") ? Math.round(hero.maxHp * 0.18) : 0;
    } else if (hero.maxHp === 1) {
      heroHp = 1;
    } else {
      const ratio = Math.max(0, Math.min(1, heroHp / Math.max(1, prevMaxHp)));
      heroHp = Math.min(hero.maxHp, Math.max(1, Math.round(hero.maxHp * ratio)));
    }

    if (document.getElementById("hero-picker-modal")?.classList.contains("is-open")) {
      openHeroPickerModal();
    }
    if (monster) {
      renderAll();
    }
  }

  window.STORY_SKILL_SET = window.STORY_SKILL_SET || {
    s1: {
      id: "story_slash",
      title: "⚔️ Trảm Kích [Q]",
      label: "Trảm Kích",
      cdMs: 1300,
      mult: 1.05,
      critChance: 0.18,
      critMult: 1.65,
      fxScale: 1.0,
      travelMs: 560,
      holdMs: 520,
      fadeMs: 420,
      fxType: "normal"
    },
    s2: {
      id: "story_burst",
      title: "⚡ Lôi Phách [W]",
      label: "Lôi Phách",
      cdMs: 4000,
      mult: 1.75,
      critChance: 0.45,
      critMult: 1.85,
      fxScale: 1.5,
      travelMs: 680,
      holdMs: 700,
      fadeMs: 480,
      fxType: "normal"
    },
    s3: {
      id: "story_cataclysm",
      title: "🔥 Diệt Thế Kích [E]",
      label: "Diệt Thế Kích",
      cdMs: 8000,
      mult: 2.45,
      critChance: 0.65,
      critMult: 2.1,
      healRatio: 0.1,
      fxScale: 2.0,
      travelMs: 800,
      holdMs: 880,
      fadeMs: 550,
      fxType: "crit"
    },
    s4: {
      id: "story_aegis",
      title: "🛡️ Thánh Thuẫn [R]",
      label: "Thánh Thuẫn",
      cdMs: 9500,
      mult: 0,
      healRatio: 0.25,
      shieldRatio: 0.18,
      fxScale: 1.25,
      travelMs: 650,
      holdMs: 750,
      fadeMs: 480,
      fxType: "heal"
    }
  };

  window.STORY_MONSTER_POOL = [
    { id: "m1", name: "Slime Bóng Đêm", img: "./quai/slime.png", color: "#38bdf8", canBeBoss: false },
    { id: "m2", name: "Sói Hoang Nanh Bạc", img: "./quai/wolf.png", color: "#94a3b8", canBeBoss: false },
    { id: "m3", name: "Yêu Tinh Hỏa Ngục", img: "./quai/devil.png", color: "#f97316", canBeBoss: false },
    { id: "m4", name: "Golem Cổ Ngữ", img: "./quai/stone.png", color: "#eab308", canBeBoss: false },
    { id: "m5", name: "Bóng Ma Hư Không", img: "./quai/shadow.png", color: "#a855f7", canBeBoss: true },
    { id: "m6", name: "Ác Long Vảy Đỏ", img: "./quai/dragon.png", color: "#ef4444", canBeBoss: true }
  ];

  function makeMonsterSvg(name, accent) {
    const code = String(name || "Q").slice(0, 2).toUpperCase();
    return (
      "data:image/svg+xml;charset=UTF-8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect width="140" height="140" rx="20" fill="#111827" stroke="${accent}" stroke-width="3"/><circle cx="70" cy="68" r="36" fill="#1e293b" stroke="${accent}" stroke-width="2.5"/><circle cx="57" cy="62" r="6" fill="#fde047"/><circle cx="83" cy="62" r="6" fill="#fde047"/><path d="M52 82 L63 75 L70 83 L77 75 L88 82" fill="none" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/><text x="70" y="124" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="12" font-weight="bold">${code}</text></svg>`
      )
    );
  }

  function setSafeImg(el, src, fallback) {
    if (!el) return;
    el.onerror = () => {
      if (el.src !== fallback) el.src = fallback;
    };
    el.src = String(src || "").trim() || fallback;
  }

  const CHAPTERS = [
    {
      id: 1,
      title: "Chương 1: Rừng Sương Mù",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 1, waves: 6, hpMult: 1.25, atkMult: 1.25, speedMult: 1.05,
      desc: "6 đợt quái rừng sâu — khởi động nhịp đánh hồi chiêu và tích Vàng/EXP đầu tiên."
    },
    {
      id: 2,
      title: "Chương 2: Hầm Mỏ Cổ Ngữ",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 6, waves: 6, hpMult: 2.6, atkMult: 2.4, speedMult: 1.15,
      desc: "Quái hầm mỏ trâu máu và đánh đau hơn hẳn — tướng Lv.1 sẽ gặp khó khăn lớn nếu chưa lên cấp hoặc chưa có đồ mạnh."
    },
    {
      id: 3,
      title: "Chương 3: Lãnh Địa Hư Không",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 11, waves: 7, hpMult: 3.8, atkMult: 3.4, speedMult: 1.22,
      desc: "7 đợt quái hư không ra đòn nhanh và rát — phải tận dụng Thánh Thuẫn [R] và các kỹ năng sát thương lớn."
    },
    {
      id: 4,
      title: "Chương 4: Hẻm Núi Lôi Hỏa",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 16, waves: 7, hpMult: 5.2, atkMult: 4.5, speedMult: 1.28,
      desc: "Lôi hỏa càn quét — quái Tinh Anh và Boss có lượng máu lớn, đòi hỏi đầu tư trang bị và cấp độ."
    },
    {
      id: 5,
      title: "Chương 5: Phế Tích Thần Ma",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 22, waves: 8, hpMult: 7.0, atkMult: 5.9, speedMult: 1.34,
      desc: "8 đợt thử thách trong phế tích cổ — đòn nặng của quái có thể bào máu rất nhanh nếu lơ là."
    },
    {
      id: 6,
      title: "Chương 6: Vực Thẳm Vĩnh Hằng",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 28, waves: 8, hpMult: 9.4, atkMult: 7.6, speedMult: 1.4,
      desc: "Vực thẳm khắc nghiệt — quái dẻo dai và tấn công dồn dập qua từng đợt."
    },
    {
      id: 7,
      title: "Chương 7: Đỉnh Tháp Nghịch Thiên",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 35, waves: 9, hpMult: 12.5, atkMult: 9.8, speedMult: 1.46,
      desc: "9 đợt leo tháp nghịch thiên — sát thương và máu quái ở mức rất cao."
    },
    {
      id: 8,
      title: "Chương 8: Vực Tận Thế Khởi Nguyên",
      playerBg: "./background/player.png",
      enemyBg: "./background/enemy.png",
      baseLv: 42, waves: 10, hpMult: 16.5, atkMult: 12.5, speedMult: 1.52,
      desc: "10 đợt quái tối thượng — bài test cuối cùng cho tướng cấp cao, trang bị cường hóa và nhịp hồi chiêu chuẩn xác."
    }
  ];

  function loadRpg() {
    const fallback = { gold: 120, kills: 0, heroId: null, charLv: {} };
    try {
      const raw = JSON.parse(localStorage.getItem(RPG_KEY) || "null");
      if (!raw || typeof raw !== "object") return fallback;
      return {
        gold: typeof raw.gold === "number" ? Math.max(0, raw.gold) : 120,
        kills: Math.max(0, Number(raw.kills) || 0),
        heroId: raw.heroId || null,
        charLv: raw.charLv && typeof raw.charLv === "object" ? { ...raw.charLv } : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  const rpg = loadRpg();
  const saveRpg = () => {
    try { localStorage.setItem(RPG_KEY, JSON.stringify(rpg)); } catch (_) {}
  };

  function getCharProgress(id) {
    const key = id || "default";
    if (!rpg.charLv[key]) rpg.charLv[key] = { level: 1, exp: 0 };
    return rpg.charLv[key];
  }

  const needExp = (lv) => 100 + (Math.max(1, lv) - 1) * 45;

  function loadGearLevels() {
    try {
      const raw = JSON.parse(localStorage.getItem(EQUIP_LV_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (_) {
      return {};
    }
  }

  function saveGearLevels(map) {
    try { localStorage.setItem(EQUIP_LV_KEY, JSON.stringify(map)); } catch (_) {}
  }

  const getGearLv = (eqId) => Math.max(0, Math.min(10, Number(loadGearLevels()[eqId]) || 0));

  function getGearCost(eq) {
    const lv = getGearLv(eq.id);
    const baseMap = { common: 25, uncommon: 40, epic: 65, legendary: 95, mythical: 130 };
    return Math.round((baseMap[String(eq.rarity || "common").toLowerCase()] || 30) * (1 + lv * 0.45));
  }

  function getGearStats(eq) {
    const mult = 1 + getGearLv(eq.id) * 0.1;
    const st = eq.stats || {};
    return {
      maxHp: Math.round((Number(st.maxHp) || 0) * mult),
      atk: Math.round((Number(st.atk) || 0) * mult),
      damageReduction: Number(((Number(st.damageReduction) || 0) * mult).toFixed(3)),
      critMult: Number(((Number(st.critMult) || 0) * mult).toFixed(2))
    };
  }

  function loadEquipMap() {
    try {
      const raw = JSON.parse(localStorage.getItem(EQUIP_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (_) {
      return {};
    }
  }

  const getEquippedIds = (charId) => {
    const arr = loadEquipMap()[charId];
    return Array.isArray(arr) ? arr.slice(0, 3) : [];
  };

  let chapIdx = 0;
  let wave = 1;
  let lastMonImg = "";
  let pickedUpgradeEqId = null;

  let hero = null;
  let heroHp = 240;
  let heroShield = 0;
  let strikes = 0;
  let foeAttackCount = 0;
  let rebirthDone = false;

  let monster = null;
  let monsterHp = 180;
  let ended = false;
  let rafId = null;
  let lastNow = performance.now();
  let lastFoeHitAt = performance.now();
  const cd = { s1: 0, s2: 0, s3: 0, s4: 0 };

 function buildHero(baseChar) {
    const chars = getCharacterRoster();
    const src = baseChar || chars[0] || DEFAULT_ROSTER_FALLBACK[0];
    const prog = getCharProgress(src.id);
    const resolvedEffect = typeof window.resolveCharacterEffect === "function"
      ? window.resolveCharacterEffect(src, chars)
      : { ...(window.DEFAULT_SKILL_EFFECT || {}), ...(src.effect || {}) };

    const catalog = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
    const byId = new Map(catalog.map((e) => [e.id, e]));
    const items = getEquippedIds(src.id).map((id) => byId.get(id)).filter(Boolean);

    let addHp = 0, addAtk = 0, addRed = 0;
    const passives = new Set();
    items.forEach((eq) => {
      const st = getGearStats(eq);
      addHp += st.maxHp;
      addAtk += st.atk;
      addRed += st.damageReduction;
      if (String(eq.rarity || "").toLowerCase() === "mythical" && eq.passive?.key) {
        passives.add(eq.passive.key);
      }
    });

    const lvBonusHp = (prog.level - 1) * 28;
    const lvBonusAtk = (prog.level - 1) * 5;
    const rawHp = Number(src.maxHp) || 240;
    const rawAtk = Number(src.atk) || 32;
    const baseRed = Math.max(Number(src.damageReduction) || 0, Number(resolvedEffect.damageReduction) || 0);

    return {
      ...src,
      effect: resolvedEffect,
      level: prog.level,
      maxHp: rawHp === 1 ? 1 : Math.max(1, rawHp + addHp + lvBonusHp),
      atk: Math.max(1, rawAtk + addAtk + lvBonusAtk),
      damageReduction: Math.min(0.75, baseRed + addRed),
      passives,
      equippedItems: items
    };
  }

  function spawnMonster() {
    const ch = CHAPTERS[chapIdx];
    const pool = Array.isArray(window.STORY_MONSTER_POOL) && window.STORY_MONSTER_POOL.length
      ? window.STORY_MONSTER_POOL
      : [{ id: "m0", name: "Quái Vật", img: "", color: "#f97316", canBeBoss: true }];

    const isBoss = wave >= ch.waves;
    const isElite = !isBoss && (wave === ch.waves - 1 || wave % 3 === 0);

    const bossPool = pool.filter((m) => Boolean(m.canBeBoss));
    const candidates = isBoss
      ? (bossPool.length ? bossPool : pool)
      : pool;

    let tpl = candidates[Math.floor(Math.random() * candidates.length)];
    if (candidates.length > 1 && tpl.img === lastMonImg) {
      tpl = candidates[(candidates.indexOf(tpl) + 1) % candidates.length];
    }
    lastMonImg = tpl.img;
    const lv = Math.max(ch.baseLv, ch.baseLv + (wave - 1));

    const hpScale = isBoss ? 2.1 : isElite ? 1.55 : 1.15;
    const atkScale = isBoss ? 1.6 : isElite ? 1.3 : 1.05;
    const baseInterval = isBoss ? 1500 : isElite ? 1720 : 1950;
    const intervalMs = Math.max(820, Math.round(baseInterval / (ch.speedMult || 1)));

    const prefix = isBoss ? "Boss " : isElite ? "Tinh Anh " : "";
    return {
      name: `${prefix}${tpl.name}`,
      img: tpl.img,
      fallback: makeMonsterSvg(tpl.name, tpl.color),
      level: lv,
      tierText: isBoss ? "BOSS" : isElite ? "TINH ANH" : "THƯỜNG",
      tierCls: isBoss ? "tier-boss" : isElite ? "tier-elite" : "tier-normal",
      isBoss,
      isElite,
      maxHp: Math.round((210 + lv * 65) * ch.hpMult * hpScale),
      atk: Math.round((22 + lv * 6.2) * ch.atkMult * atkScale),
      intervalMs,
      exp: Math.round((45 + lv * 16) * ch.hpMult * (isBoss ? 2.4 : isElite ? 1.6 : 1)),
      gold: Math.round((30 + lv * 12) * ch.atkMult * (isBoss ? 2.6 : isElite ? 1.6 : 1))
    };
  }

  function ensureFxLayer() {
    let layer = document.getElementById("fx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "fx-layer";
      layer.className = "fx-layer";
      document.body.appendChild(layer);
    }
    return layer;
  }

  function getCenterPos(el, fallbackX, fallbackY) {
    const rect = el?.getBoundingClientRect?.();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      return { x: fallbackX, y: fallbackY };
    }
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  function spawnFxPop(text, cls, x, y) {
    const layer = ensureFxLayer();
    const tag = document.createElement("div");
    tag.className = `fx-pop ${cls || "dmg"}`;
    tag.style.left = `${x}px`;
    tag.style.top = `${y}px`;
    tag.textContent = text;
    layer.appendChild(tag);
    setTimeout(() => tag.remove(), 800);
  }
function spawnRewardLootPop(expGain, goldGain, extraGold = 0) {
    const layer = ensureFxLayer();
    const foeEl = document.getElementById("foe-img");
    const pos = getCenterPos(foeEl, window.innerWidth * 0.68, window.innerHeight * 0.45);

    const tag = document.createElement("div");
    tag.className = "fx-pop loot";
    tag.style.left = `${pos.x + 76}px`;
    tag.style.top = `${pos.y - 8}px`;

    const totalGold = (Number(goldGain) || 0) + (Number(extraGold) || 0);
    tag.innerHTML =
      `<span class="loot-exp">+${expGain} EXP</span>` +
      `<span class="loot-gold">+${totalGold} Vàng</span>`;

    layer.appendChild(tag);
    setTimeout(() => tag.remove(), 950);
  }
  function launchSkillAtFoe(skillDef, dmg, isCrit) {
    const layer = ensureFxLayer();
    const allyEl = document.getElementById("ally-img");
    const foeEl = document.getElementById("foe-img");
    const start = getCenterPos(allyEl, window.innerWidth * 0.28, window.innerHeight * 0.45);
    const end = getCenterPos(foeEl, window.innerWidth * 0.72, window.innerHeight * 0.45);
    const assets = window.EFFECT_ASSETS || {};

    // Skill 1 = 1x, Skill 2 = 1.5x, Skill 3 = 2x
    const fxScale = Number(skillDef.fxScale) || 1;
    const travelMs = Number(skillDef.travelMs) || 600;
    const holdMs = Number(skillDef.holdMs) || 650;
    const fadeMs = Number(skillDef.fadeMs) || 450;

    if (skillDef.fxType === "heal") {
      const healSrc = skillDef.fxImg || assets.heal || FALLBACK_FX_SVG;
      const beam = document.createElement("div");
      beam.className = "fx-beam";
      beam.style.left = `${start.x}px`;
      beam.style.top = `${start.y}px`;
      beam.style.transition = `left ${travelMs}ms ease-out, top ${travelMs}ms ease-out, transform ${travelMs}ms ease-out, opacity ${fadeMs}ms ease-in-out`;

      const img = document.createElement("img");
      img.src = healSrc;
      img.onerror = () => {
        if (img.src !== FALLBACK_FX_SVG) img.src = FALLBACK_FX_SVG;
      };
      beam.appendChild(img);
      layer.appendChild(beam);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          beam.style.opacity = "1";
          beam.style.transform = `translate(-50%, -50%) scale(${(1.15 * fxScale).toFixed(2)})`;
          beam.style.top = `${start.y - 28}px`;
        });
      });

      setTimeout(() => {
        beam.style.opacity = "0";
        beam.style.transform = `translate(-50%, -50%) scale(${(1.35 * fxScale).toFixed(2)})`;
      }, travelMs + holdMs);
      setTimeout(() => beam.remove(), travelMs + holdMs + fadeMs + 60);
      return;
    }

    const chosenImg =
      skillDef.fxImg ||
      (skillDef.fxType === "crit" || isCrit
        ? assets.crit || assets.hit || FALLBACK_FX_SVG
        : assets.hit || FALLBACK_FX_SVG);

    const beam = document.createElement("div");
    beam.className = "fx-beam";
    beam.style.left = `${start.x}px`;
    beam.style.top = `${start.y}px`;
    beam.style.transition = `left ${travelMs}ms cubic-bezier(0.22, 0.85, 0.36, 1), top ${travelMs}ms cubic-bezier(0.22, 0.85, 0.36, 1), transform ${travelMs}ms ease-out, opacity ${fadeMs}ms ease-in-out`;

    const img = document.createElement("img");
    img.src = chosenImg;
    img.onerror = () => {
      if (img.src !== FALLBACK_FX_SVG) img.src = FALLBACK_FX_SVG;
    };
    beam.appendChild(img);
    layer.appendChild(beam);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        beam.style.opacity = "1";
        beam.style.left = `${end.x}px`;
        beam.style.top = `${end.y}px`;
        beam.style.transform = `translate(-50%, -50%) scale(${fxScale.toFixed(2)}) rotate(${isCrit ? 12 : 8}deg)`;
      });
    });

    setTimeout(() => {
      const burst = document.createElement("div");
      burst.className = "fx-burst";
      burst.style.width = `${Math.round(112 * fxScale)}px`;
      burst.style.height = `${Math.round(112 * fxScale)}px`;
      burst.style.left = `${end.x}px`;
      burst.style.top = `${end.y}px`;
      layer.appendChild(burst);
      setTimeout(() => burst.remove(), 480);

      spawnFxPop(
        isCrit ? `-${dmg}!` : `-${dmg}`,
        isCrit ? "crit" : "dmg",
        end.x,
        end.y - 36
      );
    }, travelMs);

    setTimeout(() => {
      beam.style.opacity = "0";
      beam.style.transform = `translate(-50%, -50%) scale(${(fxScale * 1.18).toFixed(2)})`;
    }, travelMs + holdMs);

    setTimeout(() => beam.remove(), travelMs + holdMs + fadeMs + 60);
  }

  const log = (msg) => {
    const el = document.getElementById("battle-log");
    if (el) el.textContent = msg;
  };

  function pulseCard(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
    setTimeout(() => el.classList.remove("hit"), 150);
  }

  function renderAll() {
  const ch = CHAPTERS[chapIdx];
  const allyCard = document.getElementById("ally-card");
  const foeCard = document.getElementById("foe-card");

  const playerBg = ch.playerBg || ch.bg || "";
  const enemyBg = monster?.bg || ch.enemyBg || "";

  if (allyCard) {
    const pImgLayer = playerBg ? `url("${playerBg}"), ` : "";
    allyCard.style.backgroundImage =
      `linear-gradient(180deg, rgba(6, 12, 22, 0.25) 0%, rgba(6, 12, 22, 0.78) 100%), ` +
      `${pImgLayer}linear-gradient(135deg, #0b1220, #0f2942)`;
    allyCard.style.backgroundSize = "cover";
    allyCard.style.backgroundPosition = "center";
  }

  if (foeCard) {
    const eImgLayer = enemyBg ? `url("${enemyBg}"), ` : "";
    foeCard.style.backgroundImage =
      `linear-gradient(180deg, rgba(6, 12, 22, 0.25) 0%, rgba(6, 12, 22, 0.78) 100%), ` +
      `${eImgLayer}linear-gradient(135deg, #1a0b12, #3b0d16)`;
    foeCard.style.backgroundSize = "cover";
    foeCard.style.backgroundPosition = "center";
    foeCard.classList.toggle("is-boss", Boolean(monster?.isBoss));
  }
  const prog = getCharProgress(hero.id);
  const reqExp = needExp(prog.level);
  const skSet = getHeroSkillSet(hero);
  document.getElementById("foe-name").textContent = monster.name;
    const foeImgEl = document.getElementById("foe-img");
    setSafeImg(foeImgEl, monster.img, monster.fallback);
    if (foeImgEl) {
      if (monster?.isBoss) {
        foeImgEl.style.maxHeight = "215px";
        foeImgEl.style.maxWidth = "210px";
      } else if (monster?.isElite) {
        foeImgEl.style.maxHeight = "175px";
        foeImgEl.style.maxWidth = "185px";
      } else {
        foeImgEl.style.maxHeight = "145px";
        foeImgEl.style.maxWidth = "165px";
      }
    }
    document.getElementById("hud-hero-lv").textContent = `${hero.shortName || hero.name} Lv.${prog.level}`;
    document.getElementById("hud-gold").textContent = `Vàng: ${rpg.gold}`;
    document.getElementById("hud-kills").textContent = `Đã hạ: ${rpg.kills}`;
    document.getElementById("hud-exp-label").textContent = `EXP ${prog.exp}/${reqExp}`;
    document.getElementById("hud-exp-bar").style.width = `${Math.min(100, (prog.exp / reqExp) * 100)}%`;

    document.getElementById("story-desc").textContent = `${ch.title}: ${ch.desc}`;
    // Cập nhật huy hiệu Level & % EXP
    const lvBadgeNum = document.getElementById("royal-lv-num");
    if (lvBadgeNum) lvBadgeNum.textContent = `Lv.${prog.level}`;

    const expPctEl = document.getElementById("hud-exp-pct");
    if (expPctEl) {
      const pct = reqExp > 0 ? Math.min(100, (prog.exp / reqExp) * 100) : 0;
      expPctEl.textContent = `(${pct.toFixed(1)}%)`;
    }

    document.getElementById("hud-gold").textContent = `🪙 Vàng: ${rpg.gold}`;
    document.getElementById("hud-kills").textContent = `☠️ Đã hạ: ${rpg.kills}`;

    // Cập nhật tên chương gọn gàng & nút chuyển chương ‹ / ›
    document.getElementById("story-desc").textContent = ch.title;
    document.getElementById("story-desc").title = `${ch.title}: ${ch.desc}`;

    const prevChapBtn = document.getElementById("prev-chapter-btn");
    const nextChapBtn = document.getElementById("next-chapter-btn");
    if (prevChapBtn) {
      prevChapBtn.disabled = chapIdx <= 0;
      prevChapBtn.onclick = () => {
        if (chapIdx > 0) {
          chapIdx -= 1;
          wave = 1;
          startBattle(true);
        }
      };
    }
    if (nextChapBtn) {
      nextChapBtn.disabled = chapIdx >= CHAPTERS.length - 1;
      nextChapBtn.onclick = () => {
        if (chapIdx < CHAPTERS.length - 1) {
          chapIdx += 1;
          wave = 1;
          startBattle(true);
        }
      };
    }

    // Vẽ chuỗi node các đợt đánh + nhấn mạnh đợt BOSS cuối
    const isFinalWave = wave >= ch.waves;
    const waveBadgeEl = document.getElementById("wave-badge");
    if (waveBadgeEl) {
      waveBadgeEl.textContent = isFinalWave ? `Đợt ${wave}/${ch.waves} (BOSS)` : `Đợt ${wave}/${ch.waves}`;
      waveBadgeEl.classList.toggle("is-boss-wave", isFinalWave);
    }

    const nodesEl = document.getElementById("royal-wave-nodes");
    if (nodesEl) {
      nodesEl.innerHTML = "";
      for (let w = 1; w <= ch.waves; w += 1) {
        const isBossNode = w === ch.waves;
        const isDone = w < wave;
        const isCurrent = w === wave;

        const node = document.createElement("span");
        node.className = "royal-wave-node";
        if (isBossNode) node.classList.add("is-boss");
        if (isDone) node.classList.add("is-done");
        if (isCurrent) node.classList.add("is-current");
        node.textContent = isBossNode ? "👹" : "⚔";
        node.title = isBossNode ? `Đợt ${w}/${ch.waves} — BOSS` : `Đợt ${w}/${ch.waves}`;
        nodesEl.appendChild(node);

        if (w < ch.waves) {
          const line = document.createElement("span");
          line.className = `royal-wave-connector ${w < wave ? "is-done" : ""}`;
          nodesEl.appendChild(line);
        }
      }
    }
    document.getElementById("wave-badge").textContent = `Đợt ${wave} / ${ch.waves}`;

    document.getElementById("ally-lv").textContent = `Lv.${hero.level}`;
    document.getElementById("ally-name").textContent = hero.name;
    setSafeImg(document.getElementById("ally-img"), hero.battleImg || hero.img, FALLBACK_HERO);
    clampHeroHp();
    const safeHp = Math.max(0, Math.min(hero.maxHp, Math.round(heroHp)));
    const hpPct = hero.maxHp > 0 ? Math.max(0, Math.min(100, (safeHp / hero.maxHp) * 100)) : 0;
    document.getElementById("ally-hp-text").textContent = `${safeHp} / ${hero.maxHp} HP`;
    document.getElementById("ally-hp-bar").style.width = `${hpPct}%`;
    document.getElementById("ally-shield-text").textContent = heroShield > 0 ? `🛡️ ${Math.round(heroShield)}` : "";
    document.getElementById("ally-atk-text").textContent = `ATK ${hero.atk}`;

    document.getElementById("foe-lv").textContent = `Lv.${monster.level}`;
    const tierEl = document.getElementById("foe-tier");
    tierEl.textContent = monster.tierText;
    tierEl.className = `tag-tier ${monster.tierCls}`;
    document.getElementById("foe-name").textContent = monster.name;
    setSafeImg(document.getElementById("foe-img"), monster.img, monster.fallback);
    document.getElementById("foe-hp-text").textContent = `${Math.max(0, Math.round(monsterHp))} / ${monster.maxHp} HP`;
    document.getElementById("foe-hp-bar").style.width = `${Math.max(0, Math.min(100, (monsterHp / monster.maxHp) * 100))}%`;
    document.getElementById("foe-atk-text").textContent = `ATK ${monster.atk}`;

    document.getElementById("sk-1-title").textContent = skSet.s1.title;
    document.getElementById("sk-1-sub").textContent = `~${Math.round(hero.atk * skSet.s1.mult)} ST • CD ${(skSet.s1.cdMs / 1000).toFixed(1)}s`;

    document.getElementById("sk-2-title").textContent = skSet.s2.title;
    document.getElementById("sk-2-sub").textContent = `~${Math.round(hero.atk * skSet.s2.mult)} ST • CD ${(skSet.s2.cdMs / 1000).toFixed(1)}s`;

    document.getElementById("sk-3-title").textContent = skSet.s3.title;
    document.getElementById("sk-3-sub").textContent = `~${Math.round(hero.atk * skSet.s3.mult)} ST + Hồi • CD ${(skSet.s3.cdMs / 1000).toFixed(1)}s`;

    document.getElementById("sk-4-title").textContent = skSet.s4.title;
    document.getElementById("sk-4-sub").textContent = `+${Math.max(24, Math.round(hero.maxHp * skSet.s4.healRatio))} HP + Khiên • CD ${(skSet.s4.cdMs / 1000).toFixed(1)}s`;
document.getElementById("btn-open-shop")?.addEventListener("click", openShopModal);
    document.getElementById("close-shop-modal")?.addEventListener("click", closeShopModal);
    document.getElementById("shop-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "shop-modal") closeShopModal();
    });
    const tabsEl = document.getElementById("chapter-tabs");
    if (tabsEl) {
      tabsEl.innerHTML = "";
      CHAPTERS.forEach((c, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `chapter-btn ${i === chapIdx ? "active" : ""}`;
        b.textContent = `Ch.${c.id} (Lv.${c.baseLv}+)`;
        b.title = c.title;
        b.onclick = () => { chapIdx = i; wave = 1; startBattle(true); };
        tabsEl.appendChild(b);
      });
    }
    renderQuickAccess();
    renderCooldowns();
  }

  function renderCooldowns() {
    [["s1", "sk-1", "sk-1-cd"], ["s2", "sk-2", "sk-2-cd"], ["s3", "sk-3", "sk-3-cd"], ["s4", "sk-4", "sk-4-cd"]].forEach(([k, bId, cId]) => {
      const btn = document.getElementById(bId);
      const mask = document.getElementById(cId);
      const rem = cd[k];
      const isCooling = rem > 0;

      if (btn) {
        btn.disabled = isCooling || ended;
        btn.classList.toggle("is-cooling", isCooling);
        btn.classList.toggle("is-ready", !isCooling && !ended);
      }
      if (mask) {
        mask.style.display = isCooling ? "inline-flex" : "none";
        if (isCooling) mask.textContent = `${(rem / 1000).toFixed(1)}s`;
      }
    });
  }

  function openHeroPickerModal() {
    const modal = document.getElementById("hero-picker-modal");
    const grid = document.getElementById("hero-icon-grid");
    if (!modal || !grid) return;

    const chars = getCharacterRoster();
    grid.innerHTML = "";
    chars.forEach((c) => {
      const lv = getCharProgress(c.id).level;
      const isSel = hero?.id === c.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hero-icon-btn ${isSel ? "is-selected" : ""}`;

      const icon = document.createElement("img");
      setSafeImg(icon, c.img || c.battleImg, FALLBACK_HERO);
      btn.appendChild(icon);

      const title = document.createElement("div");
      title.style.fontWeight = "800";
      title.style.fontSize = "13px";
      title.textContent = c.shortName || c.name;
      btn.appendChild(title);

      const meta = document.createElement("div");
      meta.style.fontSize = "11px";
      meta.style.color = "#fde68a";
      meta.textContent = `${c.rarity || "R"} • Lv.${lv}`;
      btn.appendChild(meta);

      btn.onclick = () => {
        rpg.heroId = c.id;
        saveRpg();
        hero = buildHero(c);
        closeHeroPickerModal();
        startBattle(true);
      };
      grid.appendChild(btn);
    });

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeHeroPickerModal() {
    const modal = document.getElementById("hero-picker-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  function openUpgradeModal() {
    const modal = document.getElementById("upgrade-modal");
    const grid = document.getElementById("owned-gear-grid");
    const detail = document.getElementById("upgrade-focus-detail");
    const confirmBtn = document.getElementById("confirm-upgrade-btn");
    if (!modal || !grid || !detail || !confirmBtn) return;

    const catalog = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
    const ownedSet = new Set(window.EquipDropSystem?.getOwnedIds?.() || catalog.map((x) => x.id));
    const ownedList = catalog.filter((x) => ownedSet.has(x.id));

    if (!ownedList.length) {
      grid.innerHTML = `<div style="color:#94a3b8;font-size:13px;">Bạn chưa sở hữu trang bị nào để cường hóa.</div>`;
      detail.textContent = `Vàng hiện có: ${rpg.gold}`;
      confirmBtn.disabled = true;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      return;
    }

    if (!pickedUpgradeEqId || !ownedList.some((x) => x.id === pickedUpgradeEqId)) {
      pickedUpgradeEqId = hero?.equippedItems?.[0]?.id || ownedList[0].id;
    }

    grid.innerHTML = "";
    ownedList.forEach((eq) => {
      const gLv = getGearLv(eq.id);
      const st = getGearStats(eq);
      const isPicked = eq.id === pickedUpgradeEqId;

      const card = document.createElement("button");
      card.type = "button";
      card.className = `owned-gear-card ${isPicked ? "is-picked" : ""}`;

      const top = document.createElement("div");
      top.style.display = "flex";
      top.style.alignItems = "center";
      top.style.gap = "8px";

      const img = document.createElement("img");
      setSafeImg(img, eq.img, FALLBACK_GEAR);
      top.appendChild(img);

      const textWrap = document.createElement("div");
      textWrap.innerHTML = `<div style="font-weight:800;font-size:13px;">${eq.name}${gLv ? ` +${gLv}` : ""}</div><div style="font-size:11px;color:#cbd5e1;">${eq.rarity || "common"}</div>`;
      top.appendChild(textWrap);
      card.appendChild(top);

      const statLine = document.createElement("div");
      statLine.style.fontSize = "11.5px";
      statLine.style.color = "#fde68a";
      statLine.textContent = `+${st.maxHp} HP • +${st.atk} ATK${st.damageReduction ? ` • +${Math.round(st.damageReduction * 100)}% Giảm ST` : ""}`;
      card.appendChild(statLine);

      card.onclick = () => {
        pickedUpgradeEqId = eq.id;
        openUpgradeModal();
      };
      grid.appendChild(card);
    });

    const target = ownedList.find((x) => x.id === pickedUpgradeEqId) || ownedList[0];
    const tLv = getGearLv(target.id);
    const cost = getGearCost(target);
    detail.textContent = `${target.name} (+${tLv}/10) • Vàng hiện có: ${rpg.gold} • Phí cường hóa: ${cost} Vàng`;
    confirmBtn.disabled = tLv >= 10 || rpg.gold < cost;
    confirmBtn.textContent = tLv >= 10 ? "Đã đạt +10" : `⬆️ Cường hóa (${cost} Vàng)`;
    confirmBtn.onclick = () => {
      if (tLv >= 10 || rpg.gold < cost) return;
      rpg.gold -= cost;
      const levels = loadGearLevels();
      levels[target.id] = tLv + 1;
      saveGearLevels(levels);
      saveRpg();

      const prevMax = hero.maxHp;
      hero = buildHero(hero);
      const diff = hero.maxHp - prevMax;
      heroHp = Math.min(hero.maxHp, Math.max(1, diff > 0 ? heroHp + diff : heroHp));

      renderAll();
      openUpgradeModal();
      log(`⬆️ Đã cường hóa ${target.name} lên +${tLv + 1} (tốn ${cost} Vàng)!`);
    };

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeUpgradeModal() {
    const modal = document.getElementById("upgrade-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  const DUPE_GOLD_BY_RARITY = {
    common: 25,
    uncommon: 45,
    epic: 75,
    legendary: 110,
    mythical: 150
  };
function renderPngVisual(item, sizePx = 40) {
  if (typeof window.renderItemVisual === "function") {
    return window.renderItemVisual(item, sizePx);
  }
  const imgSrc = String(item?.img || "").trim();
  const safeAlt = String(item?.name || "Item").replace(/"/g, "&quot;");
  if (!imgSrc) {
    return `<img alt="${safeAlt}" style="display:none;width:${sizePx}px;height:${sizePx}px;object-fit:contain;vertical-align:middle;" />`;
  }
  return `<img src="${imgSrc}" alt="${safeAlt}" style="width:${sizePx}px;height:${sizePx}px;object-fit:contain;display:inline-block;vertical-align:middle;" onerror="this.style.display='none';" />`;
}
  function renderQuickAccess() {
    const host = document.getElementById("quick-access-slots");
    if (!host) return;

    if (!window.ItemShopSystem) {
      host.innerHTML = `<span style="font-size:12px;color:#f87171;">Chưa nạp items-shop.js</span>`;
      return;
    }

    const slots = window.ItemShopSystem.getQuickSlots();
    host.innerHTML = "";

    [0, 1, 2].forEach((idx) => {
      const itemId = slots[idx];
      const item = itemId ? window.ItemShopSystem.catalog.find((x) => x.id === itemId) : null;
      const qty = item ? window.ItemShopSystem.getCount(item.id) : 0;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `quick-slot-btn ${item && qty > 0 ? "has-item" : ""}`;
      if (item && qty > 0) {
        btn.disabled = Boolean(ended);
        btn.title = `${item.name}: ${item.desc} (Phím ${idx + 1})`;
        if (item && qty > 0) {
  btn.disabled = Boolean(ended);
  btn.title = `${item.name}: ${item.desc} (Phím ${idx + 1})`;
  btn.innerHTML = `[${idx + 1}] ${renderPngVisual(item, 40)} ${item.name} ×${qty}`; 
  btn.onclick = () => useBattleItem(item.id);
} else {
  btn.title = "Bấm để mở Bag Grid và gắn vật phẩm";
  btn.textContent = `[${idx + 1}] + Trống`;
  btn.onclick = () => openBagGridModal();
}
        btn.onclick = () => useBattleItem(item.id);
      } else {
        btn.title = "Bấm để mở Bag Grid và gắn vật phẩm";
        btn.textContent = `[${idx + 1}] + Trống`;
        btn.onclick = () => openBagGridModal();
      }
      host.appendChild(btn);
    });
  }

  function openBagGridModal() {
    const ITEM_RARITY_THEME = {
    COMMON: { label: "COMMON", color: "#cbd5e1", border: "rgba(148, 163, 184, 0.45)", bg: "rgba(15, 23, 42, 0.85)" },
    RARE: { label: "RARE", color: "#38bdf8", border: "rgba(56, 189, 248, 0.55)", bg: "rgba(12, 74, 110, 0.35)" },
    EPIC: { label: "EPIC", color: "#c084fc", border: "rgba(192, 132, 252, 0.6)", bg: "rgba(88, 28, 135, 0.35)" },
    LEGENDARY: { label: "LEGENDARY", color: "#fbbf24", border: "rgba(251, 191, 36, 0.65)", bg: "rgba(120, 53, 15, 0.35)" },
    LIMITED: { label: "LIMITED", color: "#fb7185", border: "rgba(251, 113, 133, 0.65)", bg: "rgba(136, 19, 55, 0.35)" }
  };
  const modal = document.getElementById("bag-grid-modal");
  const grid = document.getElementById("mobile-bag-grid");
  const info = document.getElementById("bag-selected-info");
  if (!modal || !grid) return;

  const catalog = Array.isArray(window.ItemShopSystem?.catalog)
    ? window.ItemShopSystem.catalog
    : [];
  const bag = window.ItemShopSystem?.getBag?.() || {};
  const slots = window.ItemShopSystem?.getQuickSlots?.() || [null, null, null];

  const ownedItems = catalog.filter(
    (it) => it.type !== "gacha_ticket" && (Number(bag[it.id]) || 0) > 0
  );

  if (!ownedItems.some((x) => x.id === selectedBagItemId)) {
    selectedBagItemId = ownedItems[0]?.id || null;
  }

  const totalCells = Math.max(12, Math.ceil((ownedItems.length + 2) / 4) * 4);
  grid.innerHTML = "";

  for (let i = 0; i < totalCells; i += 1) {
    const it = ownedItems[i] || null;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "bag-cell";

    if (!it) {
      cell.style.opacity = "0.35";
      cell.style.cursor = "default";
      cell.innerHTML = `<span style="font-size:18px;color:#64748b;">·</span>`;
      grid.appendChild(cell);
      continue;
    }

    const qty = Number(bag[it.id]) || 0;
    const slotIdx = slots.indexOf(it.id);
    if (it.id === selectedBagItemId) cell.classList.add("is-selected");

    const visualHtml = renderPngVisual(it, 56);

    cell.innerHTML = `
      ${slotIdx !== -1 ? `<span class="bag-cell-pin">Q${slotIdx + 1}</span>` : ""}
      ${visualHtml}
      <span class="bag-cell-qty">×${qty}</span>
    `;
    cell.onclick = () => {
      selectedBagItemId = it.id;
      openBagGridModal();
    };
    grid.appendChild(cell);
  }

  const pinBtn1 = document.getElementById("bag-pin-slot-1");
  const pinBtn2 = document.getElementById("bag-pin-slot-2");
  const pinBtn3 = document.getElementById("bag-pin-slot-3");
  const useNowBtn = document.getElementById("bag-use-now-btn");
  const picked = ownedItems.find((x) => x.id === selectedBagItemId) || null;

  if (!picked) {
    if (info) {
      info.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px dashed rgba(148,163,184,0.3);color:#94a3b8;font-size:13px;">
          <span>Túi đồ đang trống — hãy mở <strong>Cửa hàng</strong> để mua vật phẩm.</span>
        </div>
      `;
    }
    [pinBtn1, pinBtn2, pinBtn3, useNowBtn].forEach((b) => {
      if (b) b.disabled = true;
    });
  } else {
    const curSlot = slots.indexOf(picked.id);
    const rKey = String(picked.rarity || "COMMON").toUpperCase();
    const theme = ITEM_RARITY_THEME[rKey] || ITEM_RARITY_THEME.COMMON;
    const qtyOwned = Number(bag[picked.id]) || 0;

    if (info) {
      info.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;border:1.5px solid ${theme.border};background:${theme.bg};">
          <div style="width:54px;height:54px;border-radius:10px;background:rgba(2,6,23,0.75);border:1px solid ${theme.border};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${renderPngVisual(picked, 44)}
          </div>
          <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
              <strong style="font-size:14.5px;color:${theme.color};">${picked.name}</strong>
              <span style="font-size:10px;font-weight:900;padding:2px 6px;border-radius:999px;border:1px solid ${theme.border};color:${theme.color};">
                ${theme.label}
              </span>
              <span style="font-size:11.5px;font-weight:800;color:#fde68a;">×${qtyOwned}</span>
              ${curSlot !== -1 ? `<span style="font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:#0284c7;color:#fff;">Ô nhanh [${curSlot + 1}]</span>` : ""}
            </div>
            <div style="font-size:12.5px;color:#e2e8f0;line-height:1.4;">${picked.desc}</div>
          </div>
        </div>
      `;
    }
    [pinBtn1, pinBtn2, pinBtn3].forEach((b, idx) => {
      if (!b) return;
      const curSlotItemId = slots[idx];
      const curSlotItem = curSlotItemId
        ? catalog.find((x) => x.id === curSlotItemId) || null
        : null;
      const isPinned = curSlotItemId === picked.id;

      const slotMiniVisual = curSlotItem
        ? renderPngVisual(curSlotItem, 18)
        : `<span style="opacity:0.45;font-size:11px;">Trống</span>`;

      b.disabled = false;
      b.style.display = "inline-flex";
      b.style.alignItems = "center";
      b.style.gap = "6px";
      b.style.borderRadius = "10px";
      b.style.padding = "7px 11px";
      b.style.fontSize = "12px";
      b.style.fontWeight = "800";
      b.style.border = isPinned
        ? "1px solid rgba(248, 113, 113, 0.65)"
        : "1px solid rgba(148, 163, 184, 0.35)";
      b.style.background = isPinned
        ? "rgba(127, 29, 29, 0.45)"
        : "rgba(30, 41, 59, 0.85)";
      b.style.color = isPinned ? "#fca5a5" : "#e2e8f0";

      b.innerHTML = `
        <span>${isPinned ? `Gỡ Ô [${idx + 1}]` : `Gắn Ô [${idx + 1}]`}</span>
        ${slotMiniVisual}
      `;

      b.onclick = () => {
        window.ItemShopSystem?.setQuickSlot?.(idx, isPinned ? null : picked.id);
        renderQuickAccess?.();
        openBagGridModal();
      };
    });
    if (useNowBtn) {
      useNowBtn.disabled = Boolean(ended);
      useNowBtn.onclick = () => {
        useBattleItem(picked.id);
        openBagGridModal();
      };
    }
  }

  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

  function closeBagGridModal() {
    const modal = document.getElementById("bag-grid-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }
  function useBattleItem(itemId) {
    if (ended || !window.ItemShopSystem || !hero) return;
    const item = window.ItemShopSystem.catalog.find((x) => x.id === itemId);
    if (!item) return;

    const eff = window.ItemShopSystem.getEffect?.(item) || {
      type: item?.effect?.type ?? item?.type,
      value: Number(item?.effect?.value ?? item?.value ?? 0)
    };
    if (!eff.type || eff.type === "gacha_ticket") return;

    const ok = window.ItemShopSystem.consume(itemId);
    if (!ok) {
      log(`⚠️ Hết ${item.name}!`);
      renderQuickAccess();
      return;
    }

    const allyPos = getCenterPos(document.getElementById("ally-img"), 200, 260);
    const foePos = getCenterPos(document.getElementById("foe-img"), 600, 260);

    if (eff.type === "heal") {
  const heal = Math.max(1, Math.round(eff.value));
  heroHp = Math.min(hero.maxHp, heroHp + heal);
  launchSkillAtFoe({ fxType: "heal", fxScale: 1.25 }, 0, false);
  spawnFxPop(`+${heal} HP`, "heal", allyPos.x, allyPos.y - 24);
  log(`🎒 Dùng ${item.name}: hồi +${heal} HP!`);
} else if (eff.type === "shield") {
  const shd = Math.max(1, Math.round(eff.value));
  heroShield += shd;
  launchSkillAtFoe({ fxType: "heal", fxScale: 1.2 }, 0, false);
  spawnFxPop(`+${shd} Khiên`, "heal", allyPos.x, allyPos.y - 24);
  log(`🎒 Dùng ${item.name}: nhận +${shd} Khiên!`);
} else if (eff.type === "atk_buff") {
  const addAtk = Math.max(1, Math.round(eff.value));
  waveAtkFlat += addAtk;
  launchSkillAtFoe({ fxType: "heal", fxScale: 1.3 }, 0, false);
  spawnFxPop(`+${addAtk} ATK`, "crit", allyPos.x, allyPos.y - 24);
  log(`🎒 Dùng ${item.name}: tăng +${addAtk} ATK trong đợt này!`);
} else if (eff.type === "reduce_cd" || eff.type === "reset_cd") {
  const cutMs = Math.max(500, Math.round(eff.value || 3500));
  ["s1", "s2", "s3", "s4"].forEach((k) => {
    cd[k] = Math.max(0, cd[k] - cutMs);
  });
  launchSkillAtFoe({ fxType: "heal", fxScale: 1.35 }, 0, false);
  spawnFxPop(`⚡ -${(cutMs / 1000).toFixed(1)}s CD!`, "heal", allyPos.x, allyPos.y - 24);
  log(`🎒 Dùng ${item.name}: giảm ${(cutMs / 1000).toFixed(1)}s hồi chiêu Q/W/E/R!`);
} else if (eff.type === "nuke") {
  const dmg = Math.max(1, Math.round(eff.value));
  monsterHp = Math.max(0, monsterHp - dmg);
  pulseCard("foe-card");
  launchSkillAtFoe({ fxType: "crit", fxScale: 1.85, travelMs: 520 }, dmg, true);
  if (monsterHp <= 0) {
    renderAll();
    onWinMonster();
    return;
  }
  log(`🎒 Dùng ${item.name}: gây ${dmg} ST chuẩn lên ${monster.name}!`);
}

    renderAll();
  }
  function openShopModal() {
    const ch = CHAPTERS[chapIdx] || CHAPTERS[0];
    const chapMult = Number(ch?.atkMult) || 1;
    const modal = document.getElementById("shop-modal");
    const grid = document.getElementById("shop-items-grid");
    const goldPill = document.getElementById("shop-gold-pill");
    if (!modal || !grid || !window.ItemShopSystem) return;
    const latest = loadRpg();
    rpg.gold = latest.gold;
    if (goldPill) goldPill.textContent = `Vàng: ${rpg.gold}`;

    grid.innerHTML = "";
    window.ItemShopSystem.catalog.forEach((it) => {
      const eff = window.ItemShopSystem.getEffect?.(it) || {
        type: it?.effect?.type ?? it?.type,
        value: Number(it?.effect?.value ?? it?.value ?? 0)
      };
      const priceGold =
        window.ItemShopSystem.getGoldPrice?.(it) ??
        Number(it?.price?.gold ?? it?.priceGold ?? 0);

      const maxTickets = Number(window.ItemShopSystem.maxGachaTickets) || 50;
      const curTickets = Number(window.ItemShopSystem.getGachaTickets?.() ?? 0);
      const isTicket = eff.type === "gacha_ticket";
      const isTicketFull = isTicket && curTickets >= maxTickets;
      const isDisabled = isTicketFull || rpg.gold < priceGold;
      const ownedQty = window.ItemShopSystem.getCount(it.id);

      const card = document.createElement("div");
      card.className = "owned-gear-card";
      card.style.cursor = "default";
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:14px;color:#fde68a;">${renderPngVisual(it, 40)} ${it.name}</strong>
          <span style="font-size:11px;color:#93c5fd;">${isTicket ? `${curTickets}/${maxTickets} vé` : `Đang có: ${ownedQty}`}</span>
        </div>
        <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">${it.desc}</div>
        <button type="button" class="btn btn-upgrade" style="margin-top:4px;width:100%;" ${isDisabled ? "disabled" : ""}>
          ${isTicketFull ? `Tối đa (${maxTickets}/${maxTickets} vé)` : `Mua (${priceGold} Vàng)`}
        </button>
      `;
      card.querySelector("button").onclick = () => {
        const res = window.ItemShopSystem.buy(it.id, 1, chapMult);
        const synced = loadRpg();
        rpg.gold = synced.gold;
        log(res.msg);
        renderAll();
        openShopModal();
      };
      grid.appendChild(card);
    });

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeShopModal() {
    const modal = document.getElementById("shop-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }
function showStoryDropBanner(dropRes, dupeGold) {
  if (!dropRes?.dropped || !dropRes.item) return;
  const eq = dropRes.item;
  const rLabel = String(eq.rarity || "common").toUpperCase();
  const st = getGearStats(eq);

  const foePos = getCenterPos(
    document.getElementById("foe-img"),
    window.innerWidth * 0.65,
    window.innerHeight * 0.42
  );
  spawnFxPop(
    dropRes.isNew ? `🎁 ${eq.name}!` : `♻️ +${dupeGold} Vàng`,
    "crit",
    foePos.x,
    foePos.y - 36
  );

  const toast = document.getElementById("story-drop-toast");
  const imgEl = document.getElementById("story-drop-img");
  const titleEl = document.getElementById("story-drop-title");
  const subEl = document.getElementById("story-drop-sub");
  if (!toast || !titleEl || !subEl) return;

  if (imgEl) setSafeImg(imgEl, eq.img, FALLBACK_GEAR);
  titleEl.textContent = dropRes.isNew
    ? `🎁 Rớt trang bị mới [${rLabel}]: ${eq.name}`
    : `♻️ Trùng trang bị [${rLabel}]: ${eq.name} (+${dupeGold} Vàng)`;

  const statParts = [];
  if (st.maxHp) statParts.push(`+${st.maxHp} HP`);
  if (st.atk) statParts.push(`+${st.atk} ATK`);
  if (st.damageReduction) statParts.push(`+${Math.round(st.damageReduction * 100)}% Giảm ST`);
  subEl.textContent = statParts.length ? statParts.join(" • ") : "Đã thêm vào kho trang bị";

  toast.classList.remove("is-show");
  void toast.offsetWidth;
  toast.classList.add("is-show");

  clearTimeout(dropToastTimer);
  dropToastTimer = setTimeout(() => {
    toast.classList.remove("is-show");
  }, 3600);
}
  function onWinMonster() {
    const ch = CHAPTERS[chapIdx];
    const prog = getCharProgress(hero.id);
    prog.exp += monster.exp;
    rpg.gold += monster.gold;
    rpg.kills += 1;

    let up = false;
    while (prog.exp >= needExp(prog.level)) {
      prog.exp -= needExp(prog.level);
      prog.level += 1;
      up = true;
    }

    const dropRes = window.EquipDropSystem?.rollStoryDrop?.({
      isBoss: Boolean(monster.isBoss),
      isElite: Boolean(monster.isElite),
      chapterId: ch.id
    }) || { dropped: false };

    let dropText = "";
    let dupeGold = 0;
    if (dropRes.dropped && dropRes.item) {
      const rKey = String(dropRes.item.rarity || "common").toLowerCase();
      if (dropRes.isNew) {
        dropText = ` • 🎁 RỚT TRANG BỊ MỚI: [${rKey.toUpperCase()}] ${dropRes.item.name}!`;
        showStoryDropBanner(dropRes, 0);
      } else {
        dupeGold = DUPE_GOLD_BY_RARITY[rKey] || 25;
        rpg.gold += dupeGold;
        dropText = ` • ♻️ Rớt trùng ${dropRes.item.name} (+${dupeGold} Vàng)`;
        showStoryDropBanner(dropRes, dupeGold);
      }
    }

    spawnRewardLootPop(monster.exp, monster.gold, dupeGold);

    try {
      const gKey = "quiz_battle_gacha_v1";
      const g = JSON.parse(localStorage.getItem(gKey) || "null") || { coins: 250, tickets: 2, unlocked: ["nobita", "doraemon", "luffy"], stars: {} };
      g.coins = (Number(g.coins) || 0) + Math.round(monster.gold * 0.6);
      localStorage.setItem(gKey, JSON.stringify(g));
    } catch (_) {}

    saveRpg();
    if (up) {
      hero = buildHero(hero);
      heroHp = hero.maxHp;
    }

    if (wave < ch.waves) {
      wave += 1;
      log(`✅ Hạ ${monster.name}! +${monster.exp} EXP, +${monster.gold} Vàng${up ? ` • 🎉 LÊN Lv.${hero.level}!` : ""}${dropText}`);
      renderAll();
      setTimeout(() => { if (!ended) startBattle(false); }, dropRes.dropped ? 1050 : 600);
    } else {
      ended = true;
      renderAll();
      log(`🏆 XONG ${ch.title}! +${monster.exp} EXP, +${monster.gold} Vàng${up ? ` • 🎉 LÊN Lv.${hero.level}!` : ""}${dropText} — Bấm "Quái mới" để đánh tiếp.`);
    }
  }

  function triggerSkill(key) {
    const skSet = getHeroSkillSet(hero);
    const skillDef = skSet?.[key];
    if (!skillDef || ended || cd[key] > 0) return;
    cd[key] = skillDef.cdMs;

    const eff = hero.effect || {};
    const allyPos = getCenterPos(document.getElementById("ally-img"), 200, 260);

    if (skillDef.fxType === "heal") {
      const heal = Math.max(24, Math.round(hero.maxHp * (skillDef.healRatio || 0.25)));
      const shd = Math.max(15, Math.round(hero.maxHp * (skillDef.shieldRatio || 0.18)));
      heroHp = Math.min(hero.maxHp, heroHp + heal);
      heroShield += shd;
      renderAll();
      launchSkillAtFoe(skillDef, 0, false);
      spawnFxPop(`+${heal} HP`, "heal", allyPos.x, allyPos.y - 24);
      log(`${hero.name} dùng ${skillDef.label}: hồi +${heal} HP, +${shd} Khiên!`);
      return;
    }

    strikes += 1;
    const passiveCritHit =
      Number(eff.critEveryCombo) > 0 && strikes % Number(eff.critEveryCombo) === 0;
    const isCrit = passiveCritHit || Math.random() < (skillDef.critChance || 0.2);
    const critMult = passiveCritHit
      ? Math.max(Number(skillDef.critMult) || 1.75, Number(eff.critMult) || 1.75)
      : (Number(skillDef.critMult) || 1.75);

    const effectiveAtk = Math.max(1, hero.atk + waveAtkFlat);
    let dmg = Math.round(effectiveAtk * (skillDef.mult || 1.0) * (isCrit ? critMult * 0.72 : 1));

    if (isCrit && hero.passives.has("cosmos_overdrive")) dmg += Math.round(hero.atk * 0.15);
    if (strikes % 2 === 0 && hero.passives.has("thunder_step")) dmg += Math.round(monster.maxHp * 0.08);
    if (skillDef.healRatio) {
      heroHp = Math.min(hero.maxHp, heroHp + Math.max(20, Math.round(hero.maxHp * skillDef.healRatio)));
    }
    if (hero.passives.has("aegis_ward") && strikes % 3 === 0) heroShield += Math.round(hero.maxHp * 0.18);

    const extraNotes = [];
    if (passiveCritHit && eff.label) {
      extraNotes.push(`⚡ ${eff.label}`);
    }

    if (Number(eff.healEveryCombo) > 0 && Number(eff.healAmount) > 0 && strikes % Number(eff.healEveryCombo) === 0) {
      const pHeal = Math.round(Number(eff.healAmount));
      heroHp = Math.min(hero.maxHp, heroHp + pHeal);
      spawnFxPop(`+${pHeal} HP`, "heal", allyPos.x, allyPos.y - 52);
      extraNotes.push(`+${pHeal} HP (${eff.label || "Nội tại"})`);
    }

    if (Number(eff.bonusTimeSec) > 0) {
      const cdCutMs = Math.round(Number(eff.bonusTimeSec) * 250);
      ["s1", "s2", "s3", "s4"].forEach((k) => {
        if (k !== key && cd[k] > 0) cd[k] = Math.max(0, cd[k] - cdCutMs);
      });
    }

    monsterHp = Math.max(0, monsterHp - dmg);
    pulseCard("foe-card");
    renderAll();
    launchSkillAtFoe(skillDef, dmg, isCrit);

    if (monsterHp <= 0) {
      onWinMonster();
    } else {
      const noteStr = extraNotes.length ? ` [${extraNotes.join(" • ")}]` : "";
      log(`${hero.name} dùng ${skillDef.label} gây ${dmg} ST lên ${monster.name}.${noteStr}`);
    }
  }
  function foeAttack() {
    if (ended) return;
    foeAttackCount += 1;
    const isHeavy = (monster.isBoss || monster.isElite) && foeAttackCount % 3 === 0;
    const rawDmg = monster.atk * (isHeavy ? 1.5 : 1.0);

    let dmg = Math.max(6, Math.round(rawDmg * (1 - (hero.damageReduction || 0))));
    let absorbed = 0;
    if (heroShield > 0) {
      absorbed = Math.min(heroShield, dmg);
      heroShield -= absorbed;
      dmg -= absorbed;
    }
    heroHp = Math.max(0, heroHp - dmg);
    pulseCard("ally-card");
    const allyPos = getCenterPos(document.getElementById("ally-img"), 200, 260);
    spawnFxPop(`-${dmg}`, "foe-dmg", allyPos.x, allyPos.y - 24);

    const heavyTag = isHeavy ? "💥 ĐÒN NẶNG! " : "";
    if (hero.passives.has("phoenix_rebirth") && !rebirthDone && heroHp > 0 && heroHp < hero.maxHp * 0.3) {
      rebirthDone = true;
      const rev = Math.max(1, Math.round(hero.maxHp * 0.25));
      heroHp = Math.min(hero.maxHp, heroHp + rev);
      log(`${heavyTag}${monster.name} đánh (-${dmg} HP) • ${hero.name} kích hoạt Niết Bàn hồi +${rev} HP!`);
    } else if (heroHp <= 0) {
      heroHp = 0;
      ended = true;
      log(`💀 ${hero.name} đã gục trước ${heavyTag}${monster.name}. Bấm "Đánh lại" để thử lại.`);
    } else {
      log(
        `${heavyTag}${monster.name} tấn công gây ${dmg} ST${absorbed > 0 ? ` (Khiên chặn ${absorbed})` : ""}.`
      );
    }
    renderAll();
  }

  function loop(now) {
    const dt = Math.min(200, Math.max(0, now - lastNow));
    lastNow = now;

    if (!ended) {
      if (window.CHARACTERS && window.CHARACTERS !== proxiedRosterRef) {
        syncWithLatestRoster(false);
      }

      let tickCd = false;
      ["s1", "s2", "s3", "s4"].forEach((k) => {
        if (cd[k] > 0) { cd[k] = Math.max(0, cd[k] - dt); tickCd = true; }
      });
      if (tickCd) renderCooldowns();

      if (monster && now - lastFoeHitAt >= monster.intervalMs) {
        lastFoeHitAt = now;
        foeAttack();
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  function startBattle(fullReset) {
    waveAtkFlat = 0;
    const chars = getCharacterRoster();
    lastRosterSig = computeRosterSignature(chars);
    const chosen = chars.find((c) => c.id === (hero?.id || rpg.heroId)) || chars[0] || null;
    hero = buildHero(chosen);

    if (fullReset) {
      heroHp = hero.maxHp;
      heroShield = hero.passives.has("aegis_ward") ? Math.round(hero.maxHp * 0.18) : 0;
      strikes = 0;
      foeAttackCount = 0;
      rebirthDone = false;
      cd.s1 = cd.s2 = cd.s3 = cd.s4 = 0;
    }

    monster = spawnMonster();
    monsterHp = monster.maxHp;
    ended = false;
    lastNow = performance.now();
    lastFoeHitAt = performance.now();
    renderAll();
  }

  window.refreshStoryRoster = () => syncWithLatestRoster(false);

  function init() {
    getCharacterRoster();

    document.getElementById("sk-1")?.addEventListener("click", () => triggerSkill("s1"));
    document.getElementById("sk-2")?.addEventListener("click", () => triggerSkill("s2"));
    document.getElementById("sk-3")?.addEventListener("click", () => triggerSkill("s3"));
    document.getElementById("sk-4")?.addEventListener("click", () => triggerSkill("s4"));

    document.getElementById("btn-choose-hero")?.addEventListener("click", () => {
      syncWithLatestRoster(false);
      openHeroPickerModal();
    });
    document.getElementById("close-hero-picker")?.addEventListener("click", closeHeroPickerModal);
    document.getElementById("hero-picker-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "hero-picker-modal") closeHeroPickerModal();
    });

    document.getElementById("btn-open-equip")?.addEventListener("click", () => {
      getCharacterRoster();
      window.openEquipmentModal?.();
    });

    document.getElementById("btn-open-upgrade")?.addEventListener("click", openUpgradeModal);
    document.getElementById("close-upgrade-modal")?.addEventListener("click", closeUpgradeModal);
    document.getElementById("upgrade-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "upgrade-modal") closeUpgradeModal();
    });

    document.getElementById("reset-stage-btn")?.addEventListener("click", () => {
      wave = 1;
      startBattle(true);
    });

    document.getElementById("next-monster-btn")?.addEventListener("click", () => {
      const ch = CHAPTERS[chapIdx];
      wave = wave >= ch.waves ? 1 : wave + 1;
      startBattle(ended);
    });

    window.addEventListener("storage", (e) => {
      if (!e.key || e.key === EQUIP_KEY || e.key === EQUIP_LV_KEY || e.key === RPG_KEY) {
        syncWithLatestRoster(false);
      }
    });

    window.addEventListener("focus", () => syncWithLatestRoster(false));

    document.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (k === "1" || k === "q") triggerSkill("s1");
      if (k === "2" || k === "w") triggerSkill("s2");
      if (k === "3" || k === "e") triggerSkill("s3");
      if (k === "4" || k === "r") triggerSkill("s4");
    });
    
    startBattle(true);
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.id === "btn-open-bag" || btn.id === "btn-open-bag-inline") {
    e.preventDefault();
    openBagGridModal();
  } else if (btn.id === "close-bag-grid-modal") {
    e.preventDefault();
    closeBagGridModal();
  }
});

// Bấm ra ngoài vùng tối của modal cũng tự đóng
document.getElementById("bag-grid-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "bag-grid-modal") closeBagGridModal();
});
document.getElementById("shop-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "shop-modal") closeShopModal();
});
})();
function mergeSkillSlot(baseSlot, customSlot) {
  const b = baseSlot || {};
  const c = customSlot || {};
  return {
    ...b,
    ...c,
    title: String(c.title || "").trim() || b.title || "",
    label: String(c.label || "").trim() || b.label || "",
    fxImg: String(c.fxImg || "").trim() || b.fxImg || ""
  };
}

function getHeroSkillSet(currentHero) {
  const baseSet = window.STORY_SKILL_SET || {};
  const custom = currentHero?.skills && typeof currentHero.skills === "object"
    ? currentHero.skills
    : {};

  return {
    s1: mergeSkillSlot(baseSet.s1, custom.s1),
    s2: mergeSkillSlot(baseSet.s2, custom.s2),
    s3: mergeSkillSlot(baseSet.s3, custom.s3),
    s4: mergeSkillSlot(baseSet.s4, custom.s4)
  };
}
