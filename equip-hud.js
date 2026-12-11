// equip-hud.js — Giao diện trang bị, khóa món chưa drop & tự động cộng chỉ số
(function () {
  const EQUIP_STORAGE_KEY = "quiz_battle_equipped_v1";
  const BASE_CHAR_SNAPSHOT = new Map();

  function snapshotBaseCharacters() {
    const list = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    list.forEach((c) => {
      if (!c || !c.id || BASE_CHAR_SNAPSHOT.has(c.id)) return;
      BASE_CHAR_SNAPSHOT.set(c.id, {
        maxHp: Number(c.maxHp) || 100,
        atk: Number(c.atk) || 20,
        counterAtk: Number(c.counterAtk) || 15,
        critMult: Number(c.effect?.critMult) || 1.5,
        damageReduction: Number(c.effect?.damageReduction) || 0,
        bonusTimeSec: Number(c.effect?.bonusTimeSec) || 0
      });
    });
  }

  function loadEquippedMap() {
    try {
      const raw = JSON.parse(localStorage.getItem(EQUIP_STORAGE_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (_) {
      return {};
    }
  }

  let equippedMap = loadEquippedMap();

  function saveEquippedMap() {
    try {
      localStorage.setItem(EQUIP_STORAGE_KEY, JSON.stringify(equippedMap));
    } catch (_) {}
  }

  function getEquipmentList() {
    return Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
  }

  function isEquipmentUnlocked(eqId) {
    if (!window.EquipDropSystem || typeof window.EquipDropSystem.hasItem !== "function") {
      return true;
    }
    return Boolean(window.EquipDropSystem.hasItem(eqId));
  }

  function getCharEquippedIds(charId) {
    const list = equippedMap[charId];
    return Array.isArray(list) ? list : [];
  }

  function sanitizeEquippedForChar(charId) {
    const rawIds = getCharEquippedIds(charId);
    const validIds = new Set(getEquipmentList().map((eq) => eq.id));
    const filtered = rawIds.filter((id) => validIds.has(id) && isEquipmentUnlocked(id));
    if (filtered.length !== rawIds.length) {
      equippedMap[charId] = filtered;
      saveEquippedMap();
    }
    return filtered;
  }

  function getCharEquippedItems(charId) {
    const ids = new Set(sanitizeEquippedForChar(charId));
    return getEquipmentList().filter((eq) => ids.has(eq.id) && isEquipmentUnlocked(eq.id));
  }

  function applyEquipmentStatsToCharacters() {
    snapshotBaseCharacters();
    const chars = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const gachaState = window.GachaSystem?.getState?.();
    const starsMap = gachaState?.stars || {};

    chars.forEach((char) => {
      if (!char || !char.id) return;
      const snap = BASE_CHAR_SNAPSHOT.get(char.id);
      if (!snap) return;

      const star = Number(starsMap[char.id]) || 0;
      const starMult = 1 + star * 0.08;

      const baseHp = snap.maxHp === 1 ? 1 : Math.round(snap.maxHp * starMult);
      const baseAtk = Math.round(snap.atk * starMult);

      let addHp = 0;
      let addAtk = 0;
      let addCritMult = 0;
      let addDmgRed = 0;
      let addBonusTime = 0;

      getCharEquippedItems(char.id).forEach((eq) => {
        const st = eq.stats || {};
        addHp += Number(st.maxHp) || 0;
        addAtk += Number(st.atk) || 0;
        addCritMult += Number(st.critMult) || 0;
        addDmgRed += Number(st.damageReduction) || 0;
        addBonusTime += Number(st.bonusTimeSec) || 0;
      });

      char.maxHp = snap.maxHp === 1 ? 1 : Math.max(1, baseHp + addHp);
      char.atk = Math.max(1, baseAtk + addAtk);

      if (char.effect) {
        char.effect.critMult = Number((snap.critMult + addCritMult).toFixed(2));
        char.effect.damageReduction = Math.min(
          0.8,
          Number((snap.damageReduction + addDmgRed).toFixed(3))
        );
        char.effect.bonusTimeSec = Number((snap.bonusTimeSec + addBonusTime).toFixed(2));
      }
    });
  }

  function toggleEquipForChar(charId, eqId, noticeText = "") {
    if (!isEquipmentUnlocked(eqId)) {
      renderEquipModal(
        noticeText || "🔒 Trang bị này chưa drop — hãy đánh bại đối thủ máy để mở khóa!"
      );
      return;
    }

    const current = new Set(sanitizeEquippedForChar(charId));
    if (current.has(eqId)) {
      current.delete(eqId);
    } else {
      current.add(eqId);
    }
    equippedMap[charId] = Array.from(current);
    saveEquippedMap();
    applyEquipmentStatsToCharacters();
    renderEquipModal("");
  }

  function getActiveTargetChar() {
    const chars = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    return window.selectedA || window.selectedB || chars[0] || null;
  }

  function ensureEquipStyles() {
    if (document.getElementById("equip-hud-style")) return;
    const style = document.createElement("style");
    style.id = "equip-hud-style";
    style.textContent = `
      .equip-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(8, 10, 20, 0.85);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 999;
      }
      .equip-modal-backdrop.is-open {
        display: flex;
      }
      .equip-modal-card {
        width: min(94vw, 760px);
        max-height: 88dvh;
        overflow-y: auto;
        background: #181b2e;
        border: 2px solid #ffd166;
        border-radius: 14px;
        padding: 18px;
        color: #f8fafc;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.85);
      }
      .equip-modal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      .equip-modal-title {
        font-size: 18px;
        font-weight: 900;
        color: #ffd166;
      }
      .equip-close-btn {
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        background: #2b304c;
        color: #fff;
        font-weight: 700;
        cursor: pointer;
      }
      .equip-char-summary {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.05);
        margin-bottom: 12px;
        font-size: 13px;
      }
      .equip-notice {
        margin-bottom: 12px;
        padding: 8px 12px;
        border-radius: 8px;
        background: rgba(251, 191, 36, 0.14);
        border: 1px solid rgba(251, 191, 36, 0.45);
        color: #fde68a;
        font-size: 12px;
        font-weight: 700;
      }
      .equip-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 10px;
      }
      .equip-item-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 12px 10px;
        border-radius: 10px;
        border: 2px solid rgba(255, 255, 255, 0.14);
        background: #222742;
        color: #fff;
        cursor: pointer;
        text-align: center;
      }
      .equip-item-card.is-equipped {
        border-color: #4ade80;
        background: #1b362b;
      }
      .equip-item-card.is-locked {
        opacity: 0.5;
        filter: grayscale(70%);
        border-style: dashed;
        border-color: rgba(148, 163, 184, 0.35);
        background: #191d33;
      }
      .equip-item-card img {
        width: 56px;
        height: 56px;
        object-fit: contain;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.28);
        padding: 4px;
      }
      .equip-item-stats {
        font-size: 12px;
        color: #fde68a;
      }
      .equip-tag {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(255, 209, 102, 0.18);
        color: #ffd166;
      }
      .equip-item-card.is-locked .equip-tag {
        background: rgba(148, 163, 184, 0.16);
        color: #cbd5e1;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureEquipModal() {
    ensureEquipStyles();
    if (document.getElementById("equip-modal-backdrop")) return;

    const backdrop = document.createElement("div");
    backdrop.id = "equip-modal-backdrop";
    backdrop.className = "equip-modal-backdrop";
    backdrop.innerHTML = `
      <div class="equip-modal-card" role="dialog" aria-modal="true">
        <div class="equip-modal-head">
          <div class="equip-modal-title">🛡️ KHO TRANG BỊ NHÂN VẬT</div>
          <button type="button" id="equip-close-btn" class="equip-close-btn">Đóng</button>
        </div>
        <div id="equip-char-summary" class="equip-char-summary"></div>
        <div id="equip-notice" class="equip-notice" style="display:none"></div>
        <div id="equip-grid" class="equip-grid"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    document.getElementById("equip-close-btn").onclick = closeEquipModal;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeEquipModal();
    });
  }

  function renderEquipModal(noticeText = "") {
    ensureEquipModal();
    const summaryEl = document.getElementById("equip-char-summary");
    const noticeEl = document.getElementById("equip-notice");
    const gridEl = document.getElementById("equip-grid");
    if (!summaryEl || !gridEl) return;

    if (noticeEl) {
      if (noticeText) {
        noticeEl.style.display = "block";
        noticeEl.textContent = noticeText;
      } else {
        noticeEl.style.display = "none";
        noticeEl.textContent = "";
      }
    }

    const targetChar = getActiveTargetChar();
    const list = getEquipmentList();

    if (!targetChar) {
      summaryEl.textContent = "Chưa có dữ liệu nhân vật (window.CHARACTERS).";
      gridEl.innerHTML = "";
      return;
    }

    const equippedIds = new Set(sanitizeEquippedForChar(targetChar.id));
    summaryEl.innerHTML = `
      <div>
        Đang chỉnh cho: <strong style="color:#ffd166">${targetChar.name}</strong>
      </div>
      <div>
        HP: <strong>${targetChar.maxHp}</strong> • ATK: <strong>${targetChar.atk}</strong> • Crit: <strong>${targetChar.effect?.critMult ?? 1.5}x</strong>
      </div>
    `;

    gridEl.innerHTML = "";
    if (!list.length) {
      gridEl.innerHTML = `<p style="font-size:13px;color:#cbd5e1">Chưa có mục nào trong <code>trangbi.js</code> (<code>window.EQUIPMENT_LIST</code>).</p>`;
      return;
    }

    list.forEach((eq) => {
      const unlocked = isEquipmentUnlocked(eq.id);
      const isEquipped = unlocked && equippedIds.has(eq.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `equip-item-card ${isEquipped ? "is-equipped" : ""} ${unlocked ? "" : "is-locked"}`;
      btn.setAttribute("aria-disabled", String(!unlocked));

      const statusLabel = !unlocked
        ? "🔒 Chưa drop (Đánh máy để nhặt)"
        : isEquipped
          ? "✓ Đang mặc (Bấm để tháo)"
          : "Bấm để trang bị";

      btn.innerHTML = `
        <img src="${eq.img || ""}" alt="${eq.name}" onerror="this.style.visibility='hidden'" />
        <strong>${eq.name}</strong>
        <div class="equip-item-stats">${eq.desc || ""}</div>
        <span class="equip-tag">${statusLabel}</span>
      `;
      btn.onclick = () => toggleEquipForChar(targetChar.id, eq.id);
      gridEl.appendChild(btn);
    });
  }

  function refreshEquipmentUI() {
    applyEquipmentStatsToCharacters();
    const modal = document.getElementById("equip-modal-backdrop");
    if (modal?.classList.contains("is-open")) {
      renderEquipModal("");
    }
  }

  function openEquipModal() {
    applyEquipmentStatsToCharacters();
    renderEquipModal("");
    document.getElementById("equip-modal-backdrop")?.classList.add("is-open");
  }

  function closeEquipModal() {
    document.getElementById("equip-modal-backdrop")?.classList.remove("is-open");
  }

  window.EquipmentSystem = {
    apply: applyEquipmentStatsToCharacters,
    refresh: refreshEquipmentUI,
    open: openEquipModal,
    close: closeEquipModal,
    getEquipped: getCharEquippedItems,
    isUnlocked: isEquipmentUnlocked
  };
  window.openEquipmentModal = openEquipModal;

  document.addEventListener("DOMContentLoaded", () => {
    applyEquipmentStatsToCharacters();
  });
})();