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
(function initFxRenderer() {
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

  function getCharacterModelDataUrl(char) {
    const theme = CHAR_THEME[char?.id] || { color: "#38bdf8", accent: "#ffd166", badge: "★" };
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280">
        <defs>
          <radialGradient id="glow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stop-color="${theme.color}" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="${theme.color}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="120" cy="140" rx="95" ry="115" fill="url(#glow)"/>
        <path d="M68 155 Q120 135 172 155 L186 245 L54 245 Z" fill="${theme.color}" stroke="#0f172a" stroke-width="4"/>
        <path d="M98 150 L120 195 L142 150" fill="none" stroke="${theme.accent}" stroke-width="5"/>
        <circle cx="120" cy="95" r="46" fill="#fde68a" stroke="#0f172a" stroke-width="4"/>
        <path d="M72 86 Q120 28 168 86 Q152 54 120 56 Q88 54 72 86 Z" fill="${theme.accent}" stroke="#0f172a" stroke-width="3.5"/>
        <circle cx="103" cy="98" r="5" fill="#0f172a"/>
        <circle cx="137" cy="98" r="5" fill="#0f172a"/>
        <path d="M106 116 Q120 126 134 116" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
        <text x="120" y="226" text-anchor="middle" font-size="28">${theme.badge}</text>
        <text x="120" y="268" text-anchor="middle" font-size="18" font-weight="900" fill="#ffffff" stroke="#0f172a" stroke-width="1">${(char?.shortName || "").toUpperCase()}</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function getCharVisualSrc(char) {
    return char && typeof char.img === "string" && char.img.trim() !== ""
      ? char.img.trim()
      : getCharacterModelDataUrl(char);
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

  window.FX_TIMERS = window.FX_TIMERS || { target: null, self: null };

 
  function warmupMatchImages(charA, charB) {
  const shared = window.EFFECT_ASSETS || {};
  const rawUrls = [
    charA?.battleImg,
    charA?.img,
    charB?.battleImg,
    charB?.img,
    charA?.effect?.effectImg,
    charA?.effect?.hitImg,
    charA?.effect?.critImg,
    charA?.effect?.healImg,
    charB?.effect?.effectImg,
    charB?.effect?.hitImg,
    charB?.effect?.critImg,
    charB?.effect?.healImg,
    shared.hit,
    shared.crit,
    shared.heal
  ];

  const uniqueUrls = [
    ...new Set(
      rawUrls
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => u && u !== "..." && !u.startsWith("...") && !u.includes("${"))
    )
  ];

  uniqueUrls.forEach((url) => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    if (typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
  });
}
function warmupEffectImages(urls = []) {
  urls
    .filter(Boolean)
    .forEach((url) => {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      if (typeof img.decode === "function") {
        img.decode().catch(() => {});
      }
    });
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
      el.classList.remove("is-show", "fx-fly-a", "fx-fly-b", "fx-layer--crit");
    });
  }
function preloadMatchAssets(charA, charB) {
  const shared = window.EFFECT_ASSETS || {};
  const urls = [
    charA?.battleImg, charA?.img,
    charB?.battleImg, charB?.img,
    charA?.effect?.effectImg, charA?.effect?.hitImg, charA?.effect?.critImg, charA?.effect?.healImg,
    charB?.effect?.effectImg, charB?.effect?.hitImg, charB?.effect?.critImg, charB?.effect?.healImg,
    shared.hit, shared.crit, shared.heal
  ].filter((u) => typeof u === "string" && u.trim() && !u.trim().startsWith("..."));

  [...new Set(urls.map((u) => u.trim()))].forEach((url) => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    if (typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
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
function getDirectionalTransform(side, isCrit = false) {
    const isB = side === "b";
    const scaleX = isB ? -1 : 1;
    const scaleY = isCrit ? 1.22 : 1;
    const travelX = isB ? -85 : 85;
    return { scaleX, scaleY, travelX };
  }

  function applyDirectionalFx(el, side = "a", isCrit = false, durationMs = 950, flipBase = false) {
  if (!el) return;

  // side === "a" (trái -> phải): dir = +1 | side === "b" (phải -> trái): dir = -1
  const dir = side === "b" ? -1 : 1;
  const scaleX = (flipBase ? -dir : dir) * (isCrit ? 1.15 : 1);
  const scaleY = isCrit ? 1.15 : 1;
  const travelX = dir * (isCrit ? 110 : 80);

  el.style.setProperty("--fx-dir", String(dir));
  el.style.setProperty("--fx-scale-x", String(scaleX));
  el.style.setProperty("--fx-travel-x", `${travelX}px`);

  // Tắt animation CSS cũ trên chính node này để tránh tranh chấp transform
  el.style.animation = "none";
  el.style.transformOrigin = "50% 50%";

  if (typeof el.animate === "function") {
    el.animate(
      [
        {
          opacity: 0,
          transform: `translate(-50%, -50%) translateX(${-travelX * 0.35}px) scale(${scaleX * 0.75}, ${scaleY * 0.75})`
        },
        {
          opacity: 1,
          offset: 0.25,
          transform: `translate(-50%, -50%) translateX(0px) scale(${scaleX * 1.05}, ${scaleY * 1.05})`
        },
        {
          opacity: 1,
          offset: 0.75,
          transform: `translate(-50%, -50%) translateX(${travelX * 0.35}px) scale(${scaleX}, ${scaleY})`
        },
        {
          opacity: 0,
          transform: `translate(-50%, -50%) translateX(${travelX * 0.65}px) scale(${scaleX * 0.9}, ${scaleY * 0.9})`
        }
      ],
      {
        duration: durationMs,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
        composite: "replace"
      }
    );
  }
}
  function getSlotPosition(slot, side) {
    // Nếu đánh trúng mục tiêu ("target"):
    // side === "a" -> đánh vào Phe B (bên phải)
    // side === "b" -> đánh vào Phe A (bên trái)
    const targetSide = slot === "self" ? side : side === "a" ? "b" : "a";

    return targetSide === "a"
      ? { left: "24%", top: "54%" } // Căn gần nhân vật Phe A (bên trái)
      : { left: "76%", top: "54%" }; // Căn gần nhân vật Phe B (bên phải)
  }
  function applyDirectionalFx(el, side = "a", isCrit = false, durationMs = 950, flipBase = false) {
  if (!el) return;

  // side === "a" (trái -> phải): dir = +1 | side === "b" (phải -> trái): dir = -1
  const dir = side === "b" ? -1 : 1;
  const scaleX = (flipBase ? -dir : dir) * (isCrit ? 1.15 : 1);
  const scaleY = isCrit ? 1.15 : 1;
  const travelX = dir * (isCrit ? 110 : 80);

  el.style.setProperty("--fx-dir", String(dir));
  el.style.setProperty("--fx-scale-x", String(scaleX));
  el.style.setProperty("--fx-travel-x", `${travelX}px`);

  // Tắt animation CSS cũ trên chính node này để tránh tranh chấp transform
  el.style.animation = "none";
  el.style.transformOrigin = "50% 50%";

  if (typeof el.animate === "function") {
    el.animate(
      [
        {
          opacity: 0,
          transform: `translate(-50%, -50%) translateX(${-travelX * 0.35}px) scale(${scaleX * 0.75}, ${scaleY * 0.75})`
        },
        {
          opacity: 1,
          offset: 0.25,
          transform: `translate(-50%, -50%) translateX(0px) scale(${scaleX * 1.05}, ${scaleY * 1.05})`
        },
        {
          opacity: 1,
          offset: 0.75,
          transform: `translate(-50%, -50%) translateX(${travelX * 0.35}px) scale(${scaleX}, ${scaleY})`
        },
        {
          opacity: 0,
          transform: `translate(-50%, -50%) translateX(${travelX * 0.65}px) scale(${scaleX * 0.9}, ${scaleY * 0.9})`
        }
      ],
      {
        duration: durationMs,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
        composite: "replace"
      }
    );
  }
}
function playFxOnSlot(
    slotKey,
    imgUrl,
    durationMs = 1500,
    side = "a",
    isCrit = false,
    flipBase = false
  ) {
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

    if (slotKey === "self") {
      freshEl.style.left = side === "b" ? "75%" : "25%";
      freshEl.style.top = "54%";
    } else {
      freshEl.style.left = side === "b" ? "72%" : "28%";
      freshEl.style.top = "47%";
    }

    freshEl.style.transition = "none";
    freshEl.style.animation = "none";
    freshEl.style.transformOrigin = "50% 50%";

    host.appendChild(freshEl);

    const runFx = () => {
      if (slotKey === "self") {
        const sScale = isCrit ? 1.15 : 1;
        freshEl.style.opacity = "1";
        if (typeof freshEl.animate === "function") {
          freshEl.animate(
            [
              { opacity: 0.2, transform: `translate(-50%, -50%) scale(${0.75 * sScale})` },
              { opacity: 1, offset: 0.2, transform: `translate(-50%, -50%) scale(${1.08 * sScale})` },
              { opacity: 1, offset: 0.78, transform: `translate(-50%, -50%) scale(${1.05 * sScale})` },
              { opacity: 0, transform: `translate(-50%, -50%) scale(${0.92 * sScale})` }
            ],
            {
              duration: durationMs,
              easing: "ease-in-out",
              fill: "forwards",
              composite: "replace"
            }
          );
        }
        return;
      }

      const isB = side === "b";
      const dir = isB ? -1 : 1;
      const baseScale = isCrit ? 1.25 : 1;
      const scaleX = (flipBase ? -dir : dir) * baseScale;
      const scaleY = baseScale;
      const startLeft = isB ? "74%" : "26%";
      const holdLeft = isB ? "48%" : "52%";
      const endLeft = isB ? "26%" : "74%";

      freshEl.style.setProperty("--fx-dir", String(dir));
      freshEl.style.setProperty("--fx-scale-x", String(scaleX));

      if (typeof freshEl.animate === "function") {
        freshEl.animate(
          [
            {
              left: startLeft,
              top: "48%",
              opacity: 0.25,
              transform: `translate(-50%, -50%) scale(${scaleX * 0.75}, ${scaleY * 0.75})`
            },
            {
              left: holdLeft,
              top: "47%",
              opacity: 1,
              offset: 0.25,
              transform: `translate(-50%, -50%) scale(${scaleX * 1.06}, ${scaleY * 1.06})`
            },
            {
              left: holdLeft,
              top: "47%",
              opacity: 1,
              offset: 0.72,
              transform: `translate(-50%, -50%) scale(${scaleX * 1.1}, ${scaleY * 1.1})`
            },
            {
              left: endLeft,
              top: "46%",
              opacity: 0,
              transform: `translate(-50%, -50%) scale(${scaleX * 1.18}, ${scaleY * 1.18})`
            }
          ],
          {
            duration: durationMs,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
            composite: "replace"
          }
        );
      }
    };

    if (freshEl.complete && freshEl.naturalWidth > 0) {
      runFx();
    } else if (typeof freshEl.decode === "function") {
      freshEl.decode().then(runFx).catch(runFx);
    } else {
      freshEl.onload = runFx;
      freshEl.onerror = runFx;
    }

    window.FX_TIMERS[slotKey] = setTimeout(() => {
      freshEl.remove();
    }, durationMs);
  }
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
    const numericBaseScore = Number(baseScore) || 0;
    const gainedScore =
      numericBaseScore > 0
        ? Math.max(1, Math.round(numericBaseScore * (Number.isFinite(scoreMult) ? scoreMult : 1)))
        : 0;

    const attackImg = getFighterEffectImg(attacker, isCrit ? "crit" : "hit");
    console.log("[FX DEBUG]", {
      attackerId: attacker?.id,
      isCrit,
      attackImg,
      effectObj: attacker?.effect,
      sharedFx: window.EFFECT_ASSETS
    });
    const hitDurationMs = isCrit ? 2200 : 1600;
    playFxOnSlot("target", attackImg, hitDurationMs, side, isCrit);

    if (healed > 0) {
      const healImg = getFighterEffectImg(attacker, "heal");
      playFxOnSlot("self", healImg, 1500, side, false);
    }

    return { dmg, healed, gainedScore, isCrit, label: atkEff.label || "" };
  }
  const PRELOADED_IMG_MAP = new Map();

function preloadSingleUrl(url) {
  const clean = typeof url === "string" ? url.trim() : "";
  if (!clean || clean === "..." || clean.startsWith("...") || clean.includes("${")) {
    return null;
  }
  if (PRELOADED_IMG_MAP.has(clean)) {
    return PRELOADED_IMG_MAP.get(clean);
  }
  const img = new Image();
  img.decoding = "async";
  img.src = clean;
  if (typeof img.decode === "function") {
    img.decode().catch(() => {});
  }
  PRELOADED_IMG_MAP.set(clean, img);
  return img;
}

function preloadAllRosterAssets() {
  const list = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
  const shared = window.EFFECT_ASSETS || {};

  [shared.hit, shared.crit, shared.heal].forEach(preloadSingleUrl);

  list.forEach((char) => {
    const eff = char?.effect || {};
    [
      char?.img,
      char?.battleImg,
      eff.effectImg,
      eff.hitImg,
      eff.critImg,
      eff.healImg
    ].forEach(preloadSingleUrl);
  });
}
async function swapImageInstant(imgEl, nextSrc, fallbackSrc = "") {
  if (!imgEl) return;
  if (!nextSrc) {
    imgEl.style.visibility = "hidden";
    return;
  }

  imgEl.style.visibility = "";
  if (imgEl.src === nextSrc && imgEl.complete && imgEl.naturalWidth > 0) {
    return;
  }

  const cached = preloadSingleUrl(nextSrc);
  try {
    if (cached && typeof cached.decode === "function") {
      await cached.decode();
    }
    imgEl.src = nextSrc;
  } catch (_) {
    if (fallbackSrc && fallbackSrc !== nextSrc) {
      imgEl.src = fallbackSrc;
    } else {
      imgEl.src = nextSrc;
    }
  }
}
function warmupMatchNow() {
    try {
      const charA = typeof selectedA !== "undefined" ? selectedA : window.selectedA;
      const charB = typeof selectedB !== "undefined" ? selectedB : window.selectedB;
      const shared = window.EFFECT_ASSETS || {};

      if (typeof applyArenaFighterImages === "function") {
        applyArenaFighterImages();
      }

      const urls = [
        charA?.battleImg,
        charA?.img,
        charB?.battleImg,
        charB?.img,
        charA?.effect?.effectImg,
        charA?.effect?.hitImg,
        charA?.effect?.critImg,
        charA?.effect?.healImg,
        charB?.effect?.effectImg,
        charB?.effect?.hitImg,
        charB?.effect?.critImg,
        charB?.effect?.healImg,
        shared.hit,
        shared.crit,
        shared.heal
      ]
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => u && u !== "..." && !u.startsWith("...") && !u.includes("${"));

      [...new Set(urls)].forEach((url) => {
        const img = new Image();
        img.decoding = "async";
        img.src = url;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      });
    } catch (_) {
      // Không để lỗi preload làm gãy luồng khởi tạo của game
    }
  }
  window.warmupMatchNow = warmupMatchNow;
  setTimeout(warmupMatchNow, 150);
  window.renderPropSvg = renderPropSvg;
  window.getCharacterModelDataUrl = getCharacterModelDataUrl;
  window.getCharVisualSrc = getCharVisualSrc;
  window.getSafeBattleImg = getSafeBattleImg;
  window.bindSafeImage = bindSafeImage;
  window.applyArenaFighterImages = applyArenaFighterImages;
  window.ensureFxElements = ensureFxElements;
  window.getFighterEffectImg = getFighterEffectImg;
  window.clearAllFx = clearAllFx;
  window.preloadFighterEffects = preloadFighterEffects;
  window.playFxOnSlot = playFxOnSlot;
  window.triggerAttackEffects = triggerAttackEffects;
  window.playFxOnSlot = playFxOnSlot;
window.triggerAttackEffects = triggerAttackEffects;
})();