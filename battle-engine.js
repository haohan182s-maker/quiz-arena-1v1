function computeStrikeOutcome({
  attacker,
  defender,
  combo = 1,
  baseDmg = null,
  baseScore = 10
}) {
  const atkEff = attacker?.effect || {};
  const defEff = defender?.effect || {};

  const rawAtk = Number(baseDmg ?? attacker?.atk ?? 20);
  const critEvery = Number(atkEff.critEveryCombo ?? 0);
  const critMult = Number(atkEff.critMult ?? 1.4);
  const isCrit = critEvery > 0 && combo > 0 && combo % critEvery === 0;

  let dmg = isCrit ? rawAtk * critMult : rawAtk;
  const reduction = Math.min(0.8, Math.max(0, Number(defEff.damageReduction ?? 0)));
  dmg = Math.max(1, Math.round(dmg * (1 - reduction)));

  const healEvery = Number(atkEff.healEveryCombo ?? 0);
  const healAmount = Number(atkEff.healAmount ?? 0);
  const healed = healEvery > 0 && combo > 0 && combo % healEvery === 0 ? healAmount : 0;

  const scoreMult = Number(atkEff.scoreMult ?? 1);
  const gainedScore = Math.max(
    1,
    Math.round(baseScore * (Number.isFinite(scoreMult) ? scoreMult : 1))
  );

  return {
    dmg,
    healed,
    gainedScore,
    isCrit,
    label: atkEff.label || ""
  };
}
window.computeStrikeOutcome = computeStrikeOutcome;