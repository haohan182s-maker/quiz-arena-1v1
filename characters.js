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
    skills: {
      s1: {
        title: "☄️ Đạn Không Khí [Q]",
        label: "Đạn Không Khí",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/NobitaNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "💥 Bão Xung Kích [E]",
        label: "Bão Xung Kích",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/NobitaCrit.png"
      }
    },
    effect: {
      label: "Súng không khí",
      iconImg: "./passive/Nobita.png",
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
    skills: {
      s1: {
        title: "🥞 Bánh Rán Thần Lực [Q]",
        label: "Bánh Rán Thần Lực",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/DoraemonCrit.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🔥 Cầu Lửa Bảo Bối [E]",
        label: "Cầu Lửa Bảo Bối",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/DoraemonCrit.png"
      }
    },
    effect: {
      label: "Bánh rán thần lực",
      iconImg: "./passive/Doraemon.png",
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
    skills: {
      s1: {
        title: "🌀 Xoáy Ma Lực [Q]",
        label: "Xoáy Ma Lực",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/MeliodasNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "💜 Tử Quang Phản Kích [E]",
        label: "Tử Quang Phản Kích",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/MeliodasCrit.png"
      }
    },
    effect: {
      label: "Phản đòn ma thần",
      iconImg: "./passive/Meliodas.png",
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
    skills: {
      s1: {
        title: "🌸 Ảo Ảnh Trảm [Q]",
        label: "Ảo Ảnh Trảm",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/AizenNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🔮 Kính Hoa Thủy Nguyệt [E]",
        label: "Kính Hoa Thủy Nguyệt",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/AizenCrit.png"
      }
    },
    effect: {
      label: "Kính hoa thủy nguyệt",
      iconImg: "./passive/Aizen.png",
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
    skills: {
      s1: {
        title: "👊 Gomu Gomu Pistol [Q]",
        label: "Gomu Gomu Pistol",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/LuffyNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🔥 Hỏa Quyền Hủy Diệt [E]",
        label: "Hỏa Quyền Hủy Diệt",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/LuffyCrit.png"
      }
    },
    effect: {
      label: "Cao su siêu bền",
      iconImg: "./passive/Luffy.png",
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
    skills: {
      s1: {
        title: "🔵 Khí Cầu Năng Lượng [Q]",
        label: "Khí Cầu Năng Lượng",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/GokuNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "⚡ Kamehameha Tối Thượng [E]",
        label: "Kamehameha Tối Thượng",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/GokuCrit.png"
      }
    },
    effect: {
      label: "Bùng nổ Super Saiyan",
      iconImg: "./passive/Goku.png",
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
    skills: {
      s1: {
        title: "🟣 Hạt Hủy Diệt [Q]",
        label: "Hạt Hủy Diệt",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/BeerusNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "☄️ Tia Hủy Diệt [E]",
        label: "Tia Hủy Diệt",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/BeerusCrit.png"
      }
    },
    effect: {
      label: "Uy quyền Hủy Diệt",
      iconImg: "./passive/Beerus.png",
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
    skills: {
      s1: {
        title: "👊 Đấm Thường [Q]",
        label: "Đấm Thường",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/SaitamaNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 2.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "☄️ Đòn Nghiêm Túc [E]",
        label: "Đòn Nghiêm Túc",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 4.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/SaitamaCrit.png"
      }
    },
    effect: {
      label: "Đòn nghiêm túc",
      iconImg: "./passive/Saitama.png",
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
    skills: {
      s1: {
        title: "🔵 Thương (Ao) [Q]",
        label: "Thương",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/GojoNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🟣 Hư Thức Tử (Murasaki) [E]",
        label: "Hư Thức Tử",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/GojoCrit.png"
      }
    },
    effect: {
      label: "Vô lượng không xứ",
      iconImg: "./passive/Gojo.png",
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
    skills: {
      s1: {
        title: "🔥 Hỏa Tiễn Tốc Độ [Q]",
        label: "Hỏa Tiễn Tốc Độ",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/WinNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🐉 Hỏa Long Chiến Thắng [E]",
        label: "Hỏa Long Chiến Thắng",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/WinCrit.png"
      }
    },
    effect: {
      label: "Bão tốc chiến thắng",
      iconImg: "./passive/Win.png",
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
    skills: {
      s1: {
        title: "🗡️ Phi Tiêu Cương Lực [Q]",
        label: "Phi Tiêu Cương Lực",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/LucNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "⚡ Lôi Kích Áp Đảo [E]",
        label: "Lôi Kích Áp Đảo",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/LucCrit.png"
      }
    },
    effect: {
      label: "Cương lực áp đảo",
      iconImg: "./passive/Luc.png",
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
  },
  {
    id: "trump",
    name: "Trump",
    shortName: "Trump",
    rarity: "SR",
    img: "./icon/Trump.png",
    battleImg: "./nhanvat/Trump.png",
    maxHp: 350,
    atk: 39,
    counterAtk: 25,
    skills: {
      s1: {
        title: "🚀 Hỏa Tiễn Tấn Công [Q]",
        label: "Hỏa Tiễn Tấn Công",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/TrumpNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: " Stamp Đánh Thuế [E]",
        label: "Đánh Thuế",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/TrumpCrit.png"
      }
    },
    effect: {
      label: "Thương thuyết đỉnh cao",
      iconImg: "./passive/Trump.png",
      effectImg: "./aeffect/TrumpNormal.png",
      critImg: "./aeffect/TrumpCrit.png",
      scoreMult: 1.18,
      healEveryCombo: 3,
      healAmount: 40,
      critEveryCombo: 2,
      critMult: 1.85,
      damageReduction: 0.16,
      bonusTimeSec: 0.5
    }
  },
  {
    id: "elonmusk",
    name: "ElonMusk",
    shortName: "Elon Musk",
    rarity: "SR",
    img: "./icon/ElonMusk.png",
    battleImg: "./nhanvat/ElonMusk.png",
    maxHp: 300,
    atk: 43,
    counterAtk: 22,
    skills: {
      s1: {
        title: "💵 Mưa Đô La [Q]",
        label: "Mưa Đô La",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/ElonMuskNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🛻 Cybertruck Càn Quét [E]",
        label: "Cybertruck Càn Quét",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/ElonMuskCrit.png"
      }
    },
    effect: {
      label: "Tên lửa xuyên vũ trụ",
      iconImg: "./passive/ElonMusk.png",
      effectImg: "./aeffect/ElonMuskNormal.png",
      critImg: "./aeffect/ElonMuskCrit.png",
      scoreMult: 1.22,
      healEveryCombo: 3,
      healAmount: 35,
      critEveryCombo: 2,
      critMult: 1.9,
      damageReduction: 0.12,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "sinhvienhust",
    name: "SinhVienHust",
    shortName: "SV HUST",
    rarity: "SSR",
    img: "./icon/SinhVienHust.png",
    battleImg: "./nhanvat/SinhVienHust.png",
    maxHp: 220,
    atk: 46,
    counterAtk: 26,
    skills: {
      s1: {
        title: "📘 Sách Giải Tích [Q]",
        label: "Sách Giải Tích",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/SinhVienHustNormal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "🍚 Em Ăn Cơm Chưa [E]",
        label: "Em Ăn Cơm Chưa",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/SinhVienHustCrit.png"
      }
    },
    effect: {
      label: "Deadline bất tử",
      iconImg: "./passive/SinhVienHust.png",
      effectImg: "./aeffect/SinhVienHustNormal.png",
      critImg: "./aeffect/SinhVienHustCrit.png",
      scoreMult: 1.25,
      healEveryCombo: 4,
      healAmount: 30,
      critEveryCombo: 2,
      critMult: 2.1,
      damageReduction: 0.1,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "j97",
    name: "J97",
    shortName: "J97",
    rarity: "R",
    img: "./icon/J97.png",
    battleImg: "./nhanvat/J97.png",
    maxHp: 285,
    atk: 35,
    counterAtk: 21,
    skills: {
      s1: {
        title: "☀️ Vầng Sáng Đóm [Q]",
        label: "Vầng Sáng Đóm",
        cdMs: 1300,
        mult: 1.1,
        critChance: 0.22,
        critMult: 1.7,
        fxScale: 1.0,
        travelMs: 560,
        holdMs: 520,
        fadeMs: 420,
        fxType: "normal",
        fxImg: "./aeffect/J97Normal.png"
      },
      s2: {
        title: "",
        label: "",
        cdMs: 4000,
        mult: 1.85,
        critChance: 0.45,
        critMult: 1.9,
        fxScale: 1.5,
        travelMs: 680,
        holdMs: 700,
        fadeMs: 480,
        fxType: "normal",
        fxImg: ""
      },
      s3: {
        title: "💵 Cọc 5 Củ [E]",
        label: "Cọc 5 Củ",
        cdMs: 8000,
        mult: 2.6,
        critChance: 0.7,
        critMult: 2.2,
        healRatio: 0.12,
        fxScale: 2.0,
        travelMs: 800,
        holdMs: 880,
        fadeMs: 550,
        fxType: "crit",
        fxImg: "./aeffect/J97Crit.png"
      }
    },
    effect: {
      label: "Giai điệu bùng nổ",
      iconImg: "./passive/J97.png",
      effectImg: "./aeffect/J97Normal.png",
      critImg: "./aeffect/J97Crit.png",
      scoreMult: 1.15,
      healEveryCombo: 3,
      healAmount: 40,
      critEveryCombo: 2,
      critMult: 1.7,
      damageReduction: 0.14,
      bonusTimeSec: 0.5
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
  iconImg: "",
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
  if (!base.healImg) base.healImg = base.healImg || base.effectImg || assets.heal || "";

  return base;
};

window.getPassiveSummary = function getPassiveSummary(char, roster) {
  const eff = typeof window.resolveCharacterEffect === "function"
    ? window.resolveCharacterEffect(char, roster)
    : (char?.effect || {});
  const parts = [];
  if (eff.critEveryCombo > 0) {
    parts.push(`Chí mạng mỗi ${eff.critEveryCombo} đòn/combo (x${eff.critMult || 1.5})`);
  }
  if (eff.healEveryCombo > 0 && eff.healAmount > 0) {
    parts.push(`Hồi +${eff.healAmount} HP mỗi ${eff.healEveryCombo} đòn/combo`);
  }
  if (eff.damageReduction > 0) {
    parts.push(`Giảm ${Math.round(eff.damageReduction * 100)}% ST nhận`);
  }
  if (eff.bonusTimeSec > 0) {
    parts.push(`+${eff.bonusTimeSec}s thời gian / ưu thế nhịp`);
  }
  if (eff.scoreMult && eff.scoreMult !== 1) {
    parts.push(`x${eff.scoreMult} điểm`);
  }
  return {
    label: eff.label || "Nội tại cơ bản",
    text: parts.join(" • ") || "Không có hiệu ứng phụ"
  };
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
    pushValid(eff.iconImg);
    pushValid(eff.effectImg);
    pushValid(eff.critImg);
    pushValid(eff.hitImg);
    pushValid(eff.healImg);
    if (c.skills && typeof c.skills === "object") {
      Object.values(c.skills).forEach((sk) => pushValid(sk?.fxImg));
    }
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