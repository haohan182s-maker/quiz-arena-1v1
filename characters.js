window.CHARACTERS = [
  {
    id: "nobita",
    name: "Nobita",
    shortName: "Nobita",
    img: "https://cdna.artstation.com/p/assets/images/images/059/854/746/large/escape-all-002.jpg?1677270490",
    battleImg: "https://i.postimg.cc/W1xs5Yy6/dfvnqh4-22dbca51-cbd5-452a-9f4d-f229b6b577be.png",
    maxHp: 115,
    atk: 20,
    counterAtk: 18,
    effect: {
      label: "Súng không khí",
      scoreMult: 1.05,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 3,
      critMult: 1.45,
      damageReduction: 0.05,
      bonusTimeSec: 0
    }
  },
  {
    id: "doraemon",
    name: "Doraemon",
    shortName: "Doraemon",
    img: "https://i.pinimg.com/736x/83/db/b8/83dbb827c5416b02c12b1aa30de233cd.jpg",
    battleImg: "https://i.postimg.cc/vTKKGkfx/hinh-anh-doremon-an-banh-033147221.png",
    maxHp: 105,
    atk: 24,
    counterAtk: 20,
    effect: {
      label: "Bánh rán thần lực",
      scoreMult: 1.1,
      healEveryCombo: 2,
      healAmount: 4,
      critEveryCombo: 4,
      critMult: 1.35,
      damageReduction: 0.08,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "meliodas",
    name: "Meliodas",
    shortName: "Meliodas",
    img: "https://freepngimg.com/thumb/anime/111028-meliodas-free-hd-image.png",
    battleImg: "https://i.postimg.cc/hPgKX3zP/111206-deadly-the-seven-meliodas-sins.png",
    maxHp: 100,
    atk: 26,
    counterAtk: 21,
    effect: {
      label: "Phản đòn ma thần",
      effectImg: "https://i.postimg.cc/7ZYm1jff/Screenshot-2026-12-07-131246.png", // ảnh hiệu ứng riêng của Goku
      critImg: "https://i.pinimg.com/736x/bf/d6/5d/bfd65d438d01e897f3a9171e5624c47c.jpg",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 3,
      critEveryCombo: 3,
      critMult: 1.4,
      damageReduction: 0.1,
      bonusTimeSec: 0
    }
  },
  {
    id: "aizen",
    name: "Aizen",
    shortName: "Aizen",
    img: "https://i.pinimg.com/736x/4e/87/eb/4e87eba4870e98df1286b8701c7ef6ed.jpg", // Dán link ảnh Aizen
    battleImg: "https://i.postimg.cc/zv84G6dt/31994ca322af8bba75d3e703e8d95fc9.png",
    maxHp: 95,
    atk: 28,
    counterAtk: 20,
    effect: {
      label: "Kính hoa thủy nguyệt",
      effectImg: "https://i.postimg.cc/bNGvGwRG/Screenshot-2026-12-07-131656-(1).png", // ảnh hiệu ứng riêng của Goku
      critImg: "https://i.postimg.cc/ZRMSZ62L/image-fce19c34.png",
      scoreMult: 1.12,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 3,
      critMult: 1.5,
      damageReduction: 0.08,
      bonusTimeSec: 1.0
    }
  },
  {
    id: "luffy",
    name: "Luffy",
    shortName: "Luffy",
    img: "https://i.pinimg.com/1200x/21/04/61/210461817ae787181fd62449edd362c2.jpg",
    battleImg: "https://i.postimg.cc/ncwSyXJh/9c5b138d075cd620a151956d43b50c4f.png",
    maxHp: 110,
    atk: 23,
    counterAtk: 19,
    effect: {
      label: "Cao su siêu bền",
       effectImg: "https://i.postimg.cc/qR85Dy0J/image-8ec59849.png", // ảnh hiệu ứng riêng của Goku
    critImg: "https://i.postimg.cc/q76YnW5p/Screenshot-2026-12-07-132244-(1).png",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 4,
      critEveryCombo: 3,
      critMult: 1.4,
      damageReduction: 0.12,
      bonusTimeSec: 0
    }
  },
  {
    id: "goku",
    name: "Goku",
    shortName: "Goku",
    img: "https://i.pinimg.com/1200x/68/29/2b/68292b3bd159090ad74b0329a62f370b.jpg",
    battleImg: "https://i.postimg.cc/wB5VjvSs/374-3741235-ssj-goku-png-son-goku-ssj-render-transparent.png",
    maxHp: 100,
    atk: 27,
    counterAtk: 20,
    effect: {
      label: "Bùng nổ Super Saiyan",
      effectImg: "https://i.pinimg.com/736x/75/20/a6/7520a6f10ee5c13d6e8515c00290c858.jpg", // ảnh hiệu ứng riêng của Goku
      critImg: "https://i.pinimg.com/736x/fb/c6/eb/fbc6eb5a6239ad0e95cce7a3f5c1ebe0.jpg",
      scoreMult: 1.05,
      healEveryCombo: 3,
      healAmount: 3,
      critEveryCombo: 3,
      critMult: 1.55,
      damageReduction: 0.06,
      bonusTimeSec: 0.5
    }
  },
  {
    id: "beerus",
    name: "Beerus",
    shortName: "Beerus",
    img: "https://www.pngitem.com/pimgs/m/113-1133893_bills-dragon-ball-png-png-download-beerus-dragon.png",
    battleImg: "https://i.postimg.cc/Gt6YQwZP/beerus-11563289576flts8wgzwo.png",
    maxHp: 95,
    atk: 30,
    counterAtk: 22,
    effect: {
      label: "Uy quyền Hủy Diệt",
      effectImg: "https://i.postimg.cc/Yq41pkG6/image-44eaf823.png", // ảnh hiệu ứng riêng của Goku
    critImg: "https://i.postimg.cc/Fs20zq3Z/image-d8129032.png",
      scoreMult: 1.08,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 4,
      critMult: 1.65,
      damageReduction: 0.1,
      bonusTimeSec: 0
    }
  },
  {
    id: "saitama",
    name: "Saitama",
    shortName: "Saitama",
    img: "https://i.pinimg.com/736x/d0/29/34/d02934fcbc2667e35247416d6e5d1061.jpg",
    battleImg: "https://i.postimg.cc/0ysZRD4v/abfddd99f1af98cf44c75fe026b36baa.png",
    maxHp: 90,
    atk: 34,
    counterAtk: 22,
    effect: {
      label: "Đòn nghiêm túc",
      scoreMult: 1.0,
      healEveryCombo: 0,
      healAmount: 0,
      critEveryCombo: 4,
      critMult: 1.75,
      damageReduction: 0.12,
      bonusTimeSec: 0
    }
  }
];
window.EFFECT_ASSETS = {
  hit: "https://i.pinimg.com/736x/1f/bb/b8/1fbbb8f71bad15d50b920b5b34abf755.jpg",
  crit: "https://static.vecteezy.com/system/resources/thumbnails/027/386/537/small_2x/collision-emoji-icon-symbol-free-png.png",
  heal: "https://i.postimg.cc/LXRSNHfz/stock-vector-healing-flat-illustration-symbol-and-icon-healing-effect-for-your-games-for-your-art-or.png"
};
