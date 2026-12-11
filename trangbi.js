// trangbi.js — Danh sách trang bị phân theo 5 độ hiếm (common - uncommon - epic - legendary - mythical)
window.EQUIPMENT_RARITIES = {
  common: {
    key: "common",
    label: "Common",
    color: "#94a3b8",
    dropWeight: 48
  },
  uncommon: {
    key: "uncommon",
    label: "Uncommon",
    color: "#38bdf8",
    dropWeight: 28
  },
  epic: {
    key: "epic",
    label: "Epic",
    color: "#c084fc",
    dropWeight: 15
  },
  legendary: {
    key: "legendary",
    label: "Legendary",
    color: "#fb7185",
    dropWeight: 6
  },
  mythical: {
    key: "mythical",
    label: "Mythical",
    color: "#facc15",
    dropWeight: 3
  }
};

window.EQUIPMENT_RARITY_ORDER = ["common", "uncommon", "epic", "legendary", "mythical"];

window.EQUIPMENT_SLOT_LABELS = {
  armor: "Giáp",
  boots: "Giày",
  accessory: "Phụ kiện",
  relic: "Thánh vật"
};

window.EQUIPMENT_LIST = [
  // ================= COMMON =================
  {
    id: "c-charm-1",
    name: "Thẻ Bùa Khởi Đầu",
    slot: "accessory",
    rarity: "common",
    img: "./trangbi/1c.png",
    stats: { atk: 4 },
    desc: "+4 ATK"
  },
  {
    id: "c-ring-2",
    name: "Nhẫn Đá Thô",
    slot: "accessory",
    rarity: "common",
    img: "./trangbi/2c.png",
    stats: { maxHp: 20 },
    desc: "+20 HP"
  },
  {
    id: "c-armor-3",
    name: "Áo Da Tập Sự",
    slot: "armor",
    rarity: "common",
    img: "./trangbi/3c.png",
    stats: { maxHp: 30, damageReduction: 0.02 },
    desc: "+30 HP, +2% Giảm sát thương"
  },
  {
    id: "c-pendant-4",
    name: "Mặt Dây Thập Giá",
    slot: "accessory",
    rarity: "common",
    img: "./trangbi/4c.png",
    stats: { atk: 5, maxHp: 15 },
    desc: "+5 ATK, +15 HP"
  },
  {
    id: "c-boots-5",
    name: "Giày Hành Trình",
    slot: "boots",
    rarity: "common",
    img: "./trangbi/5c.png",
    stats: { maxHp: 25, atk: 3 },
    desc: "+25 HP, +3 ATK"
  },

  // ================= UNCOMMON =================
  {
    id: "unc-gem-1",
    name: "Ngọc Bích Thủy Triều",
    slot: "accessory",
    rarity: "uncommon",
    img: "./trangbi/1unc.png",
    stats: { atk: 9, bonusTimeSec: 0.25 },
    desc: "+9 ATK, +0.25s Thời gian"
  },
  {
    id: "unc-leaf-2",
    name: "Bùa Lá Phong",
    slot: "accessory",
    rarity: "uncommon",
    img: "./trangbi/2unc.png",
    stats: { maxHp: 45, critMult: 0.08 },
    desc: "+45 HP, +0.08x Crit"
  },
  {
    id: "unc-armor-3",
    name: "Giáp Sắt Vệ Binh",
    slot: "armor",
    rarity: "uncommon",
    img: "./trangbi/3unc.png",
    stats: { maxHp: 65, damageReduction: 0.04 },
    desc: "+65 HP, +4% Giảm sát thương"
  },
  {
    id: "unc-sun-4",
    name: "Ấn Hổ Phách",
    slot: "accessory",
    rarity: "uncommon",
    img: "./trangbi/4unc.png",
    stats: { atk: 12, critMult: 0.1 },
    desc: "+12 ATK, +0.1x Crit"
  },
  {
    id: "unc-boots-5",
    name: "Ung Thép Tốc Hành",
    slot: "boots",
    rarity: "uncommon",
    img: "./trangbi/5unc.png",
    stats: { maxHp: 50, atk: 7 },
    desc: "+50 HP, +7 ATK"
  },

  // ================= EPIC =================
  {
    id: "epic-amulet-1",
    name: "Vòng Thạch Anh Hư Không",
    slot: "accessory",
    rarity: "epic",
    img: "./trangbi/1epic.png",
    stats: { atk: 18, critMult: 0.18 },
    desc: "+18 ATK, +0.18x Crit"
  },
  {
    id: "epic-armor-2",
    name: "Chiến Giáp Hồng Ngọc",
    slot: "armor",
    rarity: "epic",
    img: "./trangbi/2epic.png",
    stats: { maxHp: 110, damageReduction: 0.07 },
    desc: "+110 HP, +7% Giảm sát thương"
  },
  {
    id: "epic-wing-3",
    name: "Huy Hiệu Dực Quang",
    slot: "accessory",
    rarity: "epic",
    img: "./trangbi/3epic.png",
    stats: { atk: 16, maxHp: 75, bonusTimeSec: 0.5 },
    desc: "+16 ATK, +75 HP, +0.5s Thời gian"
  },
  {
    id: "epic-boots-4",
    name: "Chiến Hài Tinh Vân",
    slot: "boots",
    rarity: "epic",
    img: "./trangbi/4epic.png",
    stats: { maxHp: 85, atk: 14, critMult: 0.14 },
    desc: "+85 HP, +14 ATK, +0.14x Crit"
  },

  // ================= LEGENDARY =================
  {
    id: "leg-dragon-1",
    name: "Huyết Long Chi Tâm",
    slot: "relic",
    rarity: "legendary",
    img: "./trangbi/1leg.png",
    stats: { atk: 28, maxHp: 140, critMult: 0.28, damageReduction: 0.09 },
    desc: "+28 ATK, +140 HP, +0.28x Crit, +9% Giảm ST"
  },

  // ================= MYTHICAL =================
  {
    id: "my-cosmos-1",
    name: "Tinh Cầu Khai Thiên",
    slot: "relic",
    rarity: "mythical",
    img: "./trangbi/1my.png",
    stats: { atk: 36, critMult: 0.35, bonusTimeSec: 1.0 },
    desc: "+36 ATK, +0.35x Crit, +1.0s Thời gian",
    passive: {
      key: "cosmos_overdrive",
      name: "Khai Thiên Trảm",
      desc: "Khi ra đòn chí mạng, gây thêm 15% sát thương chuẩn dựa trên ATK hiện tại."
    }
  },
  {
    id: "my-phoenix-2",
    name: "Phượng Hoàng Niết Bàn",
    slot: "relic",
    rarity: "mythical",
    img: "./trangbi/2my.png",
    stats: { atk: 34, maxHp: 160, critMult: 0.32 },
    desc: "+34 ATK, +160 HP, +0.32x Crit",
    passive: {
      key: "phoenix_rebirth",
      name: "Niết Bàn Tái Sinh",
      desc: "Mỗi trận tự hồi 25% HP tối đa 1 lần khi HP tụt xuống dưới 30%."
    }
  },
  {
    id: "my-armor-3",
    name: "Thánh Giáp Thiên Giới",
    slot: "armor",
    rarity: "mythical",
    img: "./trangbi/3my.png",
    stats: { maxHp: 220, atk: 24, damageReduction: 0.12 },
    desc: "+220 HP, +24 ATK, +12% Giảm sát thương",
    passive: {
      key: "aegis_ward",
      name: "Thiên Giới Hộ Thể",
      desc: "Khi bắt đầu trận hoặc mỗi 3 câu trả lời đúng, nhận khiên chắn 18% HP tối đa."
    }
  },
  {
    id: "my-crest-4",
    name: "Vương Ấn Thái Dương",
    slot: "accessory",
    rarity: "mythical",
    img: "./trangbi/4my.png",
    stats: { atk: 40, maxHp: 130, critMult: 0.38 },
    desc: "+40 ATK, +130 HP, +0.38x Crit",
    passive: {
      key: "solar_blessing",
      name: "Thái Dương Thiêu Đốt",
      desc: "Trả lời đúng nhanh (còn trên 60% thời gian) cộng thêm 20% điểm và +12% sát thương đòn đánh."
    }
  },
  {
    id: "my-boots-5",
    name: "Lôi Đình Thần Hài",
    slot: "boots",
    rarity: "mythical",
    img: "./trangbi/5my.png",
    stats: { atk: 32, maxHp: 150, bonusTimeSec: 0.75, critMult: 0.25 },
    desc: "+32 ATK, +150 HP, +0.75s Thời gian, +0.25x Crit",
    passive: {
      key: "thunder_step",
      name: "Lôi Đình Bộ Pháp",
      desc: "Mỗi 2 đòn đánh liên tiếp gây thêm 1 đòn sét giật 12% HP tối đa của đối thủ."
    }
  }
];