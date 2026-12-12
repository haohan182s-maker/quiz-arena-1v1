// items-shop.js
(function () {
  const ITEMS_KEY = "quiz_battle_items_v1";
  const QUICK_KEY = "quiz_battle_quick_slots_v1";
  const RPG_KEY = "quiz_battle_story_rpg_v1";
  const GACHA_KEY = "quiz_battle_gacha_v1";

  const ITEM_CATALOG = [
    {
      id: "hp_potion_s",
      name: "Bình Máu Nhỏ",
      rarity: "COMMON",
      icon: "🧪",
      img: "./item/hps.png",
      price: { gold: 60, pts: 40 },
      effect: { type: "heal", value: 110 },
      desc: "Hồi ngay 110 HP cho tướng."
    },
    {
      id: "hp_potion_l",
      name: "Đại Dược Hồi Sinh",
      rarity: "RARE",
      icon: "🍷",
      img: "./item/hpb.png",
      price: { gold: 175, pts: 115 },
      effect: { type: "heal", value: 280 },
      desc: "Hồi ngay 280 HP cho tướng."
    },
    {
      id: "aegis_scroll",
      name: "Cuộn Giấy Hộ Thuẫn",
      rarity: "RARE",
      icon: "📜",
      img: "./item/aegis.png",
      price: { gold: 100, pts: 65 },
      effect: { type: "shield", value: 130 },
      desc: "Tạo lớp Khiên 130 điểm."
    },
    {
      id: "rage_elixir",
      name: "Thuốc Cuồng Nộ",
      rarity: "EPIC",
      icon: "🔥",
      img: "./item/rage_elixir.png",
      price: { gold: 145, pts: 95 },
      effect: { type: "atk_buff", value: 18 },
      desc: "Tăng +18 ATK cố định cho đến hết đợt quái."
    },
    {
      id: "chrono_sand",
      name: "Cát Thời Gian",
      rarity: "EPIC",
      icon: "⏳",
      img: "./item/chrono.png",
      price: { gold: 140, pts: 90 },
      effect: { type: "reduce_cd", value: 3500 },
      desc: "Giảm ngay 3.5 giây hồi chiêu cho toàn bộ kỹ năng (Q/W/E/R)."
    },
    {
      id: "bomb_orb",
      name: "Bom Lôi Hỏa",
      rarity: "LEGENDARY",
      icon: "💣",
      img: "./item/orb_bomb.png",
      price: { gold: 210, pts: 135 },
      effect: { type: "nuke", value: 190 },
      desc: "Gây ngay 190 sát thương chuẩn cố định lên quái."
    },
    {
      id: "gacha_ticket_pack",
      name: "Vé Quay Gacha",
      rarity: "LIMITED",
      icon: "🎟️",
      img: "./item/gacha_ticket.png",
      price: { gold: 650, pts: 180 },
      effect: { type: "gacha_ticket", value: 1 },
      desc: "Quy đổi sang 1 Vé Gacha (tối đa 50 vé trong kho)."
    }
  ];

  // Thêm tham số chapterMult vào hàm lấy giá
function getItemGoldPrice(item, chapterMult = 1) {
  const base = Number(item?.price?.gold ?? item?.priceGold ?? 0);
  // Tăng giá bằng 65% tốc độ tăng vàng của chương
  const scale = 1 + Math.max(0, chapterMult - 1) * 0.65;
  return Math.round(base * scale);
}
function getItemPtsPrice(item) {
    return Math.max(0, Number(item?.price?.pts ?? item?.pricePts ?? 0));
  }
  function getItemEffect(item) {
    return {
      type: item?.effect?.type ?? item?.type,
      value: Number(item?.effect?.value ?? item?.value ?? 0)
    };
  }

  function loadBag() {
    try {
      const raw = JSON.parse(localStorage.getItem(ITEMS_KEY) || "null");
      if (raw && typeof raw === "object") return raw;
    } catch (_) {}
    const init = { hp_potion_s: 2, chrono_sand: 1 };
    saveBag(init);
    return init;
  }

  function saveBag(bag) {
    try { localStorage.setItem(ITEMS_KEY, JSON.stringify(bag)); } catch (_) {}
  }

  function loadQuickSlots() {
    const bag = loadBag();
    try {
      const raw = JSON.parse(localStorage.getItem(QUICK_KEY) || "null");
      if (Array.isArray(raw)) {
        return [0, 1, 2].map((i) => {
          const id = raw[i] || null;
          return id && (Number(bag[id]) || 0) > 0 ? id : null;
        });
      }
    } catch (_) {}
    const defaults = [
      bag.hp_potion_s > 0 ? "hp_potion_s" : null,
      bag.chrono_sand > 0 ? "chrono_sand" : null,
      null
    ];
    saveQuickSlots(defaults);
    return defaults;
  }

  function saveQuickSlots(slots) {
    try { localStorage.setItem(QUICK_KEY, JSON.stringify(slots.slice(0, 3))); } catch (_) {}
  }

  function assignQuickSlot(slotIndex, itemId) {
    const slots = loadQuickSlots();
    if (slotIndex < 0 || slotIndex > 2) return slots;
    if (!itemId) {
      slots[slotIndex] = null;
    } else {
      const oldIdx = slots.indexOf(itemId);
      if (oldIdx !== -1) slots[oldIdx] = slots[slotIndex];
      slots[slotIndex] = itemId;
    }
    saveQuickSlots(slots);
    return slots;
  }

  function addGachaTicket(count = 1) {
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
        coins: 250, tickets: 2, unlocked: ["nobita", "doraemon", "luffy"], stars: {}
      };
      raw.tickets = (Number(raw.tickets) || 0) + count;
      localStorage.setItem(GACHA_KEY, JSON.stringify(raw));
    } catch (_) {}
  }

  function spendGold(amount) {
    try {
      const raw = JSON.parse(localStorage.getItem(RPG_KEY) || "null") || { gold: 0, kills: 0, heroId: null, charLv: {} };
      if ((Number(raw.gold) || 0) < amount) return false;
      raw.gold = Math.max(0, Number(raw.gold) - amount);
      localStorage.setItem(RPG_KEY, JSON.stringify(raw));
      return true;
    } catch (_) { return false; }
  }

  function getGachaPts() {
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null");
      return Math.max(0, Number(raw?.coins) || 0);
    } catch (_) { return 0; }
  }
