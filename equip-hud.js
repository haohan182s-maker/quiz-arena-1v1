// equip-hud.js — Giao diện trang bị với 3 ô mặc tối đa, bộ lọc độ hiếm & nội tại Mythical
(function () {
  const EQUIP_STORAGE_KEY = "quiz_battle_equipped_v1";
  const MAX_EQUIP_SLOTS = 3;
  const BASE_CHAR_SNAPSHOT = new Map();
  const RARITY_ORDER = Array.isArray(window.EQUIPMENT_RARITY_ORDER)
    ? window.EQUIPMENT_RARITY_ORDER
    : ["common", "uncommon", "epic", "legendary", "mythical"];

  const SLOT_LABELS = window.EQUIPMENT_SLOT_LABELS || {
    armor: "Giáp",
    boots: "Giày",
    accessory: "Phụ kiện",
    relic: "Thánh vật"
  };

  let activeRarityFilter = "all";
  let onlyUnlockedFilter = false;
  let selectedCharIdOverride = null;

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

  function getRarityRank(rarityKey) {
    const idx = RARITY_ORDER.indexOf(String(rarityKey || "").toLowerCase());
    return idx === -1 ? 999 : idx;
  }

  function getRarityMeta(rarityKey) {
    const key = String(rarityKey || "common").toLowerCase();
    const map = window.EQUIPMENT_RARITIES || {};
    return map[key] || { key, label: key.toUpperCase(), color: "#94a3b8" };
  }

  function getEquipmentList() {
    const raw = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
    return [...raw].sort((a, b) => {
      const diff = getRarityRank(a.rarity) - getRarityRank(b.rarity);
      if (diff !== 0) return diff;
      return String(a.id || "").localeCompare(String(b.id || ""));
    });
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
    const seen = new Set();
    const filtered = [];

    for (const id of rawIds) {
      if (filtered.length >= MAX_EQUIP_SLOTS) break;
      if (!validIds.has(id) || seen.has(id) || !isEquipmentUnlocked(id)) continue;
      seen.add(id);
      filtered.push(id);
    }

    const changed =
      filtered.length !== rawIds.length || filtered.some((id, idx) => id !== rawIds[idx]);
    if (changed) {
      equippedMap[charId] = filtered;
      saveEquippedMap();
    }
    return filtered;
  }

  function getCharEquippedItems(charId) {
    const ids = sanitizeEquippedForChar(charId);
    const byId = new Map(getEquipmentList().map((eq) => [eq.id, eq]));
    return ids.map((id) => byId.get(id)).filter((eq) => eq && isEquipmentUnlocked(eq.id));
  }

  function getCharMythicalPassives(charId) {
    if (!charId) return [];
    return getCharEquippedItems(charId)
      .filter((eq) => String(eq?.rarity || "").toLowerCase() === "mythical" && eq?.passive)
      .map((eq) => ({
        itemId: eq.id,
        itemName: eq.name,
        ...eq.passive
      }));
  }

  function sumEquipmentBonuses(items) {
    const total = { maxHp: 0, atk: 0, critMult: 0, damageReduction: 0, bonusTimeSec: 0 };
    items.forEach((eq) => {
      const st = eq.stats || {};
      total.maxHp += Number(st.maxHp) || 0;
      total.atk += Number(st.atk) || 0;
      total.critMult += Number(st.critMult) || 0;
      total.damageReduction += Number(st.damageReduction) || 0;
      total.bonusTimeSec += Number(st.bonusTimeSec) || 0;
    });
    return {
      maxHp: total.maxHp,
      atk: total.atk,
      critMult: Number(total.critMult.toFixed(2)),
      damageReduction: Math.min(0.8, Number(total.damageReduction.toFixed(3))),
      bonusTimeSec: Number(total.bonusTimeSec.toFixed(2))
    };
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
      const bonus = sumEquipmentBonuses(getCharEquippedItems(char.id));

      char.maxHp = snap.maxHp === 1 ? 1 : Math.max(1, baseHp + bonus.maxHp);
      char.atk = Math.max(1, baseAtk + bonus.atk);

      if (char.effect) {
        char.effect.critMult = Number((snap.critMult + bonus.critMult).toFixed(2));
        char.effect.damageReduction = Math.min(
          0.8,
          Number((snap.damageReduction + bonus.damageReduction).toFixed(3))
        );
        char.effect.bonusTimeSec = Number((snap.bonusTimeSec + bonus.bonusTimeSec).toFixed(2));
      }
    });
  }

  function unequipForChar(charId, eqId) {
    const current = sanitizeEquippedForChar(charId).filter((id) => id !== eqId);
    equippedMap[charId] = current;
    saveEquippedMap();
    applyEquipmentStatsToCharacters();
    renderEquipModal("");
  }

  function toggleEquipForChar(charId, eqId, noticeText = "") {
    if (!isEquipmentUnlocked(eqId)) {
      renderEquipModal(
        noticeText || "🔒 Trang bị này chưa drop — hãy đánh bại đối thủ máy để mở khóa!"
      );
      return;
    }

    const current = sanitizeEquippedForChar(charId);
    if (current.includes(eqId)) {
      unequipForChar(charId, eqId);
      return;
    }

    if (current.length >= MAX_EQUIP_SLOTS) {
      renderEquipModal(
        `⚠️ Chỉ được mặc tối đa ${MAX_EQUIP_SLOTS} trang bị khác nhau! Bấm vào 1 ô trang bị bên cạnh để tháo trước.`
      );
      return;
    }

    equippedMap[charId] = [...current, eqId];
    saveEquippedMap();
    applyEquipmentStatsToCharacters();
    renderEquipModal("");
  }

  function getActiveTargetChar() {
    const chars = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    if (selectedCharIdOverride) {
      const found = chars.find((c) => c.id === selectedCharIdOverride);
      if (found) return found;
    }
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
        width: min(96vw, 960px);
        max-height: 88dvh;
        overflow-y: auto;
        background: #141829;
        border: 2px solid #d4a349;
        border-radius: 12px;
        padding: 18px;
        color: #f8fafc;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.88);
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
        color: #fde047;
      }
      .equip-close-btn {
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: #252b45;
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
        border: 1px solid rgba(255, 255, 255, 0.1);
        margin-bottom: 10px;
        font-size: 13px;
      }
      .equip-char-select {
        padding: 5px 8px;
        border-radius: 7px;
        border: 1px solid rgba(253, 224, 71, 0.45);
        background: #0f1322;
        color: #fde047;
        font-weight: 700;
        cursor: pointer;
      }
      .equip-bonus-bar {
        font-size: 12px;
        color: #86efac;
        margin-bottom: 12px;
      }
      .equip-main-layout {
        display: grid;
        grid-template-columns: 235px minmax(0, 1fr);
        gap: 14px;
        align-items: start;
      }
      .equip-slots-panel {
        background: rgba(10, 13, 24, 0.72);
        border: 1px solid rgba(212, 163, 73, 0.35);
        border-radius: 10px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .equip-slots-heading {
        font-size: 13px;
        font-weight: 800;
        color: #fde047;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .equip-slot-box {
        min-height: 112px;
        border-radius: 10px;
        border: 1.5px dashed rgba(148, 163, 184, 0.35);
        background: rgba(29, 34, 56, 0.65);
        padding: 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        text-align: center;
      }
      .equip-slot-box.is-filled {
        border-style: solid;
        border-color: #4ade80;
        background: #173026;
        cursor: pointer;
      }
      .equip-slot-box.is-filled:hover {
        border-color: #f87171;
      }
      .equip-slot-index {
        font-size: 10.5px;
        font-weight: 800;
        color: #94a3b8;
        text-transform: uppercase;
      }
      .equip-slot-box img {
        width: 42px;
        height: 42px;
        object-fit: contain;
        border-radius: 6px;
        background: rgba(0, 0, 0, 0.28);
        padding: 3px;
      }
      .equip-slot-name {
        font-size: 12px;
        font-weight: 700;
        color: #f8fafc;
      }
      .equip-slot-sub {
        font-size: 11px;
        color: #fde68a;
      }
      .equip-slot-empty {
        font-size: 11.5px;
        color: #64748b;
      }
      .equip-catalog-panel {
        min-width: 0;
      }
      .equip-filter-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
      }
      .equip-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .equip-tab-btn,
      .equip-toggle-filter {
        padding: 5px 10px;
        border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(255, 255, 255, 0.05);
        color: #e2e8f0;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .equip-tab-btn.is-active,
      .equip-toggle-filter.is-active {
        background: #eab308;
        color: #111827;
        border-color: #fde047;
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
        grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
        gap: 10px;
      }
      .equip-item-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 12px 10px;
        border-radius: 10px;
        border: 1.5px solid rgba(255, 255, 255, 0.14);
        background: #1d2238;
        color: #fff;
        cursor: pointer;
        text-align: center;
      }
      .equip-item-card.is-equipped {
        border-color: #4ade80;
        background: #173026;
      }
      .equip-item-card.is-locked {
        opacity: 0.52;
        filter: grayscale(65%);
        border-style: dashed;
        border-color: rgba(148, 163, 184, 0.35);
        background: #15192b;
      }
      .equip-meta-top {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        font-weight: 800;
      }
      .equip-rarity-badge {
        padding: 2px 7px;
        border-radius: 999px;
        color: #0b0f19;
      }
      .equip-slot-label {
        color: #94a3b8;
        text-transform: uppercase;
      }
      .equip-item-card img {
        width: 54px;
        height: 54px;
        object-fit: contain;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.28);
        padding: 4px;
      }
      .equip-item-stats {
        font-size: 12px;
        color: #fde68a;
        line-height: 1.35;
      }
      .equip-passive-box {
        width: 100%;
        padding: 6px 8px;
        border-radius: 7px;
        background: rgba(250, 204, 21, 0.12);
        border: 1px solid rgba(250, 204, 21, 0.45);
        color: #fef08a;
        font-size: 11px;
        line-height: 1.35;
        text-align: left;
      }
      .equip-tag {
        margin-top: auto;
        font-size: 11px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(255, 209, 102, 0.16);
        color: #ffd166;
      }
      .equip-item-card.is-locked .equip-tag {
        background: rgba(148, 163, 184, 0.16);
        color: #cbd5e1;
      }
      @media (max-width: 720px) {
        .equip-main-layout {
          grid-template-columns: 1fr;
        }
        .equip-slots-panel {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .equip-slots-heading {
          grid-column: 1 / -1;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureEquipModal() {
    ensureEquipStyles();
    if (document.getElementById("equip-modal-backdrop")) return;

    const tabDefs = [
      { key: "all", label: "Tất cả" },
      ...RARITY_ORDER.map((r) => ({ key: r, label: getRarityMeta(r).label }))
    ];

    const tabsHtml = tabDefs
      .map(
        (t) =>
          `<button type="button" class="equip-tab-btn ${t.key === activeRarityFilter ? "is-active" : ""}" data-rarity="${t.key}">${t.label}</button>`
      )
      .join("");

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
        <div id="equip-bonus-bar" class="equip-bonus-bar"></div>
        <div id="equip-notice" class="equip-notice" style="display:none"></div>
        <div class="equip-main-layout">
          <aside id="equip-slots-panel" class="equip-slots-panel"></aside>
          <div class="equip-catalog-panel">
            <div class="equip-filter-row">
              <div class="equip-tabs" id="equip-rarity-tabs">${tabsHtml}</div>
              <button type="button" id="equip-unlocked-only-btn" class="equip-toggle-filter">Chỉ đồ đã mở</button>
            </div>
            <div id="equip-grid" class="equip-grid"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    document.getElementById("equip-close-btn").onclick = closeEquipModal;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeEquipModal();
    });

    backdrop.querySelectorAll(".equip-tab-btn").forEach((btn) => {
      btn.onclick = () => {
        activeRarityFilter = btn.dataset.rarity || "all";
        backdrop.querySelectorAll(".equip-tab-btn").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.rarity === activeRarityFilter);
        });
        renderEquipModal("");
      };
    });

    const onlyBtn = document.getElementById("equip-unlocked-only-btn");
    onlyBtn.onclick = () => {
      onlyUnlockedFilter = !onlyUnlockedFilter;
      onlyBtn.classList.toggle("is-active", onlyUnlockedFilter);
      renderEquipModal("");
    };
  }

  function renderEquipModal(noticeText = "") {
    ensureEquipModal();
    const summaryEl = document.getElementById("equip-char-summary");
    const bonusEl = document.getElementById("equip-bonus-bar");
    const noticeEl = document.getElementById("equip-notice");
    const slotsPanel = document.getElementById("equip-slots-panel");
    const gridEl = document.getElementById("equip-grid");
    if (!summaryEl || !slotsPanel || !gridEl) return;

    if (noticeEl) {
      if (noticeText) {
        noticeEl.style.display = "block";
        noticeEl.textContent = noticeText;
      } else {
        noticeEl.style.display = "none";
        noticeEl.textContent = "";
      }
    }

    const chars = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const targetChar = getActiveTargetChar();
    const allItems = getEquipmentList();

    if (!targetChar) {
      summaryEl.textContent = "Chưa có dữ liệu nhân vật (window.CHARACTERS).";
      if (bonusEl) bonusEl.textContent = "";
      slotsPanel.innerHTML = "";
      gridEl.innerHTML = "";
      return;
    }

    const equippedItems = getCharEquippedItems(targetChar.id);
    const equippedIds = new Set(equippedItems.map((i) => i.id));
    const bonus = sumEquipmentBonuses(equippedItems);

    const optionsHtml = chars
      .map(
        (c) =>
          `<option value="${c.id}" ${c.id === targetChar.id ? "selected" : ""}>${c.name}</option>`
      )
      .join("");

    summaryEl.innerHTML = `
      <div>
        Đang chỉnh cho: <select id="equip-char-select" class="equip-char-select">${optionsHtml}</select>
      </div>
      <div>
        HP: <strong>${targetChar.maxHp}</strong> • ATK: <strong>${targetChar.atk}</strong> • Crit: <strong>${targetChar.effect?.critMult ?? 1.5}x</strong>
      </div>
    `;

    const selectEl = document.getElementById("equip-char-select");
    if (selectEl) {
      selectEl.onchange = () => {
        selectedCharIdOverride = selectEl.value;
        renderEquipModal("");
      };
    }

    if (bonusEl) {
      const parts = [`Đang mặc: ${equippedItems.length}/${MAX_EQUIP_SLOTS} món`];
      if (bonus.maxHp) parts.push(`+${bonus.maxHp} HP`);
      if (bonus.atk) parts.push(`+${bonus.atk} ATK`);
      if (bonus.critMult) parts.push(`+${bonus.critMult}x Crit`);
      if (bonus.damageReduction) parts.push(`+${Math.round(bonus.damageReduction * 100)}% Giảm ST`);
      if (bonus.bonusTimeSec) parts.push(`+${bonus.bonusTimeSec}s Thời gian`);
      bonusEl.textContent = parts.join(" • ");
    }

    slotsPanel.innerHTML = `
      <div class="equip-slots-heading">
        <span>Ô trang bị</span>
        <span>${equippedItems.length}/${MAX_EQUIP_SLOTS}</span>
      </div>
    `;

    for (let i = 0; i < MAX_EQUIP_SLOTS; i++) {
      const eq = equippedItems[i];
      const box = document.createElement("button");
      box.type = "button";
      box.className = `equip-slot-box ${eq ? "is-filled" : ""}`;

      if (eq) {
        const isMythical = String(eq.rarity || "").toLowerCase() === "mythical" && eq.passive;
        box.innerHTML = `
          <span class="equip-slot-index">Ô ${i + 1} • Tháo</span>
          <img src="${eq.img || ""}" alt="${eq.name}" onerror="this.style.visibility='hidden'" />
          <div class="equip-slot-name">${eq.name}</div>
          <div class="equip-slot-sub">${eq.desc || ""}</div>
          ${isMythical ? `<div class="equip-slot-sub">✦ ${eq.passive.name}</div>` : ""}
        `;
        box.onclick = () => unequipForChar(targetChar.id, eq.id);
      } else {
        box.disabled = true;
        box.innerHTML = `
          <span class="equip-slot-index">Ô ${i + 1}</span>
          <span class="equip-slot-empty">Trống</span>
        `;
      }
      slotsPanel.appendChild(box);
    }

    const filtered = allItems.filter((eq) => {
      if (activeRarityFilter !== "all" && eq.rarity !== activeRarityFilter) return false;
      if (onlyUnlockedFilter && !isEquipmentUnlocked(eq.id)) return false;
      return true;
    });

    gridEl.innerHTML = "";
    if (!filtered.length) {
      gridEl.innerHTML = `<p style="font-size:13px;color:#cbd5e1">Không có trang bị nào khớp bộ lọc hiện tại.</p>`;
      return;
    }

    filtered.forEach((eq) => {
      const unlocked = isEquipmentUnlocked(eq.id);
      const isEquipped = unlocked && equippedIds.has(eq.id);
      const rMeta = getRarityMeta(eq.rarity);
      const slotText = SLOT_LABELS[eq.slot] || eq.slot || "";
      const isMythical = String(eq.rarity || "").toLowerCase() === "mythical" && eq.passive;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `equip-item-card ${isEquipped ? "is-equipped" : ""} ${unlocked ? "" : "is-locked"}`;
      btn.setAttribute("aria-disabled", String(!unlocked));

      const statusLabel = !unlocked
        ? "🔒 Chưa drop"
        : isEquipped
          ? "✓ Đang mặc"
          : equippedItems.length >= MAX_EQUIP_SLOTS
            ? "Đầy 3 ô"
            : "Trang bị";

      btn.innerHTML = `
        <div class="equip-meta-top">
          <span class="equip-rarity-badge" style="background:${rMeta.color}">${rMeta.label}</span>
          <span class="equip-slot-label">${slotText}</span>
        </div>
        <img src="${eq.img || ""}" alt="${eq.name}" onerror="this.style.visibility='hidden'" />
        <strong>${eq.name}</strong>
        <div class="equip-item-stats">${eq.desc || ""}</div>
        ${
          isMythical
            ? `<div class="equip-passive-box">✦ <strong>${eq.passive.name}:</strong> ${eq.passive.desc}</div>`
            : ""
        }
        <span class="equip-tag">${statusLabel}</span>
      `;
      btn.onclick = () => toggleEquipForChar(targetChar.id, eq.id);
      gridEl.appendChild(btn);
    });
  }
