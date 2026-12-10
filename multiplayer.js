(function initMultiplayer() {
  const MP_STATE = {
    active: false,
    role: null, // "host" (Phe A) | "guest" (Phe B)
    roomCode: "",
    channel: null,
    client: null,
    peerConnected: false,
    myFighterId: null,
    peerFighterId: null,
    roundLocked: false,
    myWrongThisRound: false,
    peerWrongThisRound: false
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

  function injectMultiplayerBar() {
    if (document.getElementById("mp-lobby-bar")) return;
    const arena = document.querySelector(".arena");
    const hud = document.querySelector(".hud");
    if (!arena || !hud) return;

    const bar = document.createElement("div");
    bar.id = "mp-lobby-bar";
    bar.style.cssText = [
      "position:relative",
      "z-index:30",
      "display:flex",
      "flex-wrap:wrap",
      "align-items:center",
      "justify-content:space-between",
      "gap:8px",
      "padding:8px 16px",
      "margin:8px 16px 0",
      "border-radius:10px",
      "background:rgba(15, 23, 42, 0.88)",
      "border:1px solid rgba(250, 204, 21, 0.45)",
      "color:#f8fafc",
      "font-size:12px"
    ].join(";");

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

    arena.insertBefore(bar, hud);

    document.getElementById("mp-create-btn").onclick = createRoom;
    document.getElementById("mp-join-btn").onclick = () => {
      const code = (document.getElementById("mp-code-input").value || "").trim().toUpperCase();
      joinRoom(code);
    };
    document.getElementById("mp-leave-btn").onclick = leaveRoom;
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

  function applySideFighters(hostCharId, guestCharId) {
    const pool = Array.isArray(window.CHARACTERS) ? window.CHARACTERS : [];
    const charA = pool.find((c) => c.id === hostCharId) || pool[0];
    const charB = pool.find((c) => c.id === guestCharId) || pool[1] || pool[0];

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
    if (tagA && charA) tagA.textContent = `${charA.shortName.toUpperCase()} (P1)`;
    if (tagB && charB) tagB.textContent = `${charB.shortName.toUpperCase()} (P2)`;

    hpA = (charA && charA.maxHp) || 100;
    hpB = (charB && charB.maxHp) || 100;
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

  async function subscribeChannel(roomCode, role) {
    const sb = getSupabaseClient();
    if (!sb) {
      setMpStatus("Thiếu thư viện Supabase JS trong index.html!", true);
      return;
    }

    await leaveRoom(true);

    MP_STATE.active = true;
    MP_STATE.role = role;
    MP_STATE.roomCode = roomCode;
    MP_STATE.peerConnected = false;

    const myChar =
      (typeof selectedA !== "undefined" && selectedA) ||
      (Array.isArray(window.CHARACTERS) && window.CHARACTERS[0]);
    MP_STATE.myFighterId = myChar ? myChar.id : "nobita";

    const channel = sb.channel(`quiz_arena_room_${roomCode}`, {
      config: { broadcast: { self: false } }
    });
    MP_STATE.channel = channel;

    channel
      .on("broadcast", { event: "player_join" }, ({ payload }) => {
        if (MP_STATE.role !== "host") return;
        MP_STATE.peerConnected = true;
        MP_STATE.peerFighterId = payload.fighterId || "doraemon";
        const diff = typeof gameDifficulty !== "undefined" ? gameDifficulty : "easy";

        applySideFighters(MP_STATE.myFighterId, MP_STATE.peerFighterId);
        setMpStatus(`Phòng ${roomCode}: Đã ghép trận với ${selectedB.shortName}!`);

        broadcast("match_start", {
          hostFighterId: MP_STATE.myFighterId,
          guestFighterId: MP_STATE.peerFighterId,
          difficulty: diff
        });

        setTimeout(() => hostStartNextQuestion(0), 500);
      })
      .on("broadcast", { event: "match_start" }, ({ payload }) => {
        if (MP_STATE.role !== "guest") return;
        MP_STATE.peerConnected = true;
        MP_STATE.peerFighterId = payload.hostFighterId;
        if (typeof setDifficulty === "function" && payload.difficulty) {
          setDifficulty(payload.difficulty);
        }
        applySideFighters(payload.hostFighterId, payload.guestFighterId);
        if (winnerOverlay) winnerOverlay.classList.add("hidden");
        setMpStatus(`Phòng ${roomCode}: Đang đấu với ${selectedA.shortName} (Bạn là Phe B)!`);
      })
      .on("broadcast", { event: "new_question" }, ({ payload }) => {
        if (MP_STATE.role !== "guest") return;
        renderSyncedQuestion(payload.question, payload.turn);
      })
      .on("broadcast", { event: "player_answer" }, ({ payload }) => {
        handleRemoteAnswer(payload);
      })
      .on("broadcast", { event: "player_leave" }, () => {
        setMpStatus("Đối thủ đã rời phòng!", true);
        if (typeof stopTimer === "function") stopTimer();
        isLocked = true;
        if (typeof setDisabled === "function") setDisabled(true);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          updateRoomControls(true);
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
            broadcast("player_join", { fighterId: MP_STATE.myFighterId });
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
    if (MP_STATE.channel) {
      if (!silent) broadcast("player_leave", {});
      await MP_STATE.channel.unsubscribe();
      MP_STATE.channel = null;
    }
    MP_STATE.active = false;
    MP_STATE.role = null;
    MP_STATE.roomCode = "";
    MP_STATE.peerConnected = false;
    updateRoomControls(false);
    if (!silent) {
      setMpStatus("Đã rời phòng — Quay lại chế độ Offline.");
      if (typeof resetGame === "function") resetGame();
    }
  }

  function hostStartNextQuestion(nextTurn) {
    if (!MP_STATE.active || MP_STATE.role !== "host" || isMatchEnded) return;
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

    if (typeof startTimer === "function") {
      startTimer(typeof QUESTION_TIME_MS !== "undefined" ? QUESTION_TIME_MS : 20000);
    }
  }

  function resolveStrike(side, remainSec) {
    if (MP_STATE.roundLocked || isMatchEnded) return;
    MP_STATE.roundLocked = true;
    if (typeof stopTimer === "function") stopTimer();
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);

    const isSideA = side === "a";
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

    const result =
      typeof triggerAttackEffects === "function"
        ? triggerAttackEffects({
            attacker,
            defender,
            combo: comboNow,
            baseDmg: attacker?.atk || 25,
            baseScore: rawScore,
            side
          })
        : { dmg: attacker?.atk || 25, healed: 0, gainedScore: rawScore, isCrit: false, label: "" };

    if (isSideA) {
      if (MP_STATE.role === "host") currentScore += result.gainedScore;
      hpB = Math.max(0, hpB - result.dmg);
      if (result.healed > 0) hpA = Math.min(attacker?.maxHp || 100, hpA + result.healed);
    } else {
      if (MP_STATE.role === "guest") currentScore += result.gainedScore;
      hpA = Math.max(0, hpA - result.dmg);
      if (result.healed > 0) hpB = Math.min(attacker?.maxHp || 100, hpB + result.healed);
    }

    if (typeof sfx !== "undefined" && sfx) {
      const isMe = (MP_STATE.role === "host" && isSideA) || (MP_STATE.role === "guest" && !isSideA);
      if (result.isCrit) sfx.crit(attacker?.id);
      else if (isMe) sfx.hit(attacker?.id);
      else sfx.hurt();
      if (result.healed > 0) setTimeout(() => sfx.heal(), 160);
    }

    playAnim(isSideA ? fighterA : fighterB, isSideA ? "attack-a" : "attack-b", 260);
    setTimeout(() => {
      playAnim(isSideA ? fighterB : fighterA, "hurt-shake", 400);
      showDamage(isSideA ? dmgBEl : dmgAEl, result.dmg, result.isCrit);
      if (typeof updateHP === "function") updateHP();

      if (!checkMultiplayerEnd()) {
        if (MP_STATE.role === "host") {
          setTimeout(() => hostStartNextQuestion(turnCount + 1), 800);
        }
      }
    }, 150);

    if (logEl) {
      logEl.textContent = `${attacker.shortName} trả lời nhanh hơn! Gây ${result.dmg} sát thương${
        result.isCrit ? " [CHÍ MẠNG!]" : ""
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
        setTimeout(() => hostStartNextQuestion(turnCount + 1), 1000);
      }
    }
  }

  function checkMultiplayerEnd() {
    if (hpA > 0 && hpB > 0) return false;
    isMatchEnded = true;
    if (typeof stopTimer === "function") stopTimer();
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);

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

  // Hook vào timeout trong chế độ Multiplayer
  const origOnTimeout = window.onTimeout;
  window.onTimeout = function () {
    if (!MP_STATE.active) {
      if (typeof origOnTimeout === "function") return origOnTimeout.apply(this, arguments);
      return;
    }
    if (MP_STATE.roundLocked || isMatchEnded) return;
    MP_STATE.roundLocked = true;
    isLocked = true;
    if (typeof setDisabled === "function") setDisabled(true);
    const rightAns = currentQuestion?.options?.[currentQuestion?.correctIndex] ?? "";
    if (logEl) logEl.textContent = `Hết giờ! Đáp án là ${rightAns}. Chuyển câu tiếp...`;
    if (MP_STATE.role === "host") {
      setTimeout(() => hostStartNextQuestion(turnCount + 1), 900);
    }
  };

  window.MULTIPLAYER = MP_STATE;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectMultiplayerBar);
  } else {
    injectMultiplayerBar();
  }
})();