const MAX_GACHA_TICKETS = 50;

  function getGachaTicketsCount() {
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null");
      return Math.max(0, Number(raw?.tickets) || 0);
    } catch (_) {
      return 0;
    }
  }

  function addGachaTicket(count = 1) {
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
        coins: 250, tickets: 2, unlocked: ["nobita", "doraemon", "luffy"], stars: {}
      };
      const cur = Math.max(0, Number(raw.tickets) || 0);
      const roomLeft = Math.max(0, MAX_GACHA_TICKETS - cur);
      const added = Math.min(Math.max(0, Number(count) || 0), roomLeft);
      raw.tickets = cur + added;
      localStorage.setItem(GACHA_KEY, JSON.stringify(raw));
      return added;
    } catch (_) {
      return 0;
    }
  }
  function spendGachaPts(amount) {
    try {
      const raw = JSON.parse(localStorage.getItem(GACHA_KEY) || "null") || {
        coins: 250, tickets: 2, unlocked: ["nobita", "doraemon", "luffy"], stars: {}
      };
      if ((Number(raw.coins) || 0) < amount) return false;
      raw.coins = Math.max(0, Number(raw.coins) - amount);
      localStorage.setItem(GACHA_KEY, JSON.stringify(raw));
      return true;
    } catch (_) { return false; }
  }

  window.ItemShopSystem = {
    catalog: ITEM_CATALOG,
    getGoldPrice: getItemGoldPrice,
    getPtsPrice: getItemPtsPrice,
    getEffect: getItemEffect,
    getBag: loadBag,
    getCount: (id) => Number(loadBag()[id]) || 0,
    getQuickSlots: loadQuickSlots,
    setQuickSlot: assignQuickSlot,
    getGachaPts,
    buy(itemId, qty = 1, chapterMult = 1) {
      const item = ITEM_CATALOG.find((x) => x.id === itemId);
      if (!item) return { ok: false, msg: "Không tìm thấy vật phẩm!" };

      const count = Math.max(1, Number(qty) || 1);
      const unitGold = getItemGoldPrice(item, chapterMult);
      const eff = getItemEffect(item);

      if (eff.type === "gacha_ticket") {
        const curTickets = getGachaTicketsCount();
        if (curTickets >= MAX_GACHA_TICKETS) {
          return { ok: false, msg: `⛔ Đã đạt tối đa ${MAX_GACHA_TICKETS} Vé Gacha!` };
        }
        const canBuyQty = Math.min(count, MAX_GACHA_TICKETS - curTickets);
        const totalCost = unitGold * canBuyQty;
        if (!spendGold(totalCost)) {
          return { ok: false, msg: `Không đủ Vàng (cần ${totalCost} Vàng)!` };
        }
        const added = addGachaTicket(canBuyQty);
        return {
          ok: true,
          msg: `🎟️ Đã mua ${added} Vé Gacha (-${totalCost} Vàng)!`
        };
      }

      const totalCost = unitGold * count;
      if (!spendGold(totalCost)) {
        return { ok: false, msg: `Không đủ Vàng (cần ${totalCost} Vàng)!` };
      }

      const bag = loadBag();
      bag[itemId] = (Number(bag[itemId]) || 0) + count;
      saveBag(bag);
      return { ok: true, msg: `🛒 Đã mua ${item.name} ×${count} (-${totalCost} Vàng)!` };
    },
    buyWithPts(itemId, qty = 1) {
      const item = ITEM_CATALOG.find((x) => x.id === itemId);
      if (!item) return { ok: false, msg: "Không tìm thấy vật phẩm!" };
      const cost = getItemPtsPrice(item) * qty;
     const eff = getItemEffect(item);
      if (eff.type === "gacha_ticket") {
        const curTickets = getGachaTicketsCount();
        if (curTickets >= MAX_GACHA_TICKETS) {
          return { ok: false, msg: `⛔ Đã đạt tối đa ${MAX_GACHA_TICKETS} Vé Gacha!` };
        }
        const canBuyQty = Math.min(qty, MAX_GACHA_TICKETS - curTickets);
        const unitCost = getItemGoldPrice(item); // hoặc getItemPtsPrice(item) cho buyWithPts
        const cost = unitCost * canBuyQty;
        if (!spendGold(cost)) return { ok: false, msg: `Không đủ Vàng (cần ${cost} Vàng)!` };
        const added = addGachaTicket(canBuyQty);
        return {
          ok: true,
          msg: canBuyQty < qty
            ? `🎟️ Chỉ mua thêm được ${added} vé (tối đa ${MAX_GACHA_TICKETS} vé)!`
            : `🎟️ Đã mua ${added} Vé Gacha (${curTickets + added}/${MAX_GACHA_TICKETS})!`
        };
      }
      const bag = loadBag();
      bag[itemId] = (Number(bag[itemId]) || 0) + qty;
      saveBag(bag);
      return { ok: true, msg: `🛒 Đã mua ${item.name} x${qty} (${cost} Pts)!` };
    },
    consume(itemId) {
      const bag = loadBag();
      const cur = Number(bag[itemId]) || 0;
      if (cur <= 0) return false;
      const next = cur - 1;
      if (next <= 0) {
        delete bag[itemId];
        const slots = loadQuickSlots().map((id) => (id === itemId ? null : id));
        saveQuickSlots(slots);
      } else {
        bag[itemId] = next;
      }
      saveBag(bag);
      return true;
    },
    addItem(itemId, qty = 1) {
      const bag = loadBag();
      bag[itemId] = (Number(bag[itemId]) || 0) + qty;
      saveBag(bag);
    }
  };
})();