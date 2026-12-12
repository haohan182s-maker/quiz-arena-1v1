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
(function attachGachaHudHover() {
  const tip = document.createElement("div");
  tip.style.cssText =
    "position:fixed;z-index:10001;pointer-events:none;max-width:270px;padding:8px 11px;" +
    "border-radius:10px;background:rgba(9,14,26,0.96);border:1px solid rgba(250,204,21,0.55);" +
    "box-shadow:0 10px 24px rgba(0,0,0,0.6);color:#f8fafc;font-size:12px;line-height:1.4;display:none;";
  document.body.appendChild(tip);

  const findCharById = (id) => (Array.isArray(window.CHARACTERS) ? window.CHARACTERS.find((c) => c.id === id) : null);

  document.addEventListener("mouseover", (e) => {
    const target = e.target.closest("[data-char-id]");
    const char = target ? findCharById(target.getAttribute("data-char-id")) : null;
    if (!char) return;
    const sum = typeof window.getPassiveSummary === "function"
      ? window.getPassiveSummary(char)
      : { label: char.effect?.label || "Nội tại", text: "" };
    tip.innerHTML = `<div style="font-weight:800;color:#fde047;margin-bottom:2px;">✨ ${sum.label}</div><div style="color:#cbd5e1;">${sum.text}</div>`;
    tip.style.display = "block";
    tip.style.left = `${Math.min(window.innerWidth - 280, e.clientX + 12)}px`;
    tip.style.top = `${Math.min(window.innerHeight - 90, e.clientY + 12)}px`;
  });

  document.addEventListener("mousemove", (e) => {
    if (tip.style.display !== "block") return;
    tip.style.left = `${Math.min(window.innerWidth - 280, e.clientX + 12)}px`;
    tip.style.top = `${Math.min(window.innerHeight - 90, e.clientY + 12)}px`;
  });

  document.addEventListener("mouseout", (e) => {
    if (e.target.closest("[data-char-id]")) tip.style.display = "none";
  });
})();
(function initProPassiveHoverCard() {
  if (window.__proPassiveHoverReady) return;
  window.__proPassiveHoverReady = true;

  const tip = document.createElement("div");
  tip.id = "pro-passive-tooltip";
  tip.className = "pro-passive-tip";
  document.body.appendChild(tip);

  const FALLBACK_QUOTES = {
    nobita: "“Phát bắn chuẩn xác từ khoảng cách không tưởng luôn lật ngược thế cờ.”",
    doraemon: "“Một chiếc bánh rán nóng hổi đủ xua tan mọi mệt mỏi giữa chiến trường.”",
    meliodas: "“Càng bị dồn ép, ngọn lửa ma thần trong huyết mạch càng bùng cháy dữ dội.”",
    aizen: "“Từ lúc bạn bước vào tầm mắt, thực tại đã nằm trong toan tính.”",
    luffy: "“Cơ thể đàn hồi không thể bẻ gãy — chỉ cần còn đứng vững là còn cơ hội.”",
    goku: "“Vượt qua giới hạn không phải đích đến, mà là bản năng của kẻ ham đấu.”",
    beerus: "“Một cái búng tay nhẹ nhàng cũng đủ khiến vạn vật dè chừng.”",
    saitama: "“Chỉ cần một cú đấm nghiêm túc, mọi định luật đều trở nên thừa thãi.”",
    gojo: "“Giữa vô hạn khoảng cách, không đòn tấn công nào chạm tới được.”"
  };

  function getEff(char) {
    if (!char) return {};
    return typeof window.resolveCharacterEffect === "function"
      ? window.resolveCharacterEffect(char)
      : (char.effect || {});
  }

  function buildCardHtml(char) {
    const eff = getEff(char);
    const name = (eff.label || "Nội tại đặc biệt").toUpperCase();
    const quote = eff.quote || FALLBACK_QUOTES[char?.id] ||
      `“Sức mạnh tiềm ẩn của ${char?.shortName || char?.name || "đấu sĩ"} thức tỉnh đúng nhịp giao tranh.”`;

    const lines = [];
    if (eff.critEveryCombo > 0) {
      lines.push(
        `Mỗi <span class="val-gold">${eff.critEveryCombo} đòn/combo</span> kích hoạt chí mạng gây <span class="val-pink">x${eff.critMult || 1.5} sát thương</span>.`
      );
    }
    if (eff.healEveryCombo > 0 && eff.healAmount > 0) {
      lines.push(
        `Cứ mỗi <span class="val-gold">${eff.healEveryCombo} đòn/combo</span> hồi phục <span class="val-cyan">+${eff.healAmount} sinh lực</span> cho bản thân.`
      );
    }
    if (eff.damageReduction > 0) {
      lines.push(
        `Giảm <span class="val-cyan">${Math.round(eff.damageReduction * 100)}% sát thương</span> gánh chịu khi giao tranh.`
      );
    }
    if (eff.bonusTimeSec > 0) {
      lines.push(
        `Tăng thêm <span class="val-gold">+${eff.bonusTimeSec}s</span> nhịp độ / thời gian xử lý.`
      );
    }
    if (eff.scoreMult && Number(eff.scoreMult) !== 1) {
      lines.push(
        `Hệ số điểm tích lũy đạt <span class="val-gold">x${eff.scoreMult}</span>.`
      );
    }
    if (!lines.length) {
      lines.push(`Duy trì trạng thái chiến đấu ổn định trong suốt trận.`);
    }

    // Chừa sẵn khe PNG: ưu tiên eff.iconImg, nếu chưa có thì để sẵn img ẩn chờ bạn gán PNG sau
    const pngSrc = String(eff.iconImg || "").trim();
    const imgHtml = pngSrc
      ? `<img src="${pngSrc}" alt="${name}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span class="pro-passive-icon-fallback" style="display:none;">✦</span>`
      : `<img src="" alt="" style="display:none;" onload="this.style.display='block';this.nextElementSibling.style.display='none';" onerror="this.style.display='none';" /><span class="pro-passive-icon-fallback">✦</span>`;

    return `
      <div class="pro-passive-head">
        <div class="pro-passive-icon-frame">${imgHtml}</div>
        <div class="pro-passive-title-wrap">
          <div class="pro-passive-name">${name}</div>
          <span class="pro-passive-badge">NỘI TẠI • ${char?.shortName || char?.name || ""}</span>
        </div>
      </div>
      <div class="pro-passive-divider"></div>
      <p class="pro-passive-quote">${quote}</p>
      <div class="pro-passive-lines">
        ${lines.map((t) => `<div class="pro-passive-line">${t}</div>`).join("")}
      </div>
    `;
  }

  function positionTip(e) {
    if (!tip.classList.contains("is-open")) return;
    const rect = tip.getBoundingClientRect();
    const pad = 14;
    let x = (e?.clientX || 0) + pad;
    let y = (e?.clientY || 0) + pad;
    if (x + rect.width > window.innerWidth - 10) {
      x = (e?.clientX || 0) - rect.width - pad;
    }
    if (y + rect.height > window.innerHeight - 10) {
      y = (e?.clientY || 0) - rect.height - pad;
    }
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${Math.max(8, y)}px`;
  }

  function resolveHoveredChar(target) {
    const idAttr = target.closest("[data-char-id]")?.getAttribute("data-char-id");
    const roster = window.CHAR_ROSTER_VIEW || window.CHARACTERS || [];
    if (idAttr) {
      return roster.find((c) => c.id === idAttr) || null;
    }
    const card = target.closest("#roster-grid .card");
    if (card && card.parentElement) {
      const idx = Array.from(card.parentElement.children).indexOf(card);
      return roster[idx] || null;
    }
    if (target.closest("#box-a")) return window.selectedA || null;
    if (target.closest("#box-b")) return window.selectedB || null;
    return null;
  }

  document.addEventListener("mouseover", (e) => {
    const hoverEl = e.target.closest("[data-char-id], #roster-grid .card, #box-a, #box-b");
    if (!hoverEl) return;
    const char = resolveHoveredChar(hoverEl);
    if (!char) return;
    tip.innerHTML = buildCardHtml(char);
    tip.classList.add("is-open");
    positionTip(e);
  });

  document.addEventListener("mousemove", positionTip);

  document.addEventListener("mouseout", (e) => {
    const leftEl = e.target.closest("[data-char-id], #roster-grid .card, #box-a, #box-b");
    if (!leftEl) return;
    if (e.relatedTarget && leftEl.contains(e.relatedTarget)) return;
    tip.classList.remove("is-open");
  });
})();