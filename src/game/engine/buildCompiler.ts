import {
  ACTIVE_SKILLS,
  checkSkillWeaponCompatibility,
  getOffhandClass,
  getWeaponClass,
  SUPPORT_GEMS,
} from '../data/skills';
import { ORIGINS, PASSIVE_NODE_MAP } from '../data/passiveWeb';
import { UNIQUE_ITEMS } from '../data/items';
import {
  BuildSnapshot,
  CompiledSkillStats,
  DamageType,
  GameState,
  SkillId,
  StatBag,
  StatKey,
} from '../types';

function addStats(target: StatBag, source?: StatBag, mult = 1) {
  if (!source) return;
  for (const k of Object.keys(source) as StatKey[]) {
    const val = source[k];
    if (typeof val !== 'number') continue;
    target[k] = (target[k] || 0) + val * mult;
  }
}

export function compileBuild(state: GameState): BuildSnapshot {
  const originDef = ORIGINS[state.origin];
  const baseOriginMana = (originDef.baseStats as { mana?: number }).mana ?? 75;
  const globalStats: StatBag = {
    maxLife: originDef.baseStats.life + (state.level - 1) * 14,
    maxWard: originDef.baseStats.ward + (state.level - 1) * 4,
    maxMana: baseOriginMana + (state.level - 1) * 7,
    manaRegen: 4.5 + state.level * 0.35,
    armor: originDef.baseStats.armor + (state.level - 1) * 5,
    evasion: originDef.baseStats.evasion + (state.level - 1) * 5,
    critMulti: 150,
    lifeRegen: 6 + state.level * 0.9,
    moveSpeed: 100,
    fireRes: 10,
    coldRes: 10,
    lightningRes: 10,
    chaosRes: 0,
  };

  // Track multiplicative 'more' buckets separately for authentic PoE math!
  const globalMoreDmg: number[] = [];
  const globalMoreSpd: number[] = [];
  const globalMoreAtkSpd: number[] = [];
  const globalMoreCastSpd: number[] = [];
  const globalMoreAoe: number[] = [];
  const keystones: string[] = [];

  const absorbBag = (bag?: StatBag, mult = 1) => {
    if (!bag) return;
    for (const k of Object.keys(bag) as StatKey[]) {
      const val = bag[k];
      if (typeof val !== 'number') continue;
      if (k === 'moreDamage') {
        globalMoreDmg.push(val * mult);
      } else if (k === 'moreAttackCastSpeed') {
        globalMoreSpd.push(val * mult);
      } else if (k === 'moreAttackSpeed') {
        globalMoreAtkSpd.push(val * mult);
      } else if (k === 'moreCastSpeed') {
        globalMoreCastSpd.push(val * mult);
      } else if (k === 'moreAoeRadius') {
        globalMoreAoe.push(val * mult);
      } else {
        globalStats[k] = (globalStats[k] || 0) + val * mult;
      }
    }
  };

  // 1. Passive Web nodes + Socketed Jewels
  for (const nodeId of state.allocatedPassives) {
    const node = PASSIVE_NODE_MAP[nodeId];
    if (!node) continue;
    absorbBag(node.stats);
    if (node.kind === 'keystone') keystones.push(node.name);
    if (node.kind === 'jewel' && state.socketedJewels[nodeId]) {
      absorbBag(state.socketedJewels[nodeId].stats);
    }
  }

  // 2. Equipped Gear (Implicits + Affixes + Exalted + Slammed Legendary + Unique Powers + Corrupted Implicits)
  for (const item of Object.values(state.equipment)) {
    if (!item) continue;
    absorbBag({ [item.implicit.stat]: item.implicit.value });
    if (item.corruptedImplicit) {
      absorbBag({ [item.corruptedImplicit.stat]: item.corruptedImplicit.value });
    }
    for (const aff of item.affixes) {
      absorbBag({ [aff.stat]: aff.value });
    }
    if (item.uniqueId) {
      const uDef = UNIQUE_ITEMS.find((u) => u.id === item.uniqueId);
      if (uDef) {
        absorbBag(uDef.fixedStats);
        absorbBag(uDef.uniqueEffectStats);
      }
    }
  }

  // 3. Torchlight Infinite-style Divinity Slates (4 Pedestal Slots)
  for (const slate of state.equippedSlates) {
    if (!slate) continue;
    absorbBag(slate.stats);
  }

  // 4. Defensive/sustain nodes on equipped aura/stance skills (e.g. Righteous Fire sustain, Cyclone/Shield Throw armor)
  const equippedSkillIds = Array.from(new Set<SkillId>([state.primarySkillId, state.secondarySkillId]));
  const GLOBAL_DEFENSIVE_KEYS: StatKey[] = ['fireRes', 'lifeRegen', 'maxLife', 'incLife', 'maxWard', 'armor', 'moveSpeed'];
  for (const sid of equippedSkillIds) {
    const sDef = ACTIVE_SKILLS[sid];
    const sProg = state.skillProgress[sid];
    if (!sDef || !sProg) continue;
    for (const node of sDef.tree) {
      const rank = sProg.allocatedNodes[node.id] || 0;
      if (rank <= 0) continue;
      for (const dk of GLOBAL_DEFENSIVE_KEYS) {
        const val = node.statsPerRank[dk];
        if (typeof val === 'number') {
          globalStats[dk] = (globalStats[dk] || 0) + val * rank;
        }
      }
    }
  }

  // Classify equipped weapon & off-hand for Path of Exile skill restrictions
  const equippedWeapon = state.equipment.weapon;
  const equippedOffhand = state.equipment.offhand;
  const equippedWeaponClass = getWeaponClass(equippedWeapon);
  const equippedOffhandClass = getOffhandClass(equippedOffhand);

  // Compile Character Defenses & Resources
  const incLife = 1 + Math.max(-0.5, (globalStats.incLife || 0) / 100);
  const maxLife = Math.max(80, Math.round((globalStats.maxLife || 120) * incLife));
  const incEs = 1 + Math.max(-0.5, (globalStats.incEnergyShield || 0) / 100);
  const maxWard = Math.max(0, Math.round((globalStats.maxWard || 0) * incEs));
  const maxEnergyShield = maxWard;
  const incMana = 1 + Math.max(-0.5, (globalStats.incMana || 0) / 100);
  const maxMana = Math.max(40, Math.round((globalStats.maxMana || 70) * incMana));
  const incManaRegen = 1 + Math.max(-0.5, (globalStats.incManaRegen || 0) / 100);
  // PoE-style base natural % Mana Regen (4.5% of max mana/sec) + flat Mana Regen, scaled by % Increased Mana Regen
  const manaRegen = Number(
    Math.max(2, (maxMana * 0.045 + (globalStats.manaRegen || 0)) * incManaRegen).toFixed(1)
  );
  const manaLeechPct = Number(Math.max(0, globalStats.manaLeechPct || 0).toFixed(1));

  const attackSpeedInc = Math.round((globalStats.attackSpeed || 0) + (globalStats.attackCastSpeed || 0));
  const castSpeedInc = Math.round((globalStats.castSpeed || 0) + (globalStats.attackCastSpeed || 0));

  const armor = Math.max(0, Math.round(globalStats.armor || 0));
  const evasion = Math.max(0, Math.round(globalStats.evasion || 0));
  const damageReductionPct = Math.min(78, Math.round((armor / (armor + 420 + state.level * 20)) * 100));

  // Righteous Fire tree's Purity/Vigour can push Fire Res cap up to 85% (authentic PoE RF feel!)
  const hasRfEquipped = equippedSkillIds.includes('righteous_fire');
  const fireResCap = hasRfEquipped ? 85 : 80;
  const fireRes = Math.min(fireResCap, Math.round(globalStats.fireRes || 0));
  const coldRes = Math.min(80, Math.round(globalStats.coldRes || 0));
  const lightningRes = Math.min(80, Math.round(globalStats.lightningRes || 0));
  const chaosRes = Math.min(75, Math.round(globalStats.chaosRes || 0));

  // Compile an individual Active Skill with its Skill Specialization Tree + Linked Support Gems
  const compileSkill = (skillId: SkillId): CompiledSkillStats => {
    const def = ACTIVE_SKILLS[skillId] || ACTIVE_SKILLS.cinder_cleave;
    const prog = state.skillProgress[skillId];
    const isSpell = def.tags.includes('spell');
    const isToggleAura = Boolean(def.isToggleAura);
    const compat = checkSkillWeaponCompatibility(def, equippedWeapon, equippedOffhand);

    const localStats: StatBag = { ...globalStats };
    const localMoreDmg = [...globalMoreDmg];
    const localMoreSpd = [...globalMoreSpd];
    const localMoreAtkSpd = [...globalMoreAtkSpd];
    const localMoreCastSpd = [...globalMoreCastSpd];
    const localMoreAoe = [...globalMoreAoe];

    const absorbLocal = (bag?: StatBag, mult = 1) => {
      if (!bag) return;
      for (const k of Object.keys(bag) as StatKey[]) {
        const val = bag[k];
        if (typeof val !== 'number') continue;
        if (k === 'moreDamage') localMoreDmg.push(val * mult);
        else if (k === 'moreAttackCastSpeed') localMoreSpd.push(val * mult);
        else if (k === 'moreAttackSpeed') localMoreAtkSpd.push(val * mult);
        else if (k === 'moreCastSpeed') localMoreCastSpd.push(val * mult);
        else if (k === 'moreAoeRadius') localMoreAoe.push(val * mult);
        else localStats[k] = (localStats[k] || 0) + val * mult;
      }
    };

    // Skill Tree allocations
    for (const node of def.tree) {
      const rank = prog?.allocatedNodes[node.id] || 0;
      if (rank > 0) {
        absorbLocal(node.statsPerRank, rank);
      }
    }

    // Linked Support Gems (also scale skill Mana Cost like Path of Exile!)
    const supports = prog?.supports || [];
    let supportManaMult = 1;
    for (const gemId of supports) {
      if (!gemId) continue;
      const gem = SUPPORT_GEMS[gemId];
      if (gem) {
        absorbLocal(gem.stats);
        if (gem.manaMultiplier > 1) {
          // Gentle PoE-style compounding so 5-links feel meaningful yet playable
          supportManaMult *= 1 + (gem.manaMultiplier - 1) * 0.65;
        }
      }
    }
    supportManaMult = Math.min(2.4, supportManaMult);

    // Skill level scaling (compound 14% per level up to 25, then smooth +10% additive per uncapped level)
    const effectiveSkillLevel = Math.max(1, (prog?.level || 1) + Math.round(localStats.skillLevelAll || 0));
    const levelScale =
      effectiveSkillLevel <= 25
        ? Math.pow(1.14, effectiveSkillLevel - 1)
        : Math.pow(1.14, 24) * (1 + (effectiveSkillLevel - 25) * 0.1);

    // Determine effective damage type (supports Void/Chaos conversion keystones!)
    let damageType: DamageType = def.baseDamageType;
    let color = def.color;
    let secondaryColor = def.secondaryColor;
    if (damageType === 'fire' && (localStats.fireToChaosPct || 0) >= 100) {
      damageType = 'chaos';
      color = '#C084FC';
      secondaryColor = '#7E22CE';
    }

    // Base + Added Flat Damage
    const addedFlat =
      (localStats.flatPhys || 0) +
      (localStats.flatFire || 0) +
      (localStats.flatCold || 0) +
      (localStats.flatLightning || 0) +
      (localStats.flatChaos || 0);

    // Spectral Shield Throw scales bonus flat damage from total Armor (authentic PoE SST!)
    const shieldArmorFlat = skillId === 'shield_throw' ? armor * 0.14 : 0;

    // Additive % Increased Damage Bucket
    let totalInc = localStats.incDamage || 0;
    if (damageType === 'physical') totalInc += localStats.incPhys || 0;
    if (damageType === 'fire') totalInc += localStats.incFire || 0;
    if (damageType === 'cold') totalInc += localStats.incCold || 0;
    if (damageType === 'lightning') totalInc += localStats.incLightning || 0;
    if (damageType === 'chaos') totalInc += (localStats.incChaos || 0) + (localStats.incFire || 0) * 0.5;
    if (def.tags.includes('melee')) totalInc += localStats.incMelee || 0;
    // Authentic PoE rule: Righteous Fire burning DoT scales with Fire/Area/Burning damage, not Spell Damage
    if (def.tags.includes('spell') && !isToggleAura) totalInc += localStats.incSpell || 0;
    if (def.tags.includes('projectile') || (localStats.extraProjectiles || 0) > 0) totalInc += localStats.incProjectile || 0;
    if (def.tags.includes('aoe')) totalInc += localStats.incAoeDamage || 0;

    // Multiplicative % More Damage Bucket
    let totalMore = 1;
    for (const m of localMoreDmg) {
      totalMore *= Math.max(0.25, 1 + m / 100);
    }
    const incMult = Math.max(0.4, 1 + totalInc / 100);

    // AoE Radius Math
    let aoeMore = 1;
    for (const m of localMoreAoe) aoeMore *= Math.max(0.5, 1 + m / 100);
    const aoeInc = Math.max(0.5, 1 + (localStats.aoeRadius || 0) / 100);
    const aoeRadius = Math.round(Math.min(275, def.baseAoeRadius * Math.sqrt(aoeInc) * aoeMore));

    // Mechanical Counts (directly rendered on the live canvas!)
    const projectiles = Math.max(
      0,
      def.baseProjectiles + Math.round(localStats.extraProjectiles || 0)
    );
    const pierce = Math.max(0, Math.round(localStats.pierceCount || 0));
    const chain = Math.max(0, Math.round(localStats.chainCount || 0));
    const fork = Math.max(0, Math.round(localStats.forkCount || 0));
    const doubleCastChance = Math.min(100, Math.max(0, Math.round(localStats.doubleCastChance || 0)));
    const explodeOnDeathPct = Math.min(60, Math.max(0, Math.round(localStats.explodeOnDeathPct || 0)));

    const explodeColor =
      damageType === 'cold' || (localStats.crimsonShatter || 0) > 0
        ? '#38BDF8'
        : damageType === 'lightning'
        ? '#60A5FA'
        : damageType === 'chaos'
        ? '#C084FC'
        : '#F97316';

    // Special Authentic Path of Exile Compilation for Righteous Fire
    if (isToggleAura && skillId === 'righteous_fire') {
      const lifeEsPool = maxLife + maxEnergyShield;
      const baseRfDps =
        ((def.baseDamageMin + def.baseDamageMax) / 2) * levelScale + lifeEsPool * 0.35;
      const rfBurnDps = Math.max(10, Math.round(baseRfDps * incMult * totalMore));
      const tickDmg = Math.max(2, Math.round(rfBurnDps * 0.2)); // Ticks 5x per second
      const rawSelfBurn = lifeEsPool * ((def.selfBurnLifePct || 12) / 100);
      const rfSelfBurnPerSec = Math.max(1, Math.round(rawSelfBurn * (1 - fireRes / 100)));
      const rfSpellDamageBonusPct = Math.round(
        (def.spellDamageBuffPct || 25) + (prog?.allocatedNodes['rf_w1'] || 0) * 5
      );

      return {
        skillId,
        name: def.name,
        isSpell: true,
        damageType,
        avgHit: tickDmg,
        minHit: Math.max(1, Math.round(tickDmg * 0.94)),
        maxHit: Math.max(2, Math.round(tickDmg * 1.06)),
        dps: rfBurnDps,
        castsPerSec: 5,
        manaCost: 0,
        hasCooldown: false,
        critChance: 0,
        critMulti: 100,
        aoeRadius,
        projectiles,
        pierce,
        chain,
        fork,
        projectileReturn: false,
        explodeOnDeathPct,
        explodeColor,
        igniteChance: Math.min(100, Math.round((localStats.igniteChance || 0) + 30)),
        shockChance: Math.min(100, Math.round(localStats.shockChance || 0)),
        chillChance: Math.min(100, Math.round(localStats.chillChance || 0)),
        bleedChance: 0,
        ailmentEffect: Math.round(100 + (localStats.ailmentEffect || 0)),
        lifeLeechPct: Number((localStats.lifeLeechPct || 0).toFixed(1)),
        doubleCastChance: 0,
        novaRingCast: (localStats.novaRingCast || 0) > 0,
        randomProjectileDirections: false,
        castOnCritEnabled: false,
        crimsonShatter: false,
        color,
        secondaryColor,
        range: aoeRadius,
        tags: def.tags,
        usable: compat.usable,
        unusableReason: compat.reason,
        requirementLabel: compat.requirementLabel,
        isToggleAura: true,
        rfBurnDps,
        rfSelfBurnPerSec,
        rfSpellDamageBonusPct,
      };
    }

    const baseMin = def.baseDamageMin * levelScale + (addedFlat + shieldArmorFlat) * 0.85;
    const baseMax = def.baseDamageMax * levelScale + (addedFlat + shieldArmorFlat) * 1.15;

    const minHit = Math.max(1, Math.round(baseMin * incMult * totalMore));
    const maxHit = Math.max(minHit + 1, Math.round(baseMax * incMult * totalMore));
    const avgBaseHit = (minHit + maxHit) / 2;

    // Critical Strike Math
    const baseCrit = def.baseCritChance + (localStats.flatCritChance || 0);
    const critChance = Math.min(95, Math.max(2, baseCrit * (1 + (localStats.critChance || 0) / 100)));
    const critMulti = Math.max(110, localStats.critMulti || 150);
    const critFactor = 1 + (critChance / 100) * (critMulti / 100 - 1);

    // Separate PoE Attack Speed vs Cast Speed Math (hybrid attackCastSpeed applies to both)
    let speedMore = 1;
    for (const m of localMoreSpd) speedMore *= Math.max(0.4, 1 + m / 100);
    for (const m of isSpell ? localMoreCastSpd : localMoreAtkSpd) {
      speedMore *= Math.max(0.4, 1 + m / 100);
    }
    const specificSpeedInc = isSpell ? localStats.castSpeed || 0 : localStats.attackSpeed || 0;
    const speedInc = Math.max(0.5, 1 + ((localStats.attackCastSpeed || 0) + specificSpeedInc) / 100);
    const castsPerSec = Math.min(9.5, (1 / def.baseCooldown) * speedInc * speedMore);

    // Mana Cost Math
    const reducedCostPct = Math.min(75, Math.max(0, localStats.reducedManaCost || 0));
    const manaCost =
      def.baseManaCost <= 0
        ? 0
        : Math.max(
            1,
            Math.round(def.baseManaCost * supportManaMult * (1 - reducedCostPct / 100))
          );

    const echoMult = 1 + doubleCastChance / 100;
    const projEffMult = projectiles > 1 ? 1 + (projectiles - 1) * 0.22 : 1;
    const avgHit = Math.round(avgBaseHit * critFactor);
    const dps = Math.round(avgHit * castsPerSec * echoMult * projEffMult);

    return {
      skillId,
      name: def.name,
      isSpell,
      damageType,
      avgHit,
      minHit,
      maxHit,
      dps,
      castsPerSec: Number(castsPerSec.toFixed(2)),
      manaCost,
      hasCooldown: Boolean(def.skillCooldown && def.skillCooldown > 0),
      critChance: Number(critChance.toFixed(1)),
      critMulti: Math.round(critMulti),
      aoeRadius,
      projectiles,
      pierce,
      chain,
      fork,
      projectileReturn: (localStats.projectileReturn || 0) > 0,
      explodeOnDeathPct,
      explodeColor,
      igniteChance: Math.min(100, Math.round((localStats.igniteChance || 0) + (damageType === 'fire' ? 15 : 0))),
      shockChance: Math.min(100, Math.round((localStats.shockChance || 0) + (damageType === 'lightning' ? 15 : 0))),
      chillChance: Math.min(100, Math.round((localStats.chillChance || 0) + (damageType === 'cold' ? 20 : 0))),
      bleedChance: Math.min(100, Math.round((localStats.bleedChance || 0) + (damageType === 'physical' ? 15 : 0))),
      ailmentEffect: Math.round(100 + (localStats.ailmentEffect || 0)),
      lifeLeechPct: Number((localStats.lifeLeechPct || 0).toFixed(1)),
      doubleCastChance,
      novaRingCast: (localStats.novaRingCast || 0) > 0,
      randomProjectileDirections: (localStats.randomProjectileDirections || 0) > 0,
      castOnCritEnabled: (localStats.castOnCritEnabled || 0) > 0,
      crimsonShatter: (localStats.crimsonShatter || 0) > 0,
      color,
      secondaryColor,
      range: def.range,
      tags: def.tags,
      usable: compat.usable,
      unusableReason: compat.reason,
      requirementLabel: compat.requirementLabel,
    };
  };

  const primarySkill = compileSkill(state.primarySkillId);
  const secondarySkill = compileSkill(state.secondarySkillId);

  const primaryEffDps = primarySkill.usable ? primarySkill.dps : 0;
  const secondaryEffDps = secondarySkill.usable
    ? secondarySkill.isToggleAura
      ? secondarySkill.dps
      : secondarySkill.dps * (primarySkill.castOnCritEnabled ? 0.65 : 0.35)
    : 0;

  return {
    origin: state.origin,
    level: state.level,
    maxLife,
    maxWard,
    maxEnergyShield,
    maxMana,
    manaRegen,
    manaLeechPct,
    attackSpeedInc,
    castSpeedInc,
    armor,
    evasion,
    damageReductionPct,
    fireRes,
    coldRes,
    lightningRes,
    chaosRes,
    lifeRegen: Math.max(0, Math.round(globalStats.lifeRegen || 0)),
    lifeLeechPct: Number((globalStats.lifeLeechPct || 0).toFixed(1)),
    moveSpeed: Math.max(70, Math.round(globalStats.moveSpeed || 100)),
    itemQuantity: Math.round(globalStats.itemQuantity || 0),
    itemRarity: Math.round(globalStats.itemRarity || 0),
    keystones,
    equippedWeaponClass,
    equippedOffhandClass,
    equippedWeaponName: equippedWeapon?.name,
    equippedOffhandName: equippedOffhand?.name,
    primarySkill,
    secondarySkill,
    totalEstimatedDps: Math.round(primaryEffDps + secondaryEffDps),
  };
}

export function addStatBags(a: StatBag, b: StatBag): StatBag {
  const res: StatBag = { ...a };
  addStats(res, b);
  return res;
}
