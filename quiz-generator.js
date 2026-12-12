function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function simplifyFrac(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

function formatFrac(f) {
  if (f.d === 1) return `${f.n}`;
  return `${f.n}/${f.d}`;
}

function fracKey(f) {
  const s = simplifyFrac(f.n, f.d);
  return `${s.n}/${s.d}`;
}

function generateEasyArithmeticQuestion() {
  const op = randInt(1, 4);
  let questionText = "";
  let correctValue = 0;
  const wrongSet = new Set();

  if (op === 1) {
    const a = randInt(5, 45);
    const b = randInt(5, 45);
    correctValue = a + b;
    questionText = `${a} + ${b} = ?`;
  } else if (op === 2) {
    const b = randInt(5, 45);
    const diff = randInt(1, 45);
    const a = b + diff;
    correctValue = diff;
    questionText = `${a} - ${b} = ?`;
  } else if (op === 3) {
    const a = randInt(2, 12);
    const b = randInt(2, 10);
    correctValue = a * b;
    questionText = `${a} × ${b} = ?`;
  } else {
    const divisor = randInt(2, 10);
    const quotient = randInt(2, 12);
    const dividend = divisor * quotient;
    correctValue = quotient;
    questionText = `${dividend} : ${divisor} = ?`;
  }

  const rightLabel = String(correctValue);
  const candidates = [
    correctValue + 1,
    correctValue - 1,
    correctValue + 2,
    correctValue - 2,
    correctValue + 10,
    Math.max(0, correctValue - 10)
  ];

  for (const val of candidates) {
    if (wrongSet.size >= 3) break;
    const strVal = String(val);
    if (val !== correctValue && strVal !== rightLabel) {
      wrongSet.add(strVal);
    }
  }

  while (wrongSet.size < 3) {
    const randVal = correctValue + randInt(-12, 12);
    const strVal = String(randVal);
    if (randVal !== correctValue && strVal !== rightLabel) {
      wrongSet.add(strVal);
    }
  }

  const options = shuffle([rightLabel, ...wrongSet]);
  return {
    text: questionText,
    options,
    correctIndex: options.indexOf(rightLabel)
  };
}

function generateHardFractionQuestion() {
  const mode = randInt(1, 4);

  if (mode === 1) {
    const den = randInt(2, 5);
    const isPlus = randInt(0, 1) === 0;

    if (isPlus) {
      const aNum = randInt(1, den + 2);
      const xNum = randInt(1, den + 3);
      const sumNum = aNum + xNum;

      const fA = simplifyFrac(aNum, den);
      const fX = simplifyFrac(xNum, den);
      const fSum = simplifyFrac(sumNum, den);

      const rightLabel = formatFrac(fX);
      const optionMap = new Map([[fracKey(fX), rightLabel]]);

      for (const d of [
        simplifyFrac(xNum + 1, den),
        simplifyFrac(Math.max(0, xNum - 1), den),
        simplifyFrac(sumNum, den)
      ]) {
        if (optionMap.size >= 4) break;
        const k = fracKey(d);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
      }

      while (optionMap.size < 4) {
        const randF = simplifyFrac(randInt(1, 9), den);
        const k = fracKey(randF);
        if (!optionMap.has(k)) optionMap.set(k, formatFrac(randF));
      }

      const options = shuffle([...optionMap.values()]);
      return {
        text: `Tìm x: x + ${formatFrac(fA)} = ${formatFrac(fSum)}`,
        options,
        correctIndex: options.indexOf(rightLabel)
      };
    }

    const subNum = randInt(1, den + 2);
    const rhsNum = randInt(1, den + 2);
    const xNum = subNum + rhsNum;

    const fSub = simplifyFrac(subNum, den);
    const fRhs = simplifyFrac(rhsNum, den);
    const fX = simplifyFrac(xNum, den);

    const rightLabel = formatFrac(fX);
    const optionMap = new Map([[fracKey(fX), rightLabel]]);

    for (const d of [
      simplifyFrac(rhsNum, den),
      simplifyFrac(Math.max(0, xNum - 1), den),
      simplifyFrac(xNum + 1, den),
      simplifyFrac(Math.abs(xNum - subNum), den)
    ]) {
      if (optionMap.size >= 4) break;
      const k = fracKey(d);
      if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
    }

    while (optionMap.size < 4) {
      const randF = simplifyFrac(randInt(1, 9), den);
      const k = fracKey(randF);
      if (!optionMap.has(k)) optionMap.set(k, formatFrac(randF));
    }

    const options = shuffle([...optionMap.values()]);
    return {
      text: `Tìm x: x - ${formatFrac(fSub)} = ${formatFrac(fRhs)}`,
      options,
      correctIndex: options.indexOf(rightLabel)
    };
  }

  const d1 = randInt(2, 5);
  const n1 = randInt(1, d1 + 1);
  const d2 = randInt(2, 5);
  const n2 = randInt(1, d2 + 1);

  const f1 = simplifyFrac(n1, d1);
  const f2 = simplifyFrac(n2, d2);

  let leftFrac = f1;
  let rightFrac = f2;
  let resFrac;
  let opSymbol;

  if (mode === 2) {
    opSymbol = "+";
    resFrac = simplifyFrac(f1.n * f2.d + f2.n * f1.d, f1.d * f2.d);
  } else if (mode === 3) {
    opSymbol = "-";
    if (f1.n / f1.d >= f2.n / f2.d) {
      resFrac = simplifyFrac(f1.n * f2.d - f2.n * f1.d, f1.d * f2.d);
    } else {
      leftFrac = f2;
      rightFrac = f1;
      resFrac = simplifyFrac(f2.n * f1.d - f1.n * f2.d, f2.d * f1.d);
    }
  } else {
    opSymbol = "×";
    resFrac = simplifyFrac(f1.n * f2.n, f1.d * f2.d);
  }

  const rightLabel = formatFrac(resFrac);
  const optionMap = new Map([[fracKey(resFrac), rightLabel]]);

  for (const d of [
    simplifyFrac(leftFrac.n + rightFrac.n, leftFrac.d + rightFrac.d),
    simplifyFrac(resFrac.n + 1, resFrac.d),
    simplifyFrac(Math.max(0, resFrac.n - 1), resFrac.d),
    simplifyFrac(resFrac.n, Math.max(2, resFrac.d + 1))
  ]) {
    if (optionMap.size >= 4) break;
    const k = fracKey(d);
    if (!optionMap.has(k)) optionMap.set(k, formatFrac(d));
  }

  while (optionMap.size < 4) {
    const fallback = simplifyFrac(randInt(1, 9), randInt(2, 6));
    const k = fracKey(fallback);
    if (!optionMap.has(k)) optionMap.set(k, formatFrac(fallback));
  }

  const options = shuffle([...optionMap.values()]);
  return {
    text: `${formatFrac(leftFrac)} ${opSymbol} ${formatFrac(rightFrac)} = ?`,
    options,
    correctIndex: options.indexOf(rightLabel)
  };
}

function generateQuestionByDifficulty(difficulty = "easy") {
  return difficulty === "hard"
    ? generateHardFractionQuestion()
    : generateEasyArithmeticQuestion();
}
window.generateEasyArithmeticQuestion = generateEasyArithmeticQuestion;
window.generateHardFractionQuestion = generateHardFractionQuestion;
window.generateQuestionByDifficulty = generateQuestionByDifficulty;
window.generateGrade6Question = generateQuestionByDifficulty;
const TIME_BY_DIFFICULTY = {
  easy: 5000, // 5 giây cho bên Dễ (đổi thành 5000 nếu bạn muốn 5s, hoặc 12000 cho 12s)
  hard: 15000  // 15 giây cho bên Khó
};

function getTimeLimitByDifficulty(difficulty = "easy") {
  return difficulty === "hard" ? TIME_BY_DIFFICULTY.hard : TIME_BY_DIFFICULTY.easy;
}

const _baseGenerateQuestionByDifficulty = generateQuestionByDifficulty;
generateQuestionByDifficulty = function (difficulty = "easy") {
  const q = _baseGenerateQuestionByDifficulty(difficulty);
  const ms = getTimeLimitByDifficulty(difficulty);
  return {
    ...q,
    difficulty,
    timeLimitMs: ms,
    timeLimitSec: ms / 1000
  };
};

window.TIME_BY_DIFFICULTY = TIME_BY_DIFFICULTY;
window.getTimeLimitByDifficulty = getTimeLimitByDifficulty;
window.generateQuestionByDifficulty = generateQuestionByDifficulty;
window.generateGrade6Question = generateQuestionByDifficulty;

(function syncDifficultyTimer() {
  function hook() {
    if (typeof window.startTimer !== "function" || window.startTimer._diffHooked) return;
    const origStartTimer = window.startTimer;
    const wrapped = function (customMs) {
      const diff =
        typeof window.gameDifficulty !== "undefined"
          ? window.gameDifficulty
          : typeof window.currentDifficulty !== "undefined"
          ? window.currentDifficulty
          : "easy";
      const ms = typeof customMs === "number" && customMs > 0
        ? customMs
        : getTimeLimitByDifficulty(diff);
      return origStartTimer.call(this, ms);
    };
    wrapped._diffHooked = true;
    window.startTimer = wrapped;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(hook, 80));
  } else {
    setTimeout(hook, 80);
  }
})();