function buildCombatantFromChar(baseChar, equippedIds = []) {
  if (!baseChar) return null;
  const maxSlots = 3;
  const allItems = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
  const byId = new Map(allItems.map((eq) => [eq.id, eq]));

  const cleanIds = [];
  const seen = new Set();
  for (const id of Array.isArray(equippedIds) ? equippedIds : []) {
    if (cleanIds.length >= maxSlots) break;
    if (!id || seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    cleanIds.push(id);
  }

  const equippedItems = cleanIds.map((id) => byId.get(id));
  let addHp = 0;
  let addAtk = 0;
  let addCritMult = 0;
  let addDmgRed = 0;
  let addBonusTime = 0;
  const passives = [];

  equippedItems.forEach((eq) => {
    const st = eq.stats || {};
    addHp += Number(st.maxHp) || 0;
    addAtk += Number(st.atk) || 0;
    addCritMult += Number(st.critMult) || 0;
    addDmgRed += Number(st.damageReduction) || 0;
    addBonusTime += Number(st.bonusTimeSec) || 0;

    if (String(eq.rarity || "").toLowerCase() === "mythical" && eq.passive) {
      passives.push({ itemId: eq.id, itemName: eq.name, ...eq.passive });
    }
  });

  const baseMaxHp = Number(baseChar.maxHp) || 100;
  const baseAtk = Number(baseChar.atk) || 20;
  const baseEffect = baseChar.effect || {};

  return {
    ...baseChar,
    effect: { ...baseEffect },
    maxHp: baseMaxHp === 1 ? 1 : Math.max(1, baseMaxHp + addHp),
    atk: Math.max(1, baseAtk + addAtk),
    equippedIds: cleanIds,
    equippedItems,
    passives,
    critMult: Number(((Number(baseEffect.critMult) || 1.5) + addCritMult).toFixed(2)),
    damageReduction: Math.min(
      0.8,
      Number(((Number(baseEffect.damageReduction) || 0) + addDmgRed).toFixed(3))
    ),
    bonusTimeSec: Number(((Number(baseEffect.bonusTimeSec) || 0) + addBonusTime).toFixed(2))
  };
}
  function refreshEquipmentUI() {
    applyEquipmentStatsToCharacters();
    const modal = document.getElementById("equip-modal-backdrop");
    if (modal?.classList.contains("is-open")) {
      renderEquipModal("");
    }
  }

  function openEquipModal() {
    selectedCharIdOverride = null;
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
    getPassives: getCharMythicalPassives,
    isUnlocked: isEquipmentUnlocked
  };
  window.openEquipmentModal = openEquipModal;

  document.addEventListener("DOMContentLoaded", () => {
    applyEquipmentStatsToCharacters();
  });
})();