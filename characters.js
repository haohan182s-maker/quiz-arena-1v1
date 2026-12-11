window.CHARACTERS = [
  {
    id: "nobita",
    name: "Nobita",
    shortName: "Nobita",
    rarity: "R",
    img: "./icon/Nobita.png",
    battleImg: "./nhanvat/Nobita.png",
    maxHp: 240,
    atk: 36,
    counterAtk: 18,
    effect: {
      label: "Súng không khí",
      effectImg: "./aeffect/NobitaNormal.png",
      critImg: "./aeffect/NobitaCrit.png",
      scoreMult: 1.05,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 2,
      critMult: 1.75,
      damageReduction: 0.12,
      bonusTimeSec: 0
    }
  },
  {
    id: "doraemon",
    name: "Doraemon",
    shortName: "Doraemon",
    rarity: "R",
    img: "./icon/Doraemon.png",
    battleImg: "./nhanvat/Doraemon.png",
    maxHp: 270,
    atk: 32,
    counterAtk: 20,
    effect: {
      label: "Bánh rán thần lực",
      effectImg: "./aeffect/DoraemonCrit.png",
      critImg: "./aeffect/DoraemonCrit.png",
      scoreMult: 1.1,
      healEveryCombo: 2,
      healAmount: 35,
      critEveryCombo: 3,
      critMult: 1.4,
      damageReduction: 0.2,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "meliodas",
    name: "Meliodas",
    shortName: "Meliodas",
    rarity: "SR",
    img: "./icon/Meliodas.png",
    battleImg: "./nhanvat/Meliodas.png",
    maxHp: 340,
    atk: 26,
    counterAtk: 28,
    effect: {
      label: "Phản đòn ma thần",
      effectImg: "./aeffect/MeliodasNormal.png",
      critImg: "./aeffect/MeliodasCrit.png",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 35,
      critEveryCombo: 2,
      critMult: 1.65,
      damageReduction: 0.15,
      bonusTimeSec: 0
    }
  },
  {
    id: "aizen",
    name: "Aizen",
    shortName: "Aizen",
    rarity: "SR",
    img: "./icon/Aizen.png",
    battleImg: "./nhanvat/Aizen.png",
    maxHp: 180,
    atk: 44,
    counterAtk: 20,
    effect: {
      label: "Kính hoa thủy nguyệt",
      effectImg: "./aeffect/AizenCrit.png",
      critImg: "./aeffect/AizenCrit.png",
      scoreMult: 1.15,
      healEveryCombo: 3,
      healAmount: 45,
      critEveryCombo: 2,
      critMult: 2.0,
      damageReduction: 0.15,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "luffy",
    name: "Luffy",
    shortName: "Luffy",
    rarity: "SR",
    img: "./icon/Luffy.png",
    battleImg: "./nhanvat/Luffy.png",
    maxHp: 330,
    atk: 30,
    counterAtk: 20,
    effect: {
      label: "Cao su siêu bền",
      effectImg: "./aeffect/LuffyNormal.png",
      critImg: "./aeffect/LuffyCrit.png",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 35,
      critEveryCombo: 2,
      critMult: 1.45,
      damageReduction: 0.15,
      bonusTimeSec: 0
    }
  },
  {
    id: "goku",
    name: "Goku",
    shortName: "Goku",
    rarity: "SR",
    img: "./icon/Goku.png",
    battleImg: "./nhanvat/Goku.png",
    maxHp: 300,
    atk: 34,
    counterAtk: 20,
    effect: {
      label: "Bùng nổ Super Saiyan",
      effectImg: "./aeffect/GokuNormal.png",
      critImg: "./aeffect/GokuCrit.png",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 65,
      critEveryCombo: 2,
      critMult: 1.65,
      damageReduction: 0.12,
      bonusTimeSec: 0.5
    }
  },
  {
    id: "beerus",
    name: "Beerus",
    shortName: "Beerus",
    rarity: "SSR",
    img: "./icon/Beerus.png",
    battleImg: "./nhanvat/Beerus.png",
    maxHp: 420,
    atk: 22,
    counterAtk: 22,
    effect: {
      label: "Uy quyền Hủy Diệt",
      effectImg: "./aeffect/BeerusNormal.png",
      critImg: "./aeffect/BeerusCrit.png",
      scoreMult: 1.08,
      healEveryCombo: 3,
      healAmount: 55,
      critEveryCombo: 2,
      critMult: 1.65,
      damageReduction: 0.18,
      bonusTimeSec: 0
    }
  },
  {
    id: "saitama",
    name: "Saitama",
    shortName: "Saitama",
    rarity: "SSR",
    img: "./icon/Saitama.png",
    battleImg: "./nhanvat/Saitama.png",
    maxHp: 1,
    atk: 65,
    counterAtk: 22,
    effect: {
      label: "Đòn nghiêm túc",
      effectImg: "./aeffect/SaitamaNormal.png",
      critImg: "./aeffect/SaitamaCrit.png",
      scoreMult: 1.5,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 4,
      critMult: 3.5,
      damageReduction: 0,
      bonusTimeSec: 0
    }
  },
  {
    id: "gojo",
    name: "Gojo",
    shortName: "Gojo",
    rarity: "SSR",
    img: "./icon/Gojo.png",
    battleImg: "./nhanvat/Gojo.png",
    maxHp: 310,
    atk: 42,
    counterAtk: 24,
    effect: {
      label: "Vô lượng không xứ",
      effectImg: "./aeffect/GojoNormal.png",
      critImg: "./aeffect/GojoCrit.png",
      scoreMult: 1.2,
      healEveryCombo: 3,
      healAmount: 40,
      critEveryCombo: 2,
      critMult: 1.8,
      damageReduction: 0.15,
      bonusTimeSec: 0.5
    }
  },
  {
    id: "win",
    name: "Win",
    shortName: "Win",
    rarity: "LIMITED",
    img: "./icon/Win.png",
    battleImg: "./nhanvat/Win.png",
    maxHp: 290,
    atk: 35,
    counterAtk: 21,
    effect: {
      label: "Bão tốc chiến thắng",
      effectImg: "./aeffect/WinNormal.png",
      critImg: "./aeffect/WinCrit.png",
      scoreMult: 1.12,
      healEveryCombo: 3,
      healAmount: 30,
      critEveryCombo: 2,
      critMult: 1.7,
      damageReduction: 0.14,
      bonusTimeSec: 0.5
    }
  },
  {
    id: "luc",
    name: "Lực",
    shortName: "Lực",
    rarity: "LIMITED",
    img: "./icon/Luc.png",
    battleImg: "./nhanvat/Luc.png",
    maxHp: 380,
    atk: 38,
    counterAtk: 28,
    effect: {
      label: "Cương lực áp đảo",
      effectImg: "./aeffect/LucNormal.png",
      critImg: "./aeffect/LucCrit.png",
      scoreMult: 1.15,
      healEveryCombo: 3,
      healAmount: 45,
      critEveryCombo: 2,
      critMult: 1.75,
      damageReduction: 0.2,
      bonusTimeSec: 0
    }
  }
];

window.EFFECT_ASSETS = {
  hit: "./aeffect/GokuNormal.png",
  crit: "./aeffect/GokuCrit.png",
  heal: "https://i.postimg.cc/LXRSNHfz/stock-vector-healing-flat-illustration-symbol-and-icon-healing-effect-for-your-games-for-your-art-or.png"
};

window.DEFAULT_SKILL_EFFECT = {
  label: "Kỹ năng cơ bản (Chưa cập nhật)",
  effectImg: "",
  critImg: "",
  hitImg: "",
  healImg: "",
  scoreMult: 1.0,
  healEveryCombo: 3,
  healAmount: 30,
  critEveryCombo: 2,
  critMult: 1.5,
  damageReduction: 0.1,
  bonusTimeSec: 0
};

/**
 * Kế thừa effect skill cho nhân vật:
 * - Luôn có khung mặc định từ DEFAULT_SKILL_EFFECT để tướng C2 chưa có `effect` không bị lỗi.
 * - Nếu tướng có `inheritEffectFrom` / `parentId` (ví dụ trỏ tới tướng gốc) thì kế thừa effect của tướng đó trước,
 *   sau đó mới ghi đè các field riêng của chính tướng (nếu có).
 */
window.resolveCharacterEffect = function resolveCharacterEffect(char, roster) {
  const list = Array.isArray(roster) ? roster : Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
  const base = { ...(window.DEFAULT_SKILL_EFFECT || {}) };
  if (!char || typeof char !== "object") return base;

  const visited = new Set([char.id].filter(Boolean));
  const parentId = char.inheritEffectFrom || char.parentId || null;
  if (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = list.find((item) => item && item.id === parentId);
    if (parent && parent.effect && typeof parent.effect === "object") {
      Object.assign(base, parent.effect);
    }
  }

  if (char.effect && typeof char.effect === "object") {
    Object.assign(base, char.effect);
  }

  const assets = window.EFFECT_ASSETS || {};
  if (!base.effectImg) base.effectImg = base.hitImg || assets.hit || "";
  if (!base.critImg) base.critImg = assets.crit || base.effectImg || "";
  if (!base.hitImg) base.hitImg = base.effectImg || assets.hit || "";
  if (!base.healImg) base.healImg = assets.heal || base.effectImg || "";

  return base;
};

(function preloadCharacterAssets() {
  if (!Array.isArray(window.CHARACTERS)) return;

  const urls = new Set();
  const pushValid = (raw) => {
    const s = String(raw || "").trim();
    if (s && s !== "..." && !s.startsWith("...") && !s.includes("${")) {
      urls.add(s);
    }
  };

  window.CHARACTERS.forEach((c) => {
    const eff = window.resolveCharacterEffect(c, window.CHARACTERS);
    pushValid(c.img);
    pushValid(c.battleImg);
    pushValid(eff.effectImg);
    pushValid(eff.critImg);
    pushValid(eff.hitImg);
    pushValid(eff.healImg);
  });

  Object.values(window.EFFECT_ASSETS || {}).forEach(pushValid);

  urls.forEach((url) => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    if (typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
  });
})();