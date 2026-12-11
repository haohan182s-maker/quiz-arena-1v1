function computeStrikeOutcome({
  attacker,
  defender,
  combo = 1,
  baseDmg = null,
  baseScore = 10,
  timeRatio = 0
}) {
  const atkEff = attacker?.effect || {};
  const defEff = defender?.effect || {};

  const rawAtk = Number(baseDmg ?? attacker?.atk ?? 20);
  const critEvery = Number(atkEff.critEveryCombo ?? 0);
  const critMult = Number(atkEff.critMult ?? 1.4);
  const isCrit = critEvery > 0 && combo > 0 && combo % critEvery === 0;

  const passives = Array.isArray(attacker?.passives)
  ? attacker.passives
  : attacker?.id && typeof window.EquipmentSystem?.getPassives === "function"
  ? window.EquipmentSystem.getPassives(attacker.id)
  : [];
  const passiveKeys = new Set(passives.map((p) => p?.key).filter(Boolean));
  const triggeredPassives = [];

  let dmg = isCrit ? rawAtk * critMult : rawAtk;

  const fastAnswer = passiveKeys.has("solar_blessing") && Number(timeRatio) > 0.6;
  if (fastAnswer) {
    dmg *= 1.12;
    triggeredPassives.push("solar_blessing");
  }

  const reduction = Math.min(0.8, Math.max(0, Number(defEff.damageReduction ?? 0)));
  dmg = Math.max(1, Math.round(dmg * (1 - reduction)));

  let bonusTrueDmg = 0;
  if (isCrit && passiveKeys.has("cosmos_overdrive")) {
    bonusTrueDmg += Math.max(1, Math.round(rawAtk * 0.15));
    triggeredPassives.push("cosmos_overdrive");
  }

  if (passiveKeys.has("thunder_step") && combo > 0 && combo % 2 === 0) {
    const defMaxHp = Math.max(1, Number(defender?.maxHp) || 100);
    bonusTrueDmg += Math.max(1, Math.round(defMaxHp * 0.12));
    triggeredPassives.push("thunder_step");
  }

  dmg += bonusTrueDmg;

  const healEvery = Number(atkEff.healEveryCombo ?? 0);
  const healAmount = Number(atkEff.healAmount ?? 0);
  const healed = healEvery > 0 && combo > 0 && combo % healEvery === 0 ? healAmount : 0;

  const baseScoreMult = Number(atkEff.scoreMult ?? 1);
  const solarScoreMult = fastAnswer ? 1.2 : 1;
  const gainedScore = Math.max(
    1,
    Math.round(baseScore * (Number.isFinite(baseScoreMult) ? baseScoreMult : 1) * solarScoreMult)
  );

  return {
    dmg,
    bonusTrueDmg,
    healed,
    gainedScore,
    isCrit,
    label: atkEff.label || "",
    triggeredPassives
  };
}
window.computeStrikeOutcome = computeStrikeOutcome;