(function initMultiplayer() {
  const GRACE_PERIOD_MS = 6000;
  const HEARTBEAT_MS = 2000;
  const WATCHDOG_MS = 1000;
  const MAX_EQUIP_SLOTS = 3;
  const EQUIP_STORAGE_KEY = "quiz_battle_equipped_v1";

  const MP_STATE = {
    active: false,
    role: null, // "host" (Phe A) | "guest" (Phe B)
    roomCode: "",
    channel: null,
    client: null,
    peerConnected: false,
    peerLastSeen: 0,
    disconnectStartedAt: 0,
    peerForfeited: false,
    myFighterId: null,
    peerFighterId: null,
    myEquippedIds: [],
    peerEquippedIds: [],
    roundLocked: false,
    myWrongThisRound: false,
    peerWrongThisRound: false,
    heartbeatTimer: null,
    watchdogTimer: null,
    nextTurnTimer: null
  };

  // Trạng thái nội tại & trang bị Mythical cho cả 2 phe
  const MP_PASSIVE_RUNTIME = {
    a: { shield: 0, strikes: 0, rebirthUsed: false, healTick: 0 },
    b: { shield: 0, strikes: 0, rebirthUsed: false, healTick: 0 }
  };

  function getSupabaseClient() {
    if (MP_STATE.client) return MP_STATE.client;
    const url = typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : "";
    const key = typeof SUPABASE_ANON_KEY !== "undefined" ? SUPABASE_ANON_KEY : "";
    if (!url || !key || !window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    MP_STATE.client = window.supabase.createClient(url, key);
    return MP_STATE.client;
  }

  function sanitizeEquipIds(rawIds) {
    const catalog = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
    const validIds = new Set(catalog.map((eq) => eq && eq.id).filter(Boolean));
    const clean = [];
    const seen = new Set();

    for (const id of Array.isArray(rawIds) ? rawIds : []) {
      if (clean.length >= MAX_EQUIP_SLOTS) break;
      if (!id || seen.has(id) || (validIds.size > 0 && !validIds.has(id))) continue;
      seen.add(id);
      clean.push(id);
    }
    return clean;
  }

  function getLocalEquippedIdsForChar(charId) {
    if (!charId) return [];
    if (typeof window.EquipmentSystem?.getEquipped === "function") {
      return sanitizeEquipIds(
        window.EquipmentSystem.getEquipped(charId).map((eq) => eq?.id)
      );
    }
    try {
      const map = JSON.parse(localStorage.getItem(EQUIP_STORAGE_KEY) || "{}");
      return sanitizeEquipIds(map?.[charId]);
    } catch (_) {
      return [];
    }
  }

  function buildMpFighter(baseChar, equippedIds = []) {
    if (!baseChar) return null;
    const catalog = Array.isArray(window.EQUIPMENT_LIST) ? window.EQUIPMENT_LIST : [];
    const byId = new Map(catalog.map((eq) => [eq.id, eq]));

    const cleanIds = sanitizeEquipIds(equippedIds).filter((id) => byId.has(id));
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
        passives.push({
          itemId: eq.id,
          itemName: eq.name,
          ...eq.passive
        });
      }
    });

    const resolvedCharEff =
      typeof window.resolveCharacterEffect === "function"
        ? window.resolveCharacterEffect(baseChar)
        : (baseChar.effect || {});

    const baseMaxHp = Number(baseChar.maxHp) || 100;
    const baseAtk = Number(baseChar.atk) || 20;

    const finalCritMult = Number(((Number(resolvedCharEff.critMult) || 1.5) + addCritMult).toFixed(2));
    const finalDmgRed = Math.min(
      0.8,
      Number(((Number(resolvedCharEff.damageReduction) || 0) + addDmgRed).toFixed(3))
    );
    const finalBonusTime = Number(((Number(resolvedCharEff.bonusTimeSec) || 0) + addBonusTime).toFixed(2));

    return {
      ...baseChar,
      maxHp: baseMaxHp === 1 ? 1 : Math.max(1, baseMaxHp + addHp),
      atk: Math.max(1, baseAtk + addAtk),
      equippedIds: cleanIds,
      equippedItems,
      passives,
      effect: {
        ...resolvedCharEff,
        critMult: finalCritMult,
        damageReduction: finalDmgRed,
        bonusTimeSec: finalBonusTime
      }
    };
  }

  function getSideMythicalKeys(side) {
    const fighter = side === "a" ? selectedA : selectedB;
    const list = Array.isArray(fighter?.passives)
      ? fighter.passives
      : fighter?.id && typeof window.EquipmentSystem?.getPassives === "function"
      ? window.EquipmentSystem.getPassives(fighter.id)
      : [];
    return new Set(list.map((p) => p?.key).filter(Boolean));
  }

  function resetMpPassiveRuntime() {
    ["a", "b"].forEach((side) => {
      const fighter = side === "a" ? selectedA : selectedB;
      const keys = getSideMythicalKeys(side);
      const maxHp = Math.max(1, Number(fighter?.maxHp) || 100);
      MP_PASSIVE_RUNTIME[side] = {
        shield: keys.has("aegis_ward") ? Math.round(maxHp * 0.18) : 0,
        strikes: 0,
        rebirthUsed: false,
        healTick: 0
      };
    });
  }

  function applyMpDefenseAndRebirth(targetSide, incomingDmg) {
    const st = MP_PASSIVE_RUNTIME[targetSide] || { shield: 0, strikes: 0, rebirthUsed: false, healTick: 0 };
    const fighter = targetSide === "a" ? selectedA : selectedB;
    const maxHp = Math.max(1, Number(fighter?.maxHp) || 100);
    const keys = getSideMythicalKeys(targetSide);

    const dmgRed = Math.min(0.8, Math.max(0, Number(fighter?.effect?.damageReduction || 0)));
    let dmgLeft = Math.max(0, Math.round(Number(incomingDmg || 0) * (1 - dmgRed)));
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

    return { absorbed, revivedAmount, actualHpLost: dmgLeft };
  }

  function advanceMpAttackerPassives(attackerSide, currentResultHealed = 0) {
    const st = MP_PASSIVE_RUNTIME[attackerSide];
    const fighter = attackerSide === "a" ? selectedA : selectedB;
    if (!st || !fighter) return { addedShield: 0, passiveHealed: 0 };

    st.strikes += 1;
    st.healTick += 1;

    const keys = getSideMythicalKeys(attackerSide);
    let addedShield = 0;
    if (keys.has("aegis_ward") && st.strikes % 3 === 0) {
      addedShield = Math.max(1, Math.round((Number(fighter.maxHp) || 100) * 0.18));
      st.shield += addedShield;
    }

    // Hỗ trợ nội tại hồi máu theo chu kỳ nếu không tính trùng với kết quả đòn đánh
    let passiveHealed = 0;
    const eff = fighter.effect || {};
    if (
      currentResultHealed <= 0 &&
      Number(eff.healEveryCombo) > 0 &&
      Number(eff.healAmount) > 0 &&
      st.healTick % Number(eff.healEveryCombo) === 0
    ) {
      passiveHealed = Number(eff.healAmount);
      const maxHp = Number(fighter.maxHp) || 100;
      if (attackerSide === "a") hpA = Math.min(maxHp, hpA + passiveHealed);
      else hpB = Math.min(maxHp, hpB + passiveHealed);
    }

    return { addedShield, passiveHealed };
  }

  function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function setMpStatus(msg, isError = false) {
    const el = document.getElementById("mp-status-text");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? "#fca5a5" : "#86efac";
  }

  function clearMpTimers() {
    if (MP_STATE.heartbeatTimer) {
      clearInterval(MP_STATE.heartbeatTimer);
      MP_STATE.heartbeatTimer = null;
    }
    if (MP_STATE.watchdogTimer) {
      clearInterval(MP_STATE.watchdogTimer);
      MP_STATE.watchdogTimer = null;
    }
    if (MP_STATE.nextTurnTimer) {
      clearTimeout(MP_STATE.nextTurnTimer);
      MP_STATE.nextTurnTimer = null;
    }
  }

  function scheduleHostNextTurn(nextTurn, delayMs) {
    if (MP_STATE.nextTurnTimer) {
      clearTimeout(MP_STATE.nextTurnTimer);
      MP_STATE.nextTurnTimer = null;
    }
    MP_STATE.nextTurnTimer = setTimeout(() => {
      MP_STATE.nextTurnTimer = null;
      hostStartNextQuestion(nextTurn);
    }, delayMs);
  }

  function injectMultiplayerBar() {
    if (document.getElementById("mp-lobby-bar")) return;
    const arena = document.querySelector(".arena");
    if (!arena || !arena.parentNode) return;

    const bar = document.createElement("div");
    bar.id = "mp-lobby-bar";
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="color:#ffd166;">🌐 ONLINE 1V1</strong>
        <button type="button" id="mp-create-btn" class="mini-restart" style="background:#eab308;color:#111827;">+ Tạo phòng</button>
        <input id="mp-code-input" type="text" maxlength="6" placeholder="Mã phòng..."
          style="width:92px;padding:5px 8px;border-radius:6px;border:1px solid #64748b;background:#0f172a;color:#fff;text-transform:uppercase;font-weight:700;" />
        <button type="button" id="mp-join-btn" class="mini-restart">Vào phòng</button>
        <button type="button" id="mp-leave-btn" class="mini-restart hidden" style="background:#ef4444;border-color:#ef4444;">Rời phòng</button>
      </div>
      <div id="mp-status-text" style="font-weight:600;color:#cbd5e1;">Chế độ hiện tại: Đấu máy (Offline)</div>
    `;

    arena.parentNode.insertBefore(bar, arena);

    document.getElementById("mp-create-btn").onclick = createRoom;
    document.getElementById("mp-join-btn").onclick = () => {
      const code = (document.getElementById("mp-code-input").value || "").trim().toUpperCase();
      joinRoom(code);
    };
    document.getElementById("mp-leave-btn").onclick = () => leaveRoom(false);
  }

  function updateRoomControls(inRoom) {
    const createBtn = document.getElementById("mp-create-btn");
    const joinBtn = document.getElementById("mp-join-btn");
    const input = document.getElementById("mp-code-input");
    const leaveBtn = document.getElementById("mp-leave-btn");
    if (createBtn) createBtn.disabled = inRoom;
    if (joinBtn) joinBtn.disabled = inRoom;
    if (input) input.disabled = inRoom;
    if (leaveBtn) leaveBtn.classList.toggle("hidden", !inRoom);
  }

  function applySideFighters(hostCharId, guestCharId, hostEquipIds = [], guestEquipIds = []) {
    const pool = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const rawA = pool.find((c) => c.id === hostCharId) || pool[0];
    const rawB = pool.find((c) => c.id === guestCharId) || pool[1] || pool[0];

    const charA = buildMpFighter(rawA, hostEquipIds);
    const charB = buildMpFighter(rawB, guestEquipIds);

    if (charA) {
      selectedA = charA;
      window.selectedA = charA;
    }
    if (charB) {
      selectedB = charB;
      window.selectedB = charB;
    }

    const imgAEl = document.getElementById("char-a-img");
    const imgBEl = document.getElementById("char-b-img");
    if (imgAEl && charA) imgAEl.src = charA.battleImg || charA.img;
    if (imgBEl && charB) imgBEl.src = charB.battleImg || charB.img;

    const tagA = document.querySelector(".player-a .name-tag");
    const tagB = document.querySelector(".player-b .name-tag");
    const eqCountA = charA?.equippedIds?.length || 0;
    const eqCountB = charB?.equippedIds?.length || 0;

    if (tagA && charA) {
      tagA.textContent = `${charA.shortName.toUpperCase()} (P1${eqCountA ? ` • ${eqCountA} TB` : ""})`;
    }
    if (tagB && charB) {
      tagB.textContent = `${charB.shortName.toUpperCase()} (P2${eqCountB ? ` • ${eqCountB} TB` : ""})`;
    }

    hpA = (charA && charA.maxHp) || 100;
    hpB = (charB && charB.maxHp) || 100;
    resetMpPassiveRuntime();

    if (typeof updateHP === "function") updateHP();
    if (typeof preloadFighterEffects === "function") {
      if (charA) preloadFighterEffects(charA);
      if (charB) preloadFighterEffects(charB);
    }
  }

  function broadcast(event, payload = {}) {
    if (!MP_STATE.channel) return;
    MP_STATE.channel.send({
      type: "broadcast",
      event,
      payload
    });
  }

  async function trackMyPresence() {
    if (!MP_STATE.channel || !MP_STATE.active || typeof MP_STATE.channel.track !== "function") return;
    try {
      await MP_STATE.channel.track({
        role: MP_STATE.role,
        fighterId: MP_STATE.myFighterId,
        equippedIds: MP_STATE.myEquippedIds,
        ts: Date.now()
      });
    } catch (_) {}
  }

  function handlePeerDisconnected(reasonText = "Đối thủ đã mất kết nối hoặc đóng trình duyệt!") {
    if (!MP_STATE.active || MP_STATE.peerForfeited) return;
    if (typeof isMatchEnded !== "undefined" && isMatchEnded) return;

    MP_STATE.peerForfeited = true;
    MP_STATE.peerConnected = false;
    MP_STATE.roundLocked = true;
    clearMpTimers();

    if (typeof stopTimer === "function") stopTimer();
    isMatchEnded = true;
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);
    if (typeof setHudRestartLocked === "function") setHudRestartLocked(false);

    setMpStatus(reasonText, true);
    if (logEl) logEl.textContent = `${reasonText} Bạn thắng trận!`;

    if (typeof finishMatch === "function") {
      finishMatch(
        true,
        "BẠN ĐÃ CHIẾN THẮNG!",
        `${reasonText} (Phòng ${MP_STATE.roomCode})`
      );
    }
  }

  function syncPeerFromPresence() {
    if (!MP_STATE.channel || !MP_STATE.active || typeof MP_STATE.channel.presenceState !== "function") {
      return;
    }
    const stateMap = MP_STATE.channel.presenceState();
    const peerRole = MP_STATE.role === "host" ? "guest" : "host";
    let latestTs = 0;
    let foundPeer = false;

    Object.values(stateMap).forEach((entries) => {
      if (!Array.isArray(entries)) return;
      entries.forEach((entry) => {
        if (entry && entry.role === peerRole) {
          foundPeer = true;
          const ts = Number(entry.ts) || Date.now();
          if (ts > latestTs) latestTs = ts;
        }
      });
    });

    if (foundPeer) {
      MP_STATE.peerConnected = true;
      MP_STATE.peerLastSeen = Math.max(MP_STATE.peerLastSeen, latestTs || Date.now());
      MP_STATE.disconnectStartedAt = 0;
    } else if (MP_STATE.peerConnected && !MP_STATE.disconnectStartedAt) {
      MP_STATE.disconnectStartedAt = MP_STATE.peerLastSeen || Date.now();
    }
  }

  function startPresenceWatchdog() {
    clearMpTimers();

    MP_STATE.heartbeatTimer = setInterval(() => {
      if (!MP_STATE.active) return;
      trackMyPresence();
    }, HEARTBEAT_MS);

    MP_STATE.watchdogTimer = setInterval(() => {
      if (!MP_STATE.active || MP_STATE.peerForfeited) return;
      if (typeof isMatchEnded !== "undefined" && isMatchEnded) return;

      syncPeerFromPresence();
      const now = Date.now();
      const lastActive = MP_STATE.disconnectStartedAt || MP_STATE.peerLastSeen;

      if (!MP_STATE.peerConnected || !lastActive) return;

      const elapsed = now - lastActive;
      if (elapsed >= GRACE_PERIOD_MS) {
        handlePeerDisconnected("Đối thủ mất kết nối quá lâu hoặc đã thoát game!");
      } else if (elapsed >= 2000) {
        const remainSec = Math.ceil((GRACE_PERIOD_MS - elapsed) / 1000);
        setMpStatus(`Phòng ${MP_STATE.roomCode}: Đối thủ mất tín hiệu, chờ kết nối lại (${remainSec}s)...`, true);
        if (logEl) logEl.textContent = `Đối thủ đang mất kết nối... Chờ ${remainSec}s trước khi xử thắng.`;
      }
    }, WATCHDOG_MS);
  }

  const REMATCH_STATE = {
    myVote: false,
    peerVote: false,
    cooldownUntil: 0
  };

  function setHudRestartLocked(locked) {
    document.querySelectorAll("button").forEach((btn) => {
      const label = (btn.textContent || "").trim().toLowerCase();
      if (label.includes("restart")) {
        btn.disabled = locked;
        btn.style.opacity = locked ? "0.45" : "1";
        btn.style.cursor = locked ? "not-allowed" : "pointer";
        btn.title = locked
          ? "Không thể Restart giữa trận Online (chỉ dùng được khi hết trận)"
          : "Đấu lại trận mới";
      }
    });
  }

  function applyMultiplayerResetState() {
    if (typeof stopTimer === "function") stopTimer();
    isMatchEnded = false;
    isPaused = false;
    isLocked = true;
    MP_STATE.roundLocked = false;
    MP_STATE.myWrongThisRound = false;
    MP_STATE.peerWrongThisRound = false;
    MP_STATE.peerForfeited = false;
    REMATCH_STATE.myVote = false;
    REMATCH_STATE.peerVote = false;

    currentScore = 0;
    currentCombo = 0;
    enemyCombo = 0;
    maxComboInMatch = 0;
    turnCount = 0;

    if (typeof selectedA !== "undefined" && selectedA) hpA = selectedA.maxHp || 100;
    if (typeof selectedB !== "undefined" && selectedB) hpB = selectedB.maxHp || 100;
    resetMpPassiveRuntime();

    if (typeof updateHP === "function") updateHP();
    if (typeof setDisabled === "function") setDisabled(true);
    if (typeof clearAllFx === "function") clearAllFx();
    if (typeof winnerOverlay !== "undefined" && winnerOverlay) {
      winnerOverlay.classList.add("hidden");
    }
    setHudRestartLocked(true);
  }

  function triggerHostMultiplayerRestart() {
    if (!MP_STATE.active || MP_STATE.role !== "host" || MP_STATE.peerForfeited) return;
    const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";
    const hostId = selectedA?.id || MP_STATE.myFighterId || "nobita";
    const guestId = selectedB?.id || MP_STATE.peerFighterId || "doraemon";
    const hostEquipIds = getLocalEquippedIdsForChar(hostId);
    const guestEquipIds = sanitizeEquipIds(MP_STATE.peerEquippedIds);

    MP_STATE.myEquippedIds = hostEquipIds;

    applySideFighters(hostId, guestId, hostEquipIds, guestEquipIds);
    applyMultiplayerResetState();

    broadcast("match_restart", {
      hostFighterId: hostId,
      guestFighterId: guestId,
      hostEquippedIds: hostEquipIds,
      guestEquippedIds: guestEquipIds,
      difficulty: diff
    });

    if (logEl) logEl.textContent = "Cả 2 đã đồng ý đấu lại — Bắt đầu Câu 1!";
    scheduleHostNextTurn(0, 300);
  }

  function requestMultiplayerRestart() {
    if (!MP_STATE.active) return;

    if (MP_STATE.peerForfeited) {
      if (logEl) logEl.textContent = "Đối thủ đã rời/mất kết nối — Hãy tạo hoặc vào phòng mới để đấu tiếp.";
      return;
    }

    if (!isMatchEnded) {
      if (logEl) logEl.textContent = "Không thể Restart giữa trận Online! Hãy hoàn thành trận đấu.";
      return;
    }

    const now = Date.now();
    if (now < REMATCH_STATE.cooldownUntil) return;
    REMATCH_STATE.cooldownUntil = now + 3000;

    if (REMATCH_STATE.myVote) {
      if (logEl) logEl.textContent = "Đã gửi lời mời đấu lại — Đang chờ đối thủ đồng ý...";
      return;
    }

    REMATCH_STATE.myVote = true;
    const latestEquipIds = getLocalEquippedIdsForChar(MP_STATE.myFighterId);
    MP_STATE.myEquippedIds = latestEquipIds;

    broadcast("rematch_vote", {
      side: MP_STATE.role === "host" ? "a" : "b",
      equippedIds: latestEquipIds
    });

    if (REMATCH_STATE.peerVote) {
      if (MP_STATE.role === "host") triggerHostMultiplayerRestart();
    } else {
      if (logEl) logEl.textContent = "Đã gửi yêu cầu đấu lại — Chờ đối thủ xác nhận!";
      setMpStatus(`Phòng ${MP_STATE.roomCode}: Đang chờ đối thủ đồng ý đấu lại...`);
    }
  }

  async function subscribeChannel(roomCode, role) {
    const sb = getSupabaseClient();
    if (!sb) {
      setMpStatus("Thiếu thư viện Supabase JS trong trang đấu trường!", true);
      return;
    }

    await leaveRoom(true);

    MP_STATE.active = true;
    MP_STATE.role = role;
    MP_STATE.roomCode = roomCode;
    MP_STATE.peerConnected = false;
    MP_STATE.peerLastSeen = 0;
    MP_STATE.disconnectStartedAt = 0;
    MP_STATE.peerForfeited = false;
    REMATCH_STATE.myVote = false;
    REMATCH_STATE.peerVote = false;

    const myChar =
      (typeof selectedA !== "undefined" && selectedA) ||
      (Array.isArray(window.CHARACTERS) && window.CHARACTERS[0]);
    MP_STATE.myFighterId = myChar ? myChar.id : "nobita";
    MP_STATE.myEquippedIds = getLocalEquippedIdsForChar(MP_STATE.myFighterId);
    MP_STATE.peerEquippedIds = [];

    const channel = sb.channel(`quiz_arena_room_${roomCode}`, {
      config: { broadcast: { self: false } }
    });
    MP_STATE.channel = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        syncPeerFromPresence();
      })
      .on("presence", { event: "leave" }, () => {
        if (!MP_STATE.active) return;
        if (!MP_STATE.disconnectStartedAt) {
          MP_STATE.disconnectStartedAt = Date.now();
        }
      })
      .on("broadcast", { event: "player_join" }, ({ payload }) => {
        if (MP_STATE.role !== "host") return;
        MP_STATE.peerConnected = true;
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        MP_STATE.peerFighterId = payload?.fighterId || "doraemon";
        MP_STATE.peerEquippedIds = sanitizeEquipIds(payload?.equippedIds);
        MP_STATE.myEquippedIds = getLocalEquippedIdsForChar(MP_STATE.myFighterId);

        const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";

        applySideFighters(
          MP_STATE.myFighterId,
          MP_STATE.peerFighterId,
          MP_STATE.myEquippedIds,
          MP_STATE.peerEquippedIds
        );
        setMpStatus(`Phòng ${roomCode}: Đã ghép trận với ${selectedB.shortName}!`);

        broadcast("match_start", {
          hostFighterId: MP_STATE.myFighterId,
          guestFighterId: MP_STATE.peerFighterId,
          hostEquippedIds: MP_STATE.myEquippedIds,
          guestEquippedIds: MP_STATE.peerEquippedIds,
          difficulty: diff
        });

        scheduleHostNextTurn(0, 500);
      })
      .on("broadcast", { event: "match_start" }, ({ payload }) => {
        if (MP_STATE.role !== "guest") return;
        MP_STATE.peerConnected = true;
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        MP_STATE.peerFighterId = payload?.hostFighterId;
        MP_STATE.peerEquippedIds = sanitizeEquipIds(payload?.hostEquippedIds);
        MP_STATE.myEquippedIds = sanitizeEquipIds(payload?.guestEquippedIds || MP_STATE.myEquippedIds);

        if (typeof setDifficulty === "function" && payload?.difficulty) {
          setDifficulty(payload.difficulty);
        }
        applySideFighters(
          payload?.hostFighterId,
          payload?.guestFighterId,
          MP_STATE.peerEquippedIds,
          MP_STATE.myEquippedIds
        );
        if (winnerOverlay) winnerOverlay.classList.add("hidden");
        setMpStatus(`Phòng ${roomCode}: Đang đấu với ${selectedA.shortName} (Bạn là Phe B)!`);
      })
      .on("broadcast", { event: "new_question" }, ({ payload }) => {
        if (MP_STATE.role !== "guest") return;
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        renderSyncedQuestion(payload.question, payload.turn);
      })
      .on("broadcast", { event: "player_answer" }, ({ payload }) => {
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        handleRemoteAnswer(payload);
      })
      .on("broadcast", { event: "rematch_vote" }, ({ payload }) => {
        if (!MP_STATE.active || !isMatchEnded || MP_STATE.peerForfeited) return;
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        REMATCH_STATE.peerVote = true;
        if (Array.isArray(payload?.equippedIds)) {
          MP_STATE.peerEquippedIds = sanitizeEquipIds(payload.equippedIds);
        }

        if (REMATCH_STATE.myVote) {
          if (MP_STATE.role === "host") triggerHostMultiplayerRestart();
        } else {
          setMpStatus(`Phòng ${MP_STATE.roomCode}: Đối thủ muốn đấu lại! Bấm "Chơi lại" để đồng ý.`);
          if (logEl) logEl.textContent = "Đối thủ mời đấu lại! Bấm Chơi lại / Restart để bắt đầu.";
        }
      })
      .on("broadcast", { event: "match_restart" }, ({ payload }) => {
        if (!MP_STATE.active || MP_STATE.peerForfeited) return;
        MP_STATE.peerLastSeen = Date.now();
        MP_STATE.disconnectStartedAt = 0;
        if (typeof setDifficulty === "function" && payload?.difficulty) {
          setDifficulty(payload.difficulty);
        }
        const hostEq = sanitizeEquipIds(payload?.hostEquippedIds);
        const guestEq = sanitizeEquipIds(payload?.guestEquippedIds);
        MP_STATE.peerEquippedIds = MP_STATE.role === "host" ? guestEq : hostEq;
        MP_STATE.myEquippedIds = MP_STATE.role === "host" ? hostEq : guestEq;

        applySideFighters(
          payload?.hostFighterId || MP_STATE.myFighterId,
          payload?.guestFighterId || MP_STATE.peerFighterId,
          hostEq,
          guestEq
        );
        applyMultiplayerResetState();
        if (qEl) qEl.textContent = "Đang nhận Câu 1 từ chủ phòng...";
        if (logEl) logEl.textContent = "Cả 2 đã đồng ý đấu lại — Chuẩn bị Câu 1!";
      })
      .on("broadcast", { event: "player_leave" }, () => {
        handlePeerDisconnected("Đối thủ đã rời phòng!");
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          updateRoomControls(true);
          setHudRestartLocked(true);
          await trackMyPresence();
          startPresenceWatchdog();

          if (role === "host") {
            const input = document.getElementById("mp-code-input");
            if (input) input.value = roomCode;
            setMpStatus(`Mã phòng: ${roomCode} — Gửi mã này cho đối thủ vào phòng!`);
            if (typeof stopTimer === "function") stopTimer();
            isLocked = true;
            if (typeof setDisabled === "function") setDisabled(true);
            if (qEl) qEl.textContent = `Đang chờ đối thủ nhập mã [${roomCode}]...`;
          } else {
            setMpStatus(`Đang kết nối vào phòng ${roomCode}...`);
            broadcast("player_join", {
              fighterId: MP_STATE.myFighterId,
              equippedIds: MP_STATE.myEquippedIds
            });
          }
        }
      });
  }

  function createRoom() {
    const code = generateRoomCode();
    subscribeChannel(code, "host");
  }

  function joinRoom(code) {
    if (!code || code.length < 4) {
      setMpStatus("Nhập mã phòng hợp lệ (4–6 ký tự)!", true);
      return;
    }
    subscribeChannel(code, "guest");
  }

  async function leaveRoom(silent = false) {
    clearMpTimers();
    setHudRestartLocked(false);
    if (MP_STATE.channel) {
      if (!silent) {
        try {
          broadcast("player_leave", {});
          if (typeof MP_STATE.channel.untrack === "function") {
            await MP_STATE.channel.untrack();
          }
        } catch (_) {}
      }
      try {
        await MP_STATE.channel.unsubscribe();
      } catch (_) {}
      MP_STATE.channel = null;
    }
    MP_STATE.active = false;
    MP_STATE.role = null;
    MP_STATE.roomCode = "";
    MP_STATE.peerConnected = false;
    MP_STATE.peerLastSeen = 0;
    MP_STATE.disconnectStartedAt = 0;
    MP_STATE.peerForfeited = false;
    MP_STATE.myEquippedIds = [];
    MP_STATE.peerEquippedIds = [];
    updateRoomControls(false);
    if (!silent) {
      setMpStatus("Đã rời phòng — Quay lại chế độ Offline.");
      if (typeof resetGame === "function") resetGame();
    }
  }

  function hostStartNextQuestion(nextTurn) {
    if (!MP_STATE.active || MP_STATE.role !== "host" || isMatchEnded || MP_STATE.peerForfeited) return;
    turnCount = nextTurn;
    const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";
    const generator =
      typeof window.generateGrade6Question === "function"
        ? window.generateGrade6Question
        : typeof window.generateQuestionByDifficulty === "function"
        ? window.generateQuestionByDifficulty
        : null;

    const q = generator
      ? generator(diff)
      : { text: "12 + 15 = ?", options: ["27", "26", "28", "25"], correctIndex: 0 };

    broadcast("new_question", { question: q, turn: turnCount });
    renderSyncedQuestion(q, turnCount);
  }

  function renderSyncedQuestion(question, turn) {
    if (isMatchEnded || MP_STATE.peerForfeited) return;
    if (!isMatchEnded) setHudRestartLocked(true);
    currentQuestion = question;
    turnCount = turn;
    MP_STATE.roundLocked = false;
    MP_STATE.myWrongThisRound = false;
    MP_STATE.peerWrongThisRound = false;
    isLocked = false;
    isPaused = false;

    if (qEl) qEl.textContent = `Câu ${turnCount + 1}: ${currentQuestion.text}`;
    if (ansBox) {
      ansBox.innerHTML = "";
      currentQuestion.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ans-btn";
        btn.textContent = opt;
        btn.onclick = () => onMultiplayerSelect(idx);
        ansBox.appendChild(btn);
      });
    }

    const activeFighter = MP_STATE.role === "host" ? selectedA : selectedB;
    const baseMs = typeof QUESTION_TIME_MS !== "undefined" ? Number(QUESTION_TIME_MS) : 20000;
    const bonusMs = Math.max(0, Number(activeFighter?.effect?.bonusTimeSec || 0)) * 1000;
    if (typeof startTimer === "function") {
      startTimer(baseMs + bonusMs);
    }
  }

  function getQuestionTotalSec(attacker) {
    const baseMs = typeof QUESTION_TIME_MS !== "undefined" ? Number(QUESTION_TIME_MS) : 20000;
    const bonusMs = Math.max(0, Number(attacker?.effect?.bonusTimeSec || 0)) * 1000;
    return Math.max(1, (baseMs + bonusMs) / 1000);
  }

  function resolveStrike(side, remainSec) {
    if (MP_STATE.roundLocked || isMatchEnded || MP_STATE.peerForfeited) return;
    MP_STATE.roundLocked = true;
    if (typeof stopTimer === "function") stopTimer();
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);

    const isSideA = side === "a";
    const defenderSide = isSideA ? "b" : "a";
    const attacker = isSideA ? selectedA : selectedB;
    const defender = isSideA ? selectedB : selectedA;

    if (isSideA) {
      currentCombo += 1;
      enemyCombo = 0;
      if (currentCombo > maxComboInMatch) maxComboInMatch = currentCombo;
    } else {
      enemyCombo += 1;
      currentCombo = 0;
    }

    const comboNow = isSideA ? currentCombo : enemyCombo;
    const diffMult = typeof getDifficultyMult === "function" ? getDifficultyMult() : 1;
    const rawScore = (100 + (comboNow - 1) * 25 + Math.round(remainSec * 5)) * diffMult;
    const totalSec = getQuestionTotalSec(attacker);
    const timeRatio = Math.max(0, Math.min(1, Number(remainSec) / totalSec));

    const result =
      typeof triggerAttackEffects === "function"
        ? triggerAttackEffects({
            attacker,
            defender,
            combo: comboNow,
            baseDmg: attacker?.atk || 25,
            baseScore: rawScore,
            timeRatio,
            side
          })
        : typeof window.computeStrikeOutcome === "function"
        ? window.computeStrikeOutcome({
            attacker,
            defender,
            combo: comboNow,
            baseDmg: attacker?.atk || 25,
            baseScore: rawScore,
            timeRatio
          })
        : { dmg: attacker?.atk || 25, healed: 0, gainedScore: rawScore, isCrit: false, label: "" };

    const defenseInfo = applyMpDefenseAndRebirth(defenderSide, result.dmg);
    const extraInfo = advanceMpAttackerPassives(side, result.healed || 0);

    if (isSideA) {
      if (MP_STATE.role === "host") currentScore += result.gainedScore;
      if (result.healed > 0) hpA = Math.min(attacker?.maxHp || 100, hpA + result.healed);
    } else {
      if (MP_STATE.role === "guest") currentScore += result.gainedScore;
      if (result.healed > 0) hpB = Math.min(attacker?.maxHp || 100, hpB + result.healed);
    }

    if (typeof updateScoreUI === "function") updateScoreUI();

    if (typeof sfx !== "undefined" && sfx) {
      const isMe = (MP_STATE.role === "host" && isSideA) || (MP_STATE.role === "guest" && !isSideA);
      if (result.isCrit) sfx.crit(attacker?.id);
      else if (isMe) sfx.hit(attacker?.id);
      else sfx.hurt();
      if (result.healed > 0 || extraInfo.passiveHealed > 0 || defenseInfo.revivedAmount > 0) {
        setTimeout(() => sfx.heal(), 160);
      }
    }

    playAnim(isSideA ? fighterA : fighterB, isSideA ? "attack-a" : "attack-b", 260);
    setTimeout(() => {
      if (isMatchEnded || MP_STATE.peerForfeited) return;
      playAnim(isSideA ? fighterB : fighterA, "hurt-shake", 400);
      showDamage(isSideA ? dmgBEl : dmgAEl, defenseInfo.actualHpLost, result.isCrit);
      if (typeof updateHP === "function") updateHP();

      if (!checkMultiplayerEnd()) {
        if (MP_STATE.role === "host") {
          scheduleHostNextTurn(turnCount + 1, 800);
        }
      }
    }, 150);

    if (logEl) {
      const notes = [];
      if (result.label) notes.push(result.label);
      if (result.isCrit) notes.push("CHÍ MẠNG!");
      if (defenseInfo.absorbed > 0) notes.push(`Khiên chặn ${defenseInfo.absorbed} ST`);
      if (defenseInfo.revivedAmount > 0) {
        notes.push(`${defender.shortName} Niết Bàn hồi +${defenseInfo.revivedAmount} HP`);
      }
      if (extraInfo.addedShield > 0) notes.push(`${attacker.shortName} nhận +${extraInfo.addedShield} Khiên`);
      if (extraInfo.passiveHealed > 0) notes.push(`${attacker.shortName} hồi +${extraInfo.passiveHealed} HP`);

      logEl.textContent = `${attacker.shortName} ra đòn! Gây ${defenseInfo.actualHpLost} sát thương${
        notes.length ? ` [${notes.join(" • ")}]` : ""
      }`;
    }
  }

  function onMultiplayerSelect(idx) {
    if (!MP_STATE.active || isLocked || MP_STATE.roundLocked || MP_STATE.myWrongThisRound || !currentQuestion) {
      return;
    }

    const isCorrect = idx === currentQuestion.correctIndex;
    const mySide = MP_STATE.role === "host" ? "a" : "b";
    const timeLeftText = timerText ? parseFloat(timerText.textContent) : 0;
    const remainSec = Number.isFinite(timeLeftText) ? Math.max(0, timeLeftText) : 0;

    broadcast("player_answer", {
      side: mySide,
      correct: isCorrect,
      remainSec
    });

    if (isCorrect) {
      resolveStrike(mySide, remainSec);
    } else {
      MP_STATE.myWrongThisRound = true;
      if (typeof setDisabled === "function") setDisabled(true);
      if (logEl) logEl.textContent = "Bạn chọn sai! Chờ đối thủ trả lời câu này...";
      checkBothWrong();
    }
  }

  function handleRemoteAnswer(payload) {
    if (!MP_STATE.active || MP_STATE.roundLocked) return;
    if (payload.correct) {
      resolveStrike(payload.side, Number(payload.remainSec) || 0);
    } else {
      MP_STATE.peerWrongThisRound = true;
      if (logEl) logEl.textContent = "Đối thủ trả lời sai! Cơ hội của bạn!";
      checkBothWrong();
    }
  }

  function checkBothWrong() {
    if (MP_STATE.myWrongThisRound && MP_STATE.peerWrongThisRound && !MP_STATE.roundLocked) {
      MP_STATE.roundLocked = true;
      if (typeof stopTimer === "function") stopTimer();
      const rightAns = currentQuestion?.options?.[currentQuestion?.correctIndex] ?? "";
      if (logEl) logEl.textContent = `Cả 2 đều sai! Đáp án đúng là ${rightAns}. Sang câu tiếp...`;
      if (MP_STATE.role === "host") {
        scheduleHostNextTurn(turnCount + 1, 1000);
      }
    }
  }

  function checkMultiplayerEnd() {
    if (hpA > 0 && hpB > 0) return false;
    isMatchEnded = true;
    clearMpTimers();
    if (typeof stopTimer === "function") stopTimer();
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);
    setHudRestartLocked(false);

    const iAmHost = MP_STATE.role === "host";
    const iWon = iAmHost ? hpB <= 0 : hpA <= 0;
    const winnerName = hpB <= 0 ? selectedA.shortName : selectedB.shortName;

    if (typeof finishMatch === "function") {
      finishMatch(
        iWon,
        iWon ? "BẠN ĐÃ CHIẾN THẮNG!" : "BẠN ĐÃ THUA TRẬN!",
        `${winnerName} giành chiến thắng trong phòng ${MP_STATE.roomCode}`
      );
    }
    return true;
  }

  const origOnTimeout = window.onTimeout;
  window.onTimeout = function () {
    if (!MP_STATE.active) {
      if (typeof origOnTimeout === "function") return origOnTimeout.apply(this, arguments);
      return;
    }
    if (MP_STATE.roundLocked || isMatchEnded || MP_STATE.peerForfeited) return;
    MP_STATE.roundLocked = true;
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);
    const rightAns = currentQuestion?.options?.[currentQuestion?.correctIndex] ?? "";
    if (logEl) logEl.textContent = `Hết giờ! Đáp án là ${rightAns}. Chuyển câu tiếp...`;
    if (MP_STATE.role === "host") {
      scheduleHostNextTurn(turnCount + 1, 900);
    }
  };

  window.addEventListener("pagehide", () => {
    if (!MP_STATE.active || !MP_STATE.channel) return;
    try {
      broadcast("player_leave", {});
      if (typeof MP_STATE.channel.untrack === "function") {
        MP_STATE.channel.untrack();
      }
    } catch (_) {}
  });

  document.addEventListener(
    "click",
    (e) => {
      if (!MP_STATE.active) return;
      const btn = e.target.closest("button");
      if (!btn) return;
      const label = (btn.textContent || "").trim().toLowerCase();
      if (label.includes("restart") || label.includes("chơi lại")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        requestMultiplayerRestart();
      }
    },
    true
  );

  if (typeof window.resetGame === "function") {
    const origResetGame = window.resetGame;
    window.resetGame = function () {
      if (MP_STATE.active) {
        requestMultiplayerRestart();
        return;
      }
      return origResetGame.apply(this, arguments);
    };
  }

  window.MULTIPLAYER = MP_STATE;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectMultiplayerBar);
  } else {
    injectMultiplayerBar();
  }
})();