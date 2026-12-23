import {
  ActiveSkillDef,
  GearItem,
  OffhandClass,
  SkillId,
  SupportGemDef,
  SupportGemId,
  WeaponClass,
} from '../types';

export const WEAPON_CLASS_LABELS: Record<WeaponClass, string> = {
  sword: 'Sword',
  dagger: 'Dagger',
  sceptre: 'Sceptre',
  wand: 'Wand',
  bow: 'Bow',
  unarmed: 'Unarmed',
};

export const OFFHAND_CLASS_LABELS: Record<OffhandClass, string> = {
  shield: 'Shield',
  quiver: 'Quiver',
  focus: 'Focus',
  none: 'None',
};

export function getWeaponClass(weapon?: Pick<GearItem, 'slot' | 'baseName'> | null): WeaponClass {
  if (!weapon || weapon.slot !== 'weapon') return 'unarmed';
  const lower = weapon.baseName.toLowerCase();
  if (lower.includes('bow') || lower.includes('recurve')) return 'bow';
  if (lower.includes('wand')) return 'wand';
  if (lower.includes('dagger') || lower.includes('fang')) return 'dagger';
  if (lower.includes('sceptre') || lower.includes('rod') || lower.includes('mace')) return 'sceptre';
  return 'sword';
}

export function getOffhandClass(offhand?: Pick<GearItem, 'slot' | 'baseName'> | null): OffhandClass {
  if (!offhand || offhand.slot !== 'offhand') return 'none';
  const lower = offhand.baseName.toLowerCase();
  if (lower.includes('buckler') || lower.includes('shield') || lower.includes('aegis')) return 'shield';
  if (lower.includes('quiver')) return 'quiver';
  return 'focus';
}

function formatListOr(items: string[]): string {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, or ${items[items.length - 1]}`;
}

export function getSkillRequirementLabel(skill: ActiveSkillDef): string {
  const parts: string[] = [];
  if (skill.allowedWeapons && skill.allowedWeapons.length > 0) {
    parts.push(formatListOr(skill.allowedWeapons.map((w) => WEAPON_CLASS_LABELS[w])));
  }
  if (skill.requiredOffhand) {
    parts.push(`${OFFHAND_CLASS_LABELS[skill.requiredOffhand]} (Off-Hand)`);
  }
  if (parts.length === 0) return 'Any Weapon';
  return parts.join(' + ');
}

export function checkSkillWeaponCompatibility(
  skill: ActiveSkillDef,
  weapon?: Pick<GearItem, 'slot' | 'baseName'> | null,
  offhand?: Pick<GearItem, 'slot' | 'baseName'> | null
): { usable: boolean; reason?: string; requirementLabel: string } {
  const requirementLabel = getSkillRequirementLabel(skill);
  const wClass = getWeaponClass(weapon);
  const oClass = getOffhandClass(offhand);

  if (skill.allowedWeapons && skill.allowedWeapons.length > 0) {
    if (wClass === 'unarmed' || !skill.allowedWeapons.includes(wClass)) {
      const reqStr = formatListOr(skill.allowedWeapons.map((w) => WEAPON_CLASS_LABELS[w]));
      const eqStr = wClass === 'unarmed' ? 'Unarmed' : WEAPON_CLASS_LABELS[wClass];
      return {
        usable: false,
        reason: `Requires ${reqStr} (equipped: ${eqStr})`,
        requirementLabel,
      };
    }
  }

  if (skill.requiredOffhand && oClass !== skill.requiredOffhand) {
    const reqOff = OFFHAND_CLASS_LABELS[skill.requiredOffhand];
    const eqOff = oClass === 'none' ? 'Empty Off-Hand' : OFFHAND_CLASS_LABELS[oClass];
    return {
      usable: false,
      reason: `Requires ${reqOff} in Off-Hand (equipped: ${eqOff})`,
      requirementLabel,
    };
  }

  return { usable: true, requirementLabel };
}

export const SUPPORT_GEMS: Record<SupportGemId, SupportGemDef> = {
  gmp: {
    id: 'gmp',
    name: 'Greater Multiple Projectiles',
    color: 'viridian',
    shortCode: 'GMP',
    description: '+4 Additional Projectiles fired in a wide fan; 18% less projectile damage.',
    compatibleTags: ['projectile'],
    manaMultiplier: 1.4,
    stats: { extraProjectiles: 4, moreDamage: -18 },
    visualEffect: 'Fans projectiles into a sweeping 5+ volley arc.',
  },
  chain: {
    id: 'chain',
    name: 'Chain Support',
    color: 'viridian',
    shortCode: 'CHN',
    description: 'Projectiles & strikes chain +2 additional times between nearby foes; 12% more damage per remaining chain feel.',
    compatibleTags: ['projectile', 'lightning', 'strike'],
    manaMultiplier: 1.35,
    stats: { chainCount: 2, moreDamage: -8 },
    visualEffect: 'Arcs crackling bolts across clustered enemies.',
  },
  fork: {
    id: 'fork',
    name: 'Fork Support',
    color: 'viridian',
    shortCode: 'FRK',
    description: 'Projectiles split into 2 angled sub-projectiles on first hit; +12% projectile damage.',
    compatibleTags: ['projectile'],
    manaMultiplier: 1.25,
    stats: { forkCount: 1, incProjectile: 12 },
    visualEffect: 'Splits projectiles into dual branching shards on impact.',
  },
  pierce: {
    id: 'pierce',
    name: 'Pierce Support',
    color: 'viridian',
    shortCode: 'PRC',
    description: 'Projectiles pierce +3 enemies and deal 16% more projectile damage.',
    compatibleTags: ['projectile'],
    manaMultiplier: 1.2,
    stats: { pierceCount: 3, moreDamage: 16 },
    visualEffect: 'Drives streaks straight through dense monster packs.',
  },
  inc_aoe: {
    id: 'inc_aoe',
    name: 'Increased Area of Effect',
    color: 'sapphire',
    shortCode: 'AOE',
    description: '+45% Increased Area of Effect radius and +18% Area Damage.',
    compatibleTags: ['aoe', 'melee', 'spell'],
    manaMultiplier: 1.25,
    stats: { aoeRadius: 45, incAoeDamage: 18 },
    visualEffect: 'Visibly expands cleave waves, novas, and orbital craters.',
  },
  conc_effect: {
    id: 'conc_effect',
    name: 'Concentrated Effect',
    color: 'sapphire',
    shortCode: 'CNC',
    description: '42% More Area Damage, but 25% less Area of Effect radius.',
    compatibleTags: ['aoe', 'melee', 'spell'],
    manaMultiplier: 1.35,
    stats: { moreDamage: 42, moreAoeRadius: -25 },
    visualEffect: 'Compacts explosions into dense, searing boss-melting blasts.',
  },
  multistrike: {
    id: 'multistrike',
    name: 'Multistrike Support',
    color: 'crimson',
    shortCode: 'MST',
    description: '32% More Attack Speed and 45% chance to unleash an instant echo strike.',
    compatibleTags: ['melee', 'bow', 'wand', 'shield', 'strike'],
    manaMultiplier: 1.4,
    stats: { moreAttackSpeed: 32, doubleCastChance: 45, moreDamage: -10 },
    visualEffect: 'Rapid double-cadence swings and flurry streaks.',
  },
  spell_echo: {
    id: 'spell_echo',
    name: 'Spell Echo Support',
    color: 'sapphire',
    shortCode: 'ECH',
    description: '34% More Cast Speed and 50% chance to repeat spell casts instantly.',
    compatibleTags: ['spell'],
    manaMultiplier: 1.4,
    stats: { moreCastSpeed: 34, doubleCastChance: 50, moreDamage: -10 },
    visualEffect: 'Casts echo with an immediate secondary pulse.',
  },
  cast_on_crit: {
    id: 'cast_on_crit',
    name: 'Cast on Critical Strike',
    color: 'viridian',
    shortCode: 'CoC',
    description: 'Critical hits automatically trigger your Secondary Skill at the target; +2.5% base crit chance.',
    manaMultiplier: 1.35,
    stats: { castOnCritEnabled: 1, flatCritChance: 2.5 },
    visualEffect: 'Unleashes explosive secondary skill procs on critical hits.',
  },
  combustion: {
    id: 'combustion',
    name: 'Combustion Support',
    color: 'sapphire',
    shortCode: 'CMB',
    description: '+35% Ignite Chance, 22% More Fire Damage, and +25% Ailment Effect.',
    compatibleTags: ['fire', 'spell', 'melee', 'projectile'],
    manaMultiplier: 1.25,
    stats: { igniteChance: 35, moreDamage: 22, ailmentEffect: 25 },
    visualEffect: 'Scorches foes with trailing fire embers and molten burn.',
  },
  hypothermia: {
    id: 'hypothermia',
    name: 'Hypothermia Support',
    color: 'viridian',
    shortCode: 'HYP',
    description: '+35% Chill & Freeze Chance and 26% More Damage against chilled targets.',
    manaMultiplier: 1.25,
    stats: { chillChance: 35, moreDamage: 26 },
    visualEffect: 'Encases targets in pale frost shards and slow halos.',
  },
  shocking_strikes: {
    id: 'shocking_strikes',
    name: 'Overcharge Shock',
    color: 'sapphire',
    shortCode: 'SHK',
    description: '+40% Shock Chance, +40% Ailment Effect, and +1 Chain on shocked packs.',
    manaMultiplier: 1.25,
    stats: { shockChance: 40, ailmentEffect: 40, chainCount: 1 },
    visualEffect: 'Surges electric arcs that amplify all incoming hits.',
  },
  brutality: {
    id: 'brutality',
    name: 'Brutality Support',
    color: 'crimson',
    shortCode: 'BRT',
    description: '38% More Physical Damage and +35% Bleed Chance.',
    compatibleTags: ['physical', 'melee', 'bow', 'projectile'],
    manaMultiplier: 1.3,
    stats: { moreDamage: 38, bleedChance: 35 },
    visualEffect: 'Heavy crimson impact slashes with arterial bleed trails.',
  },
  elemental_focus: {
    id: 'elemental_focus',
    name: 'Elemental Focus',
    color: 'sapphire',
    shortCode: 'ELF',
    description: '36% More Elemental Damage and +18% Critical Strike Multiplier.',
    compatibleTags: ['fire', 'cold', 'lightning'],
    manaMultiplier: 1.3,
    stats: { moreDamage: 36, critMulti: 18 },
    visualEffect: 'Intensifies elemental glow and pure hit luminance.',
  },
  herald_of_ash: {
    id: 'herald_of_ash',
    name: 'Ashen Detonation',
    color: 'crimson',
    shortCode: 'ASH',
    description: 'Slain enemies explode for 14% of their Max Life in a blazing AoE shockwave; +15% Area Radius.',
    manaMultiplier: 1.3,
    stats: { explodeOnDeathPct: 14, aoeRadius: 15, incFire: 20 },
    visualEffect: 'Chain-detonates packs in fiery golden-crimson shockwaves.',
  },
  critical_damage: {
    id: 'critical_damage',
    name: 'Increased Critical Damage',
    color: 'sapphire',
    shortCode: 'CRD',
    description: '+95% Critical Strike Multiplier and +1.5% Base Critical Strike Chance.',
    manaMultiplier: 1.25,
    stats: { critMulti: 95, flatCritChance: 1.5 },
    visualEffect: 'Triggers dramatic golden-crimson shock bursts on crits.',
  },
  life_leech: {
    id: 'life_leech',
    name: 'Sanguine Leech',
    color: 'crimson',
    shortCode: 'LCH',
    description: 'Leech 3.5% of hit damage as Life and gain 14% More Damage while above 75% Life.',
    manaMultiplier: 1.15,
    stats: { lifeLeechPct: 3.5, moreDamage: 14 },
    visualEffect: 'Draws glowing crimson siphons from enemies back to the exile.',
  },
  swift_affliction: {
    id: 'swift_affliction',
    name: 'Swift Affliction',
    color: 'viridian',
    shortCode: 'SWF',
    description: '24% More Damage, +20% Attack Speed, +20% Cast Speed, and +30% Ailment Effect.',
    manaMultiplier: 1.25,
    stats: { moreDamage: 24, attackSpeed: 20, castSpeed: 20, ailmentEffect: 30 },
    visualEffect: 'Accelerates attack & cast cadence and burns through ailments rapidly.',
  },
};

export const SUPPORT_GEM_LIST: SupportGemDef[] = Object.values(SUPPORT_GEMS);

export const ACTIVE_SKILLS: Record<SkillId, ActiveSkillDef> = {
  cinder_cleave: {
    id: 'cinder_cleave',
    name: 'Cinder Cleave',
    subtitle: 'Molten Sweeping Arc',
    description: 'Sweeps a blazing crescent of abyssal fire and steel that cleaves entire packs and erupts into molten waves.',
    tags: ['melee', 'aoe', 'fire', 'physical', 'strike'],
    allowedWeapons: ['sword', 'sceptre'],
    baseDamageType: 'fire',
    baseDamageMin: 22,
    baseDamageMax: 36,
    baseCooldown: 0.68,
    baseManaCost: 7,
    baseCritChance: 7.5,
    baseAoeRadius: 96,
    baseProjectiles: 0,
    range: 115,
    color: '#F59E0B',
    secondaryColor: '#DC2626',
    tree: [
      { id: 'cc_root', name: 'Ember Sweep', description: 'Root of Cinder Cleave. +15% Cleave Area & +10% Fire Damage.', x: 50, y: 50, maxRank: 1, connections: ['cc_n1', 'cc_e1', 'cc_s1', 'cc_w1'], isStart: true, statsPerRank: { aoeRadius: 15, incFire: 10 } },
      // North branch: Massive AoE & Nova Ring
      { id: 'cc_n1', name: 'Sweeping Reach', description: '+16% Area of Effect Radius per rank.', x: 50, y: 32, maxRank: 3, connections: ['cc_root', 'cc_n2', 'cc_ne'], statsPerRank: { aoeRadius: 16, incAoeDamage: 10 } },
      { id: 'cc_n2', name: 'Cataclysmic Arc', description: 'Cleave sweeps a full 360-degree molten ring around the exile; +25% More Area Damage.', x: 50, y: 14, maxRank: 1, connections: ['cc_n1', 'cc_nw'], isKeystone: true, statsPerRank: { novaRingCast: 1, moreDamage: 25, aoeRadius: 20 } },
      { id: 'cc_nw', name: 'Ashen Aftershock', description: 'Slain enemies detonate for +8% Max Life as Fire per rank.', x: 26, y: 20, maxRank: 2, connections: ['cc_n2', 'cc_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 8, incFire: 16 } },
      // East branch: Magma Projectiles
      { id: 'cc_e1', name: 'Shattered Slag', description: 'Cleave launches +1 molten projectile per rank.', x: 70, y: 50, maxRank: 2, connections: ['cc_root', 'cc_e2', 'cc_ne'], statsPerRank: { extraProjectiles: 1, incFire: 12 } },
      { id: 'cc_ne', name: 'Pyroclast Fan', description: 'Molten waves pierce +2 targets and gain +25% Projectile Damage.', x: 74, y: 26, maxRank: 2, connections: ['cc_n1', 'cc_e1', 'cc_e2'], isNotable: true, statsPerRank: { pierceCount: 2, incProjectile: 25 } },
      { id: 'cc_e2', name: 'Volcanic Cascade', description: '+2 Additional Molten Waves and +1 Fork on impact; 18% More Damage.', x: 88, y: 44, maxRank: 1, connections: ['cc_e1', 'cc_ne', 'cc_se'], isKeystone: true, statsPerRank: { extraProjectiles: 2, forkCount: 1, moreDamage: 18 } },
      // South branch: Crit & Ignite Execution
      { id: 'cc_s1', name: 'Tempered Edge', description: '+2% Base Crit Chance and +22% Crit Multiplier per rank.', x: 50, y: 68, maxRank: 3, connections: ['cc_root', 'cc_s2', 'cc_se'], statsPerRank: { flatCritChance: 2, critMulti: 22 } },
      { id: 'cc_se', name: 'Wildfire Brand', description: '+25% Ignite Chance and +25% Ailment Effect per rank.', x: 74, y: 74, maxRank: 2, connections: ['cc_s1', 'cc_e2'], statsPerRank: { igniteChance: 25, ailmentEffect: 25 } },
      { id: 'cc_s2', name: 'Pyre Executioner', description: '35% More Damage against ignited foes; +10% Explode on Death.', x: 50, y: 86, maxRank: 1, connections: ['cc_s1', 'cc_sw'], isKeystone: true, statsPerRank: { moreDamage: 35, explodeOnDeathPct: 10, igniteChance: 30 } },
      // West branch: Speed, Leech & Void Conversion
      { id: 'cc_w1', name: 'Relentless Momentum', description: '+14% Attack Speed and +1.5% Life Leech per rank.', x: 30, y: 50, maxRank: 3, connections: ['cc_root', 'cc_w2', 'cc_nw', 'cc_sw'], statsPerRank: { attackSpeed: 14, lifeLeechPct: 1.5 } },
      { id: 'cc_sw', name: 'Bloodforged Steel', description: '+18% Double-Strike Echo Chance and +12% More Attack Speed.', x: 26, y: 76, maxRank: 2, connections: ['cc_w1', 'cc_s2'], isNotable: true, statsPerRank: { doubleCastChance: 18, moreAttackSpeed: 12 } },
      { id: 'cc_w2', name: 'Abyssal Eclipse', description: 'Converts 100% Fire Damage to Chaos void flames; +32% More Chaos Damage & +15% Area.', x: 12, y: 48, maxRank: 1, connections: ['cc_w1'], isKeystone: true, statsPerRank: { fireToChaosPct: 100, moreDamage: 32, aoeRadius: 15 } },
    ],
  },

  tempest_lance: {
    id: 'tempest_lance',
    name: 'Tempest Lance',
    subtitle: 'Chaining Storm Spear',
    description: 'Hurls high-velocity spears of white-gold lightning that pierce packs and arc violent chains across enemies.',
    tags: ['spell', 'projectile', 'lightning'],
    baseDamageType: 'lightning',
    baseDamageMin: 16,
    baseDamageMax: 44,
    baseCooldown: 0.56,
    baseManaCost: 10,
    baseCritChance: 8.5,
    baseAoeRadius: 48,
    baseProjectiles: 1,
    range: 340,
    color: '#60A5FA',
    secondaryColor: '#E0F2FE',
    tree: [
      { id: 'tl_root', name: 'Storm Conduit', description: 'Root of Tempest Lance. +1 Chain and +15% Lightning Damage.', x: 50, y: 50, maxRank: 1, connections: ['tl_n1', 'tl_e1', 'tl_s1', 'tl_w1'], isStart: true, statsPerRank: { chainCount: 1, incLightning: 15 } },
      // North: Chain Mania
      { id: 'tl_n1', name: 'Arcing Relay', description: '+1 Additional Chain and +12% Lightning Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['tl_root', 'tl_n2', 'tl_ne'], statsPerRank: { chainCount: 1, incLightning: 12 } },
      { id: 'tl_n2', name: 'Fulminating Web', description: '+2 Additional Chains and slain shocked enemies explode for 12% Life as Lightning.', x: 50, y: 13, maxRank: 1, connections: ['tl_n1', 'tl_nw'], isKeystone: true, statsPerRank: { chainCount: 2, explodeOnDeathPct: 12, shockChance: 35 } },
      { id: 'tl_nw', name: 'Static Overload', description: '+25% Shock Chance and +30% Ailment Effect per rank.', x: 25, y: 22, maxRank: 2, connections: ['tl_n2', 'tl_w1'], isNotable: true, statsPerRank: { shockChance: 25, ailmentEffect: 30 } },
      // East: Volley & Fork
      { id: 'tl_e1', name: 'Split Current', description: '+1 Additional Projectile per rank.', x: 70, y: 50, maxRank: 2, connections: ['tl_root', 'tl_e2', 'tl_ne'], statsPerRank: { extraProjectiles: 1, incProjectile: 12 } },
      { id: 'tl_ne', name: 'Bifurcated Bolt', description: 'Lances Fork +1 time on impact and gain +14% Cast Speed.', x: 75, y: 26, maxRank: 2, connections: ['tl_n1', 'tl_e1', 'tl_e2'], isNotable: true, statsPerRank: { forkCount: 1, castSpeed: 14 } },
      { id: 'tl_e2', name: 'Stormfront Nova', description: 'Fires +4 Lances in a radial storm burst; +18% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['tl_e1', 'tl_ne', 'tl_se'], isKeystone: true, statsPerRank: { extraProjectiles: 4, novaRingCast: 1, moreDamage: 18 } },
      // South: Pierce & Return
      { id: 'tl_s1', name: 'Railgun Velocity', description: '+2 Pierce and +18% Projectile Damage per rank.', x: 50, y: 69, maxRank: 3, connections: ['tl_root', 'tl_s2', 'tl_se'], statsPerRank: { pierceCount: 2, incProjectile: 18 } },
      { id: 'tl_se', name: 'Magnetic Recall', description: 'Tempest Lances return back to the exile after reaching max range; +15% More Damage.', x: 74, y: 74, maxRank: 1, connections: ['tl_s1', 'tl_e2'], isNotable: true, statsPerRank: { projectileReturn: 1, moreDamage: 15 } },
      { id: 'tl_s2', name: 'Superconductor', description: '38% More Lightning Damage and +3% Base Crit Chance.', x: 50, y: 87, maxRank: 1, connections: ['tl_s1', 'tl_sw'], isKeystone: true, statsPerRank: { moreDamage: 38, flatCritChance: 3 } },
      // West: Cast Speed & Echo
      { id: 'tl_w1', name: 'Galvanic Haste', description: '+16% Cast Speed and +18% Crit Multiplier per rank.', x: 30, y: 50, maxRank: 3, connections: ['tl_root', 'tl_w2', 'tl_nw', 'tl_sw'], statsPerRank: { castSpeed: 16, critMulti: 18 } },
      { id: 'tl_sw', name: 'Thunderclap Echo', description: '+22% Double-Cast Echo Chance and +15% Crit Chance per rank.', x: 25, y: 75, maxRank: 2, connections: ['tl_w1', 'tl_s2'], isNotable: true, statsPerRank: { doubleCastChance: 22, critChance: 35 } },
      { id: 'tl_w2', name: 'Eye of the Maelstrom', description: 'Critical hits automatically trigger your Secondary Skill; +20% More Cast Speed.', x: 12, y: 50, maxRank: 1, connections: ['tl_w1'], isKeystone: true, statsPerRank: { castOnCritEnabled: 1, moreCastSpeed: 20 } },
    ],
  },

  rift_nova: {
    id: 'rift_nova',
    name: 'Rift Nova',
    subtitle: 'Glacial Shatter Pulse',
    description: 'Detonates an expanding ring of abyssal frost around the exile, freezing packs and shattering corpses into cascading bursts.',
    tags: ['spell', 'aoe', 'cold'],
    baseDamageType: 'cold',
    baseDamageMin: 24,
    baseDamageMax: 38,
    baseCooldown: 0.72,
    baseManaCost: 12,
    baseCritChance: 8.0,
    baseAoeRadius: 125,
    baseProjectiles: 0,
    range: 175,
    color: '#38BDF8',
    secondaryColor: '#A855F7',
    tree: [
      { id: 'rn_root', name: 'Glacial Pulse', description: 'Root of Rift Nova. +18% Nova Radius & +25% Chill Chance.', x: 50, y: 50, maxRank: 1, connections: ['rn_n1', 'rn_e1', 'rn_s1', 'rn_w1'], isStart: true, statsPerRank: { aoeRadius: 18, chillChance: 25 } },
      { id: 'rn_n1', name: 'Expanding Horizon', description: '+20% Area of Effect Radius per rank.', x: 50, y: 31, maxRank: 3, connections: ['rn_root', 'rn_n2', 'rn_ne'], statsPerRank: { aoeRadius: 20, incAoeDamage: 12 } },
      { id: 'rn_n2', name: 'Event Horizon', description: '+35% More Area Radius and 28% More Cold Damage.', x: 50, y: 13, maxRank: 1, connections: ['rn_n1', 'rn_nw'], isKeystone: true, statsPerRank: { moreAoeRadius: 35, moreDamage: 28 } },
      { id: 'rn_nw', name: 'Hoarfrost Shatter', description: 'Frozen foes shatter on death for +10% Max Life in Cold AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['rn_n2', 'rn_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 10, crimsonShatter: 1 } },
      { id: 'rn_e1', name: 'Ice Lance Shards', description: 'Nova fires +2 radiating frost shards per rank.', x: 70, y: 50, maxRank: 2, connections: ['rn_root', 'rn_e2', 'rn_ne'], statsPerRank: { extraProjectiles: 2, incCold: 14 } },
      { id: 'rn_ne', name: 'Splintering Prism', description: 'Frost shards pierce +2 and fork +1.', x: 75, y: 26, maxRank: 2, connections: ['rn_n1', 'rn_e1', 'rn_e2'], isNotable: true, statsPerRank: { pierceCount: 2, forkCount: 1 } },
      { id: 'rn_e2', name: 'Crystalline Barrage', description: '+4 Radiating Shards that Chain +1 time; +20% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['rn_e1', 'rn_ne', 'rn_se'], isKeystone: true, statsPerRank: { extraProjectiles: 4, chainCount: 1, moreDamage: 20 } },
      { id: 'rn_s1', name: 'Brittle Fracture', description: '+2.5% Base Crit Chance and +25% Crit Multi per rank.', x: 50, y: 69, maxRank: 3, connections: ['rn_root', 'rn_s2', 'rn_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 25 } },
      { id: 'rn_se', name: 'Absolute Zero', description: '+30% Chill Chance and +30% Ailment Effect per rank.', x: 74, y: 74, maxRank: 2, connections: ['rn_s1', 'rn_e2'], statsPerRank: { chillChance: 30, ailmentEffect: 30 } },
      { id: 'rn_s2', name: 'Permafrost Singularity', description: '40% More Cold Damage and +15% Shatter Explosion.', x: 50, y: 87, maxRank: 1, connections: ['rn_s1', 'rn_sw'], isKeystone: true, statsPerRank: { moreDamage: 40, explodeOnDeathPct: 15 } },
      { id: 'rn_w1', name: 'Harmonic Resonance', description: '+15% Cast Speed and +20% Double-Cast Echo Chance per rank.', x: 30, y: 50, maxRank: 3, connections: ['rn_root', 'rn_w2', 'rn_nw', 'rn_sw'], statsPerRank: { castSpeed: 15, doubleCastChance: 20 } },
      { id: 'rn_sw', name: 'Aegis of Rime', description: '+35 Max Energy Shield and +2% Life Leech per rank.', x: 25, y: 75, maxRank: 2, connections: ['rn_w1', 'rn_s2'], isNotable: true, statsPerRank: { maxWard: 35, lifeLeechPct: 2 } },
      { id: 'rn_w2', name: 'Astral Reverberation', description: 'Rift Nova triggers a double shockwave (+50% Echo) and +22% More Cast Speed.', x: 12, y: 50, maxRank: 1, connections: ['rn_w1'], isKeystone: true, statsPerRank: { doubleCastChance: 50, moreCastSpeed: 22 } },
    ],
  },

  sanguine_blades: {
    id: 'sanguine_blades',
    name: 'Sanguine Blades',
    subtitle: 'Crimson Volley Daggers',
    description: 'Conjures fan volleys of razor-sharp blood knives that pierce, bleed, return to the caster, and shred packs at blistering speed.',
    tags: ['spell', 'projectile', 'physical', 'chaos'],
    baseDamageType: 'physical',
    baseDamageMin: 15,
    baseDamageMax: 27,
    baseCooldown: 0.44,
    baseManaCost: 9,
    baseCritChance: 9.5,
    baseAoeRadius: 44,
    baseProjectiles: 3,
    range: 290,
    color: '#EF4444',
    secondaryColor: '#FCA5A5',
    tree: [
      { id: 'sb_root', name: 'Crimson Fan', description: 'Root of Sanguine Blades. +1 Blade & +25% Bleed Chance.', x: 50, y: 50, maxRank: 1, connections: ['sb_n1', 'sb_e1', 'sb_s1', 'sb_w1'], isStart: true, statsPerRank: { extraProjectiles: 1, bleedChance: 25 } },
      { id: 'sb_n1', name: 'Fan of Knives', description: '+1 Additional Blade and +12% Projectile Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['sb_root', 'sb_n2', 'sb_ne'], statsPerRank: { extraProjectiles: 1, incProjectile: 12 } },
      { id: 'sb_n2', name: 'Blade Vortex Ring', description: 'Fires Blades in a full 360-degree lethal spiral; +3 Blades & 16% More Damage.', x: 50, y: 13, maxRank: 1, connections: ['sb_n1', 'sb_nw'], isKeystone: true, statsPerRank: { novaRingCast: 1, extraProjectiles: 3, moreDamage: 16 } },
      { id: 'sb_nw', name: 'Hemoglobin Burst', description: 'Bleeding foes explode for +9% Max Life in Crimson AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['sb_n2', 'sb_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 9, bleedChance: 25 } },
      { id: 'sb_e1', name: 'Serrated Ricochet', description: '+1 Chain and +1 Pierce per rank.', x: 70, y: 50, maxRank: 2, connections: ['sb_root', 'sb_e2', 'sb_ne'], statsPerRank: { chainCount: 1, pierceCount: 1 } },
      { id: 'sb_ne', name: 'Splintered Steel', description: 'Blades Fork +1 time on impact and gain +18% Crit Multiplier.', x: 75, y: 26, maxRank: 2, connections: ['sb_n1', 'sb_e1', 'sb_e2'], isNotable: true, statsPerRank: { forkCount: 1, critMulti: 18 } },
      { id: 'sb_e2', name: 'Returning Reapers', description: 'All Sanguine Blades curve back to the exile, hitting packs twice; 26% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['sb_e1', 'sb_ne', 'sb_se'], isKeystone: true, statsPerRank: { projectileReturn: 1, moreDamage: 26 } },
      { id: 'sb_s1', name: 'Assassin Precision', description: '+2.5% Base Crit Chance and +24% Crit Multi per rank.', x: 50, y: 69, maxRank: 3, connections: ['sb_root', 'sb_s2', 'sb_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 24 } },
      { id: 'sb_se', name: 'Trigger Dance', description: 'Critical hits trigger your Secondary Skill; +12% Cast Speed.', x: 74, y: 74, maxRank: 1, connections: ['sb_s1', 'sb_e2'], isNotable: true, statsPerRank: { castOnCritEnabled: 1, castSpeed: 12 } },
      { id: 'sb_s2', name: 'Executioner Heart', description: '36% More Damage and +50% Crit Multiplier.', x: 50, y: 87, maxRank: 1, connections: ['sb_s1', 'sb_sw'], isKeystone: true, statsPerRank: { moreDamage: 36, critMulti: 50 } },
      { id: 'sb_w1', name: 'Vampiric Tempo', description: '+16% Cast Speed and +1.8% Life Leech per rank.', x: 30, y: 50, maxRank: 3, connections: ['sb_root', 'sb_w2', 'sb_nw', 'sb_sw'], statsPerRank: { castSpeed: 16, lifeLeechPct: 1.8 } },
      { id: 'sb_sw', name: 'Arterial Torrent', description: '+25% Bleed Chance and +30% Ailment Effect per rank.', x: 25, y: 75, maxRank: 2, connections: ['sb_w1', 'sb_s2'], isNotable: true, statsPerRank: { bleedChance: 25, ailmentEffect: 30 } },
      { id: 'sb_w2', name: 'Crimson Flurry', description: '+28% More Cast Speed and 40% Double-Cast Echo Chance.', x: 12, y: 50, maxRank: 1, connections: ['sb_w1'], isKeystone: true, statsPerRank: { moreCastSpeed: 28, doubleCastChance: 40 } },
    ],
  },

  solar_judgement: {
    id: 'solar_judgement',
    name: 'Solar Judgement',
    subtitle: 'Abyssal Orbital Pillar',
    description: 'Calls down a towering column of gilded solar fire upon enemy packs, shattering armor and scorching the stone below.',
    tags: ['spell', 'aoe', 'fire'],
    baseDamageType: 'fire',
    baseDamageMin: 36,
    baseDamageMax: 58,
    baseCooldown: 0.85,
    baseManaCost: 14,
    baseCritChance: 9.0,
    baseAoeRadius: 112,
    baseProjectiles: 0,
    range: 310,
    color: '#FBBF24',
    secondaryColor: '#F97316',
    tree: [
      { id: 'sj_root', name: 'Radiant Pillar', description: 'Root of Solar Judgement. +15% Area & +20% Fire Damage.', x: 50, y: 50, maxRank: 1, connections: ['sj_n1', 'sj_e1', 'sj_s1', 'sj_w1'], isStart: true, statsPerRank: { aoeRadius: 15, incFire: 20 } },
      { id: 'sj_n1', name: 'Cathedral Sunbeam', description: '+22% Area of Effect Radius per rank.', x: 50, y: 31, maxRank: 3, connections: ['sj_root', 'sj_n2', 'sj_ne'], statsPerRank: { aoeRadius: 22, incAoeDamage: 14 } },
      { id: 'sj_n2', name: 'Supernova Descent', description: '+40% More Area Radius and 30% More Damage.', x: 50, y: 13, maxRank: 1, connections: ['sj_n1', 'sj_nw'], isKeystone: true, statsPerRank: { moreAoeRadius: 40, moreDamage: 30 } },
      { id: 'sj_nw', name: 'Crematorium', description: 'Slain enemies explode for +12% Max Life as Solar Fire per rank.', x: 24, y: 22, maxRank: 2, connections: ['sj_n2', 'sj_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 12, igniteChance: 25 } },
      { id: 'sj_e1', name: 'Solar Flares', description: 'Impact erupts +2 fiery projectiles per rank.', x: 70, y: 50, maxRank: 2, connections: ['sj_root', 'sj_e2', 'sj_ne'], statsPerRank: { extraProjectiles: 2, incFire: 15 } },
      { id: 'sj_ne', name: 'Chaining Corona', description: 'Solar flares Chain +1 and Pierce +2.', x: 75, y: 26, maxRank: 2, connections: ['sj_n1', 'sj_e1', 'sj_e2'], isNotable: true, statsPerRank: { chainCount: 1, pierceCount: 2 } },
      { id: 'sj_e2', name: 'Twin Judgement', description: '55% Chance to drop a second Solar Pillar immediately; +20% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['sj_e1', 'sj_ne', 'sj_se'], isKeystone: true, statsPerRank: { doubleCastChance: 55, moreDamage: 20 } },
      { id: 'sj_s1', name: 'Blinding Radiance', description: '+2.5% Base Crit Chance and +30% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['sj_root', 'sj_s2', 'sj_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 30 } },
      { id: 'sj_se', name: 'Searing Consecration', description: '+25% Ignite Chance & +10 Life Regen per rank.', x: 74, y: 74, maxRank: 2, connections: ['sj_s1', 'sj_e2'], statsPerRank: { igniteChance: 25, lifeRegen: 10 } },
      { id: 'sj_s2', name: 'Gilded Wrath', description: '44% More Fire Damage and +60% Crit Multiplier.', x: 50, y: 87, maxRank: 1, connections: ['sj_s1', 'sj_sw'], isKeystone: true, statsPerRank: { moreDamage: 44, critMulti: 60 } },
      { id: 'sj_w1', name: 'Zealous Cadence', description: '+16% Cast Speed per rank.', x: 30, y: 50, maxRank: 3, connections: ['sj_root', 'sj_w2', 'sj_nw', 'sj_sw'], statsPerRank: { castSpeed: 16, incSpell: 12 } },
      { id: 'sj_sw', name: 'Aegis of Dawn', description: '+45 Max Energy Shield and +2% Life Leech per rank.', x: 25, y: 75, maxRank: 2, connections: ['sj_w1', 'sj_s2'], isNotable: true, statsPerRank: { maxWard: 45, lifeLeechPct: 2 } },
      { id: 'sj_w2', name: 'Black Sun Heresy', description: 'Converts 100% Fire Damage to Void Chaos; +35% More Damage & +20% More Cast Speed.', x: 12, y: 50, maxRank: 1, connections: ['sj_w1'], isKeystone: true, statsPerRank: { fireToChaosPct: 100, moreDamage: 35, moreCastSpeed: 20 } },
    ],
  },

  gale_barrage: {
    id: 'gale_barrage',
    name: 'Gale Barrage',
    subtitle: 'Ricocheting Bow Volley',
    description: 'Looses rapid-fire obsidian arrows infused with biting cold that pierce, fork, and chain-ricochet through entire chambers.',
    tags: ['bow', 'projectile', 'physical', 'cold'],
    allowedWeapons: ['bow'],
    baseDamageType: 'cold',
    baseDamageMin: 17,
    baseDamageMax: 29,
    baseCooldown: 0.46,
    baseManaCost: 8,
    baseCritChance: 9.0,
    baseAoeRadius: 42,
    baseProjectiles: 2,
    range: 360,
    color: '#34D399',
    secondaryColor: '#67E8F9',
    tree: [
      { id: 'gb_root', name: 'Featherweight Draw', description: 'Root of Gale Barrage. +1 Arrow & +14% Attack Speed.', x: 50, y: 50, maxRank: 1, connections: ['gb_n1', 'gb_e1', 'gb_s1', 'gb_w1'], isStart: true, statsPerRank: { extraProjectiles: 1, attackSpeed: 14 } },
      { id: 'gb_n1', name: 'Quiver of Gales', description: '+1 Additional Arrow per rank.', x: 50, y: 31, maxRank: 3, connections: ['gb_root', 'gb_n2', 'gb_ne'], statsPerRank: { extraProjectiles: 1, incProjectile: 12 } },
      { id: 'gb_n2', name: 'Arrow Storm', description: '+3 Additional Arrows and +25% More Attack Speed.', x: 50, y: 13, maxRank: 1, connections: ['gb_n1', 'gb_nw'], isKeystone: true, statsPerRank: { extraProjectiles: 3, moreAttackSpeed: 25 } },
      { id: 'gb_nw', name: 'Frostbite Burst', description: 'Slain chilled enemies shatter for +9% Max Life per rank.', x: 24, y: 22, maxRank: 2, connections: ['gb_n2', 'gb_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 9, chillChance: 25 } },
      { id: 'gb_e1', name: 'Ricochet Fletching', description: '+1 Chain and +1 Fork per rank.', x: 70, y: 50, maxRank: 2, connections: ['gb_root', 'gb_e2', 'gb_ne'], statsPerRank: { chainCount: 1, forkCount: 1 } },
      { id: 'gb_ne', name: 'Windpiercer', description: '+2 Pierce and +18% Projectile Damage per rank.', x: 75, y: 26, maxRank: 2, connections: ['gb_n1', 'gb_e1', 'gb_e2'], isNotable: true, statsPerRank: { pierceCount: 2, incProjectile: 18 } },
      { id: 'gb_e2', name: 'Zephyr Boomerang', description: 'Arrows return back through enemies and Chain +1 additional time; 22% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['gb_e1', 'gb_ne', 'gb_se'], isKeystone: true, statsPerRank: { projectileReturn: 1, chainCount: 1, moreDamage: 22 } },
      { id: 'gb_s1', name: 'Deadeye Sight', description: '+2.5% Base Crit Chance and +26% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['gb_root', 'gb_s2', 'gb_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 26 } },
      { id: 'gb_se', name: 'Sniper Trigger', description: 'Critical hits automatically trigger your Secondary Skill.', x: 74, y: 74, maxRank: 1, connections: ['gb_s1', 'gb_e2'], isNotable: true, statsPerRank: { castOnCritEnabled: 1, critChance: 30 } },
      { id: 'gb_s2', name: 'Heartseeker Volley', description: '38% More Projectile Damage and +45% Crit Multi.', x: 50, y: 87, maxRank: 1, connections: ['gb_s1', 'gb_sw'], isKeystone: true, statsPerRank: { moreDamage: 38, critMulti: 45 } },
      { id: 'gb_w1', name: 'Tailwind Stride', description: '+16% Attack Speed and +10% Move Speed per rank.', x: 30, y: 50, maxRank: 3, connections: ['gb_root', 'gb_w2', 'gb_nw', 'gb_sw'], statsPerRank: { attackSpeed: 16, moveSpeed: 10 } },
      { id: 'gb_sw', name: 'Siphoning Quiver', description: '+2% Life Leech and +20% Double-Volley Chance per rank.', x: 25, y: 75, maxRank: 2, connections: ['gb_w1', 'gb_s2'], isNotable: true, statsPerRank: { lifeLeechPct: 2, doubleCastChance: 20 } },
      { id: 'gb_w2', name: 'Mirage Archer Echo', description: '50% Double-Volley Echo Chance and +24% More Damage.', x: 12, y: 50, maxRank: 1, connections: ['gb_w1'], isKeystone: true, statsPerRank: { doubleCastChance: 50, moreDamage: 24 } },
    ],
  },

  righteous_fire: {
    id: 'righteous_fire',
    name: 'Righteous Fire',
    subtitle: 'Sacred Immolation Aura',
    description: 'Toggleable spell aura that engulfs you in holy fire, continuously burning nearby enemies based on your Maximum Life & Energy Shield while scorching yourself (mitigated by Fire Resistance) and granting +25% More Spell Damage.',
    tags: ['spell', 'aoe', 'fire', 'aura', 'burn'],
    isToggleAura: true,
    selfBurnLifePct: 12,
    spellDamageBuffPct: 25,
    baseDamageType: 'fire',
    baseDamageMin: 38,
    baseDamageMax: 48,
    baseCooldown: 0.35,
    baseManaCost: 0,
    baseCritChance: 0,
    baseAoeRadius: 142,
    baseProjectiles: 0,
    range: 142,
    color: '#F97316',
    secondaryColor: '#FDE047',
    tree: [
      { id: 'rf_root', name: 'Consecrated Flame', description: 'Root of Righteous Fire. +15% Burning Radius, +15% Fire Resistance, and +10 Life Regen.', x: 50, y: 50, maxRank: 1, connections: ['rf_n1', 'rf_e1', 'rf_s1', 'rf_w1'], isStart: true, statsPerRank: { aoeRadius: 15, fireRes: 15, lifeRegen: 10 } },
      // North: Screenwide Burning Radius & Cremation
      { id: 'rf_n1', name: 'Blazing Halo', description: '+20% Burning Aura Radius and +14% Area Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['rf_root', 'rf_n2', 'rf_ne'], statsPerRank: { aoeRadius: 20, incAoeDamage: 14 } },
      { id: 'rf_n2', name: 'Searing Cataclysm', description: '+35% More Area of Effect Radius and 30% More Burning Damage.', x: 50, y: 13, maxRank: 1, connections: ['rf_n1', 'rf_nw'], isKeystone: true, statsPerRank: { moreAoeRadius: 35, moreDamage: 30 } },
      { id: 'rf_nw', name: 'Hinekora Cremation', description: 'Enemies burned to death explode for +12% Max Life as Fire AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['rf_n2', 'rf_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 12, incFire: 18 } },
      // East: Solar Flares & Vaal Eruptions
      { id: 'rf_e1', name: 'Cinder Pulses', description: 'Aura periodically radiates +2 searing embers per rank.', x: 70, y: 50, maxRank: 2, connections: ['rf_root', 'rf_e2', 'rf_ne'], statsPerRank: { extraProjectiles: 2, incFire: 16 } },
      { id: 'rf_ne', name: 'Wildfire Spread', description: '+25% Ignite Chance and +25% Ailment Effect per rank.', x: 75, y: 26, maxRank: 2, connections: ['rf_n1', 'rf_e1', 'rf_e2'], isNotable: true, statsPerRank: { igniteChance: 25, ailmentEffect: 25 } },
      { id: 'rf_e2', name: 'Vaal Righteous Fire', description: 'Periodically erupts a blistering sacred shockwave; +34% More Burning Damage & +15% Area.', x: 88, y: 48, maxRank: 1, connections: ['rf_e1', 'rf_ne', 'rf_se'], isKeystone: true, statsPerRank: { novaRingCast: 1, moreDamage: 34, aoeRadius: 15 } },
      // South: Sustain, Fire Res & Life Scaling
      { id: 'rf_s1', name: 'Sanctified Vigour', description: '+12% Fire Resistance, +14 Life Regen, and +6% Max Life per rank.', x: 50, y: 69, maxRank: 3, connections: ['rf_root', 'rf_s2', 'rf_se'], statsPerRank: { fireRes: 12, lifeRegen: 14, incLife: 6 } },
      { id: 'rf_se', name: 'Purity of Fire', description: '+18% Fire Resistance and +45 Max Life per rank.', x: 74, y: 74, maxRank: 2, connections: ['rf_s1', 'rf_e2'], isNotable: true, statsPerRank: { fireRes: 18, maxLife: 45 } },
      { id: 'rf_s2', name: 'Unbreakable Pyre', description: '+35 Life Regen, +15% Max Life, and 38% More Burning Damage.', x: 50, y: 87, maxRank: 1, connections: ['rf_s1', 'rf_sw'], isKeystone: true, statsPerRank: { lifeRegen: 35, incLife: 15, moreDamage: 38 } },
      // West: Spell Buff & Chaos Conversion
      { id: 'rf_w1', name: 'Spellfire Conduit', description: '+16% Fire Damage, +12% Spell Damage, and +10% Move Speed per rank.', x: 30, y: 50, maxRank: 3, connections: ['rf_root', 'rf_w2', 'rf_nw', 'rf_sw'], statsPerRank: { incFire: 16, incSpell: 12, moveSpeed: 10 } },
      { id: 'rf_sw', name: 'Pious Aegis', description: '+55 Max Energy Shield and +15 Life Regen per rank.', x: 25, y: 75, maxRank: 2, connections: ['rf_w1', 'rf_s2'], isNotable: true, statsPerRank: { maxWard: 55, lifeRegen: 15 } },
      { id: 'rf_w2', name: 'Ebony Flame', description: 'Converts 100% Righteous Fire Burn to Void Chaos Flame; +36% More Damage & +20% Area.', x: 12, y: 50, maxRank: 1, connections: ['rf_w1'], isKeystone: true, statsPerRank: { fireToChaosPct: 100, moreDamage: 36, aoeRadius: 20 } },
    ],
  },

  kinetic_blast: {
    id: 'kinetic_blast',
    name: 'Kinetic Blast',
    subtitle: 'Explosive Wand Barrage',
    description: 'Fires high-velocity arcane bolts from your Wand that detonate into overlapping kinetic shockwaves on every impact, pierce, and chain.',
    tags: ['wand', 'projectile', 'aoe', 'physical', 'lightning'],
    allowedWeapons: ['wand'],
    baseDamageType: 'lightning',
    baseDamageMin: 16,
    baseDamageMax: 32,
    baseCooldown: 0.45,
    baseManaCost: 9,
    baseCritChance: 9.0,
    baseAoeRadius: 68,
    baseProjectiles: 2,
    range: 345,
    color: '#38BDF8',
    secondaryColor: '#FDE047',
    tree: [
      { id: 'kb_root', name: 'Kinetic Core', description: 'Root of Kinetic Blast. +1 Bolt & +15% Explosion Radius.', x: 50, y: 50, maxRank: 1, connections: ['kb_n1', 'kb_e1', 'kb_s1', 'kb_w1'], isStart: true, statsPerRank: { extraProjectiles: 1, aoeRadius: 15 } },
      { id: 'kb_n1', name: 'Overlapping Blasts', description: '+18% Area of Effect Radius and +14% Area Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['kb_root', 'kb_n2', 'kb_ne'], statsPerRank: { aoeRadius: 18, incAoeDamage: 14 } },
      { id: 'kb_n2', name: 'Kinetic Storm', description: '+3 Additional Bolts and +25% More Area Radius.', x: 50, y: 13, maxRank: 1, connections: ['kb_n1', 'kb_nw'], isKeystone: true, statsPerRank: { extraProjectiles: 3, moreAoeRadius: 25 } },
      { id: 'kb_nw', name: 'Shattering Impulse', description: 'Slain foes explode for +10% Max Life in Lightning AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['kb_n2', 'kb_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 10, shockChance: 25 } },
      { id: 'kb_e1', name: 'Ricochet Matrix', description: '+2 Pierce and +1 Fork per rank.', x: 70, y: 50, maxRank: 2, connections: ['kb_root', 'kb_e2', 'kb_ne'], statsPerRank: { pierceCount: 2, forkCount: 1 } },
      { id: 'kb_ne', name: 'Arcing Detonations', description: '+1 Chain and +18% Projectile Damage per rank.', x: 75, y: 26, maxRank: 2, connections: ['kb_n1', 'kb_e1', 'kb_e2'], isNotable: true, statsPerRank: { chainCount: 1, incProjectile: 18 } },
      { id: 'kb_e2', name: 'Returning Impulse', description: 'Kinetic bolts return through the pack triggering double explosions; +24% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['kb_e1', 'kb_ne', 'kb_se'], isKeystone: true, statsPerRank: { projectileReturn: 1, moreDamage: 24 } },
      { id: 'kb_s1', name: 'Power Siphon Edge', description: '+2.5% Base Crit Chance and +28% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['kb_root', 'kb_s2', 'kb_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 28 } },
      { id: 'kb_se', name: 'Spellslinger Trigger', description: 'Critical hits automatically trigger your Secondary Skill; +14% Attack Speed.', x: 74, y: 74, maxRank: 1, connections: ['kb_s1', 'kb_e2'], isNotable: true, statsPerRank: { castOnCritEnabled: 1, attackSpeed: 14 } },
      { id: 'kb_s2', name: 'Overcharged Wand', description: '38% More Damage and +50% Crit Multiplier.', x: 50, y: 87, maxRank: 1, connections: ['kb_s1', 'kb_sw'], isKeystone: true, statsPerRank: { moreDamage: 38, critMulti: 50 } },
      { id: 'kb_w1', name: 'Rapid Cadence', description: '+16% Attack Speed and +14% Lightning Damage per rank.', x: 30, y: 50, maxRank: 3, connections: ['kb_root', 'kb_w2', 'kb_nw', 'kb_sw'], statsPerRank: { attackSpeed: 16, incLightning: 14 } },
      { id: 'kb_sw', name: 'Siphoning Surge', description: '+2% Life Leech and +20% Double-Shot Chance per rank.', x: 25, y: 75, maxRank: 2, connections: ['kb_w1', 'kb_s2'], isNotable: true, statsPerRank: { lifeLeechPct: 2, doubleCastChance: 20 } },
      { id: 'kb_w2', name: 'Barrage Overdrive', description: '+30% More Attack Speed and 45% Double-Shot Echo Chance.', x: 12, y: 50, maxRank: 1, connections: ['kb_w1'], isKeystone: true, statsPerRank: { moreAttackSpeed: 30, doubleCastChance: 45 } },
    ],
  },

  venom_lash: {
    id: 'venom_lash',
    name: 'Viper Strike',
    subtitle: 'Venomous Dagger Assault',
    description: 'Unleashes blistering twin-arc dagger slashes dripping with lethal Chaos venom and bleed, capable of bursting poisoned packs and throwing chaining fangs.',
    tags: ['melee', 'strike', 'chaos', 'physical'],
    allowedWeapons: ['dagger'],
    baseDamageType: 'chaos',
    baseDamageMin: 20,
    baseDamageMax: 34,
    baseCooldown: 0.42,
    baseManaCost: 6,
    baseCritChance: 10.5,
    baseAoeRadius: 84,
    baseProjectiles: 0,
    range: 108,
    color: '#10B981',
    secondaryColor: '#A855F7',
    tree: [
      { id: 'vl_root', name: 'Nightblade Fang', description: 'Root of Viper Strike. +16% Attack Speed & +25% Bleed Chance.', x: 50, y: 50, maxRank: 1, connections: ['vl_n1', 'vl_e1', 'vl_s1', 'vl_w1'], isStart: true, statsPerRank: { attackSpeed: 16, bleedChance: 25 } },
      { id: 'vl_n1', name: 'Sweeping Flurry', description: '+18% Strike Area and +15% Chaos Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['vl_root', 'vl_n2', 'vl_ne'], statsPerRank: { aoeRadius: 18, incChaos: 15 } },
      { id: 'vl_n2', name: 'Pestilent Whirlpool', description: 'Strikes hit in a full 360-degree toxic arc; +28% More Damage.', x: 50, y: 13, maxRank: 1, connections: ['vl_n1', 'vl_nw'], isKeystone: true, statsPerRank: { novaRingCast: 1, moreDamage: 28, aoeRadius: 18 } },
      { id: 'vl_nw', name: 'Plague Proliferation', description: 'Slain enemies erupt for +12% Max Life as Chaos AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['vl_n2', 'vl_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 12, incChaos: 16 } },
      { id: 'vl_e1', name: 'Cobra Lash', description: 'Strikes launch +2 venomous chaining daggers per rank.', x: 70, y: 50, maxRank: 2, connections: ['vl_root', 'vl_e2', 'vl_ne'], statsPerRank: { extraProjectiles: 2, incProjectile: 14 } },
      { id: 'vl_ne', name: 'Serpent Chain', description: 'Venomous daggers Chain +2 and Pierce +1.', x: 75, y: 26, maxRank: 2, connections: ['vl_n1', 'vl_e1', 'vl_e2'], isNotable: true, statsPerRank: { chainCount: 2, pierceCount: 1 } },
      { id: 'vl_e2', name: 'Venom Gyre', description: 'Thrown fangs return back through enemies; +24% More Damage & +2 Projectiles.', x: 88, y: 48, maxRank: 1, connections: ['vl_e1', 'vl_ne', 'vl_se'], isKeystone: true, statsPerRank: { projectileReturn: 1, extraProjectiles: 2, moreDamage: 24 } },
      { id: 'vl_s1', name: 'Elusive Ambush', description: '+2.5% Base Crit Chance and +28% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['vl_root', 'vl_s2', 'vl_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 28 } },
      { id: 'vl_se', name: 'Virulent Toxin', description: '+25% Bleed Chance and +30% Ailment Effect per rank.', x: 74, y: 74, maxRank: 2, connections: ['vl_s1', 'vl_e2'], isNotable: true, statsPerRank: { bleedChance: 25, ailmentEffect: 30 } },
      { id: 'vl_s2', name: 'Heartstopper Execution', description: '42% More Chaos Damage and +55% Crit Multiplier.', x: 50, y: 87, maxRank: 1, connections: ['vl_s1', 'vl_sw'], isKeystone: true, statsPerRank: { moreDamage: 42, critMulti: 55 } },
      { id: 'vl_w1', name: 'Shadow Tempo', description: '+18% Attack Speed and +1.8% Life Leech per rank.', x: 30, y: 50, maxRank: 3, connections: ['vl_root', 'vl_w2', 'vl_nw', 'vl_sw'], statsPerRank: { attackSpeed: 18, lifeLeechPct: 1.8 } },
      { id: 'vl_sw', name: 'Mistwalker Reflex', description: '+12% Move Speed and +22% Double-Strike Chance per rank.', x: 25, y: 75, maxRank: 2, connections: ['vl_w1', 'vl_s2'], isNotable: true, statsPerRank: { moveSpeed: 12, doubleCastChance: 22 } },
      { id: 'vl_w2', name: 'Assassin Reflexes', description: 'Critical hits trigger your Secondary Skill; +26% More Attack Speed.', x: 12, y: 50, maxRank: 1, connections: ['vl_w1'], isKeystone: true, statsPerRank: { castOnCritEnabled: 1, moreAttackSpeed: 26 } },
    ],
  },

  toxic_rain: {
    id: 'toxic_rain',
    name: 'Toxic Rain',
    subtitle: 'Chaos Spore Bow Volley',
    description: 'Fires skyward volleys of virulent arrows from your Bow that rain down at the cursor in overlapping Chaos spore explosions, chilling and melting dense packs.',
    tags: ['bow', 'aoe', 'projectile', 'chaos'],
    allowedWeapons: ['bow'],
    baseDamageType: 'chaos',
    baseDamageMin: 21,
    baseDamageMax: 35,
    baseCooldown: 0.54,
    baseManaCost: 10,
    baseCritChance: 7.5,
    baseAoeRadius: 104,
    baseProjectiles: 3,
    range: 360,
    color: '#A855F7',
    secondaryColor: '#34D399',
    tree: [
      { id: 'tr_root', name: 'Spore Quiver', description: 'Root of Toxic Rain. +1 Spore Pod & +15% Area Radius.', x: 50, y: 50, maxRank: 1, connections: ['tr_n1', 'tr_e1', 'tr_s1', 'tr_w1'], isStart: true, statsPerRank: { extraProjectiles: 1, aoeRadius: 15 } },
      { id: 'tr_n1', name: 'Blooming Pods', description: '+20% Area of Effect Radius and +14% Area Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['tr_root', 'tr_n2', 'tr_ne'], statsPerRank: { aoeRadius: 20, incAoeDamage: 14 } },
      { id: 'tr_n2', name: 'Blighted Canopy', description: '+35% More Area Radius and 30% More Chaos Damage.', x: 50, y: 13, maxRank: 1, connections: ['tr_n1', 'tr_nw'], isKeystone: true, statsPerRank: { moreAoeRadius: 35, moreDamage: 30 } },
      { id: 'tr_nw', name: 'Caustic Rupture', description: 'Slain enemies burst for +12% Max Life as Chaos AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['tr_n2', 'tr_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 12, incChaos: 18 } },
      { id: 'tr_e1', name: 'Dense Barrage', description: '+1 Additional Spore Pod per rank.', x: 70, y: 50, maxRank: 3, connections: ['tr_root', 'tr_e2', 'tr_ne'], statsPerRank: { extraProjectiles: 1, incChaos: 12 } },
      { id: 'tr_ne', name: 'Withering Vines', description: '+30% Chill Slow Chance and +25% Ailment Effect per rank.', x: 75, y: 26, maxRank: 2, connections: ['tr_n1', 'tr_e1', 'tr_e2'], isNotable: true, statsPerRank: { chillChance: 30, ailmentEffect: 25 } },
      { id: 'tr_e2', name: 'Deluge of Spores', description: '+3 Additional Spore Pods and 45% Double-Volley Chance.', x: 88, y: 48, maxRank: 1, connections: ['tr_e1', 'tr_ne', 'tr_se'], isKeystone: true, statsPerRank: { extraProjectiles: 3, doubleCastChance: 45 } },
      { id: 'tr_s1', name: 'Venomous Focus', description: '+22% Chaos Damage and +22% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['tr_root', 'tr_s2', 'tr_se'], statsPerRank: { incChaos: 22, critMulti: 22 } },
      { id: 'tr_se', name: 'Deadeye Aim', description: '+2.5% Base Crit Chance and +20% Projectile Damage per rank.', x: 74, y: 74, maxRank: 2, connections: ['tr_s1', 'tr_e2'], isNotable: true, statsPerRank: { flatCritChance: 2.5, incProjectile: 20 } },
      { id: 'tr_s2', name: 'Apex Miasma', description: '42% More Chaos Damage and +30% Ailment Effect.', x: 50, y: 87, maxRank: 1, connections: ['tr_s1', 'tr_sw'], isKeystone: true, statsPerRank: { moreDamage: 42, ailmentEffect: 30 } },
      { id: 'tr_w1', name: 'Pathfinder Grace', description: '+16% Attack Speed and +10% Move Speed per rank.', x: 30, y: 50, maxRank: 3, connections: ['tr_root', 'tr_w2', 'tr_nw', 'tr_sw'], statsPerRank: { attackSpeed: 16, moveSpeed: 10 } },
      { id: 'tr_sw', name: 'Siphoning Sap', description: '+2.2% Life Leech and +14% Area Damage per rank.', x: 25, y: 75, maxRank: 2, connections: ['tr_w1', 'tr_s2'], isNotable: true, statsPerRank: { lifeLeechPct: 2.2, incAoeDamage: 14 } },
      { id: 'tr_w2', name: 'Mirage Rain', description: '+26% More Attack Speed and 22% More Damage.', x: 12, y: 50, maxRank: 1, connections: ['tr_w1'], isKeystone: true, statsPerRank: { moreAttackSpeed: 26, moreDamage: 22 } },
    ],
  },

  cyclone_whirl: {
    id: 'cyclone_whirl',
    name: 'Cyclone',
    subtitle: '360° Spinning Steel Tempest',
    description: 'Channel a relentless 360-degree whirlwind of steel around yourself at blistering attack speed. Requires a Melee weapon (Sword, Dagger, or Sceptre) and excels with Cast on Crit.',
    tags: ['melee', 'aoe', 'physical'],
    allowedWeapons: ['sword', 'dagger', 'sceptre'],
    baseDamageType: 'physical',
    baseDamageMin: 12,
    baseDamageMax: 21,
    baseCooldown: 0.24,
    baseManaCost: 4,
    baseCritChance: 8.5,
    baseAoeRadius: 102,
    baseProjectiles: 0,
    range: 105,
    color: '#E2E8F0',
    secondaryColor: '#EF4444',
    tree: [
      { id: 'cy_root', name: 'Whirling Momentum', description: 'Root of Cyclone. +15% Spin Radius & +12% Move Speed.', x: 50, y: 50, maxRank: 1, connections: ['cy_n1', 'cy_e1', 'cy_s1', 'cy_w1'], isStart: true, statsPerRank: { aoeRadius: 15, moveSpeed: 12 } },
      { id: 'cy_n1', name: 'Expanding Vortex', description: '+22% Spin Radius and +12% Area Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['cy_root', 'cy_n2', 'cy_ne'], statsPerRank: { aoeRadius: 22, incAoeDamage: 12 } },
      { id: 'cy_n2', name: 'Slayer Impact', description: '+38% More Area Radius and 28% More Melee Damage.', x: 50, y: 13, maxRank: 1, connections: ['cy_n1', 'cy_nw'], isKeystone: true, statsPerRank: { moreAoeRadius: 38, moreDamage: 28 } },
      { id: 'cy_nw', name: 'Hemophilia Rupture', description: 'Bleeding foes explode for +10% Max Life in Physical AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['cy_n2', 'cy_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 10, bleedChance: 25 } },
      { id: 'cy_e1', name: 'Shockwave Spin', description: 'Cyclone flings +2 steel wave projectiles per rank.', x: 70, y: 50, maxRank: 2, connections: ['cy_root', 'cy_e2', 'cy_ne'], statsPerRank: { extraProjectiles: 2, incPhys: 14 } },
      { id: 'cy_ne', name: 'Razor Gales', description: 'Steel waves Pierce +2 and gain +20% Crit Multiplier per rank.', x: 75, y: 26, maxRank: 2, connections: ['cy_n1', 'cy_e1', 'cy_e2'], isNotable: true, statsPerRank: { pierceCount: 2, critMulti: 20 } },
      { id: 'cy_e2', name: 'Cast on Crit Engine', description: 'Critical hits automatically trigger your Secondary Skill; +3% Base Crit Chance.', x: 88, y: 48, maxRank: 1, connections: ['cy_e1', 'cy_ne', 'cy_se'], isKeystone: true, statsPerRank: { castOnCritEnabled: 1, flatCritChance: 3 } },
      { id: 'cy_s1', name: 'Impaling Edge', description: '+2.5% Base Crit Chance and +26% Crit Multi per rank.', x: 50, y: 69, maxRank: 3, connections: ['cy_root', 'cy_s2', 'cy_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 26 } },
      { id: 'cy_se', name: 'Brutal Cleaver', description: '+22% Physical Damage and +25% Bleed Chance per rank.', x: 74, y: 74, maxRank: 2, connections: ['cy_s1', 'cy_e2'], isNotable: true, statsPerRank: { incPhys: 22, bleedChance: 25 } },
      { id: 'cy_s2', name: 'Master of Metal', description: '40% More Physical Damage and +50% Crit Multiplier.', x: 50, y: 87, maxRank: 1, connections: ['cy_s1', 'cy_sw'], isKeystone: true, statsPerRank: { moreDamage: 40, critMulti: 50 } },
      { id: 'cy_w1', name: 'Bladestorm Velocity', description: '+16% Attack Speed and +2% Life Leech per rank.', x: 30, y: 50, maxRank: 3, connections: ['cy_root', 'cy_w2', 'cy_nw', 'cy_sw'], statsPerRank: { attackSpeed: 16, lifeLeechPct: 2 } },
      { id: 'cy_sw', name: 'Unstoppable Stride', description: '+14% Move Speed and +75 Armor per rank.', x: 25, y: 75, maxRank: 2, connections: ['cy_w1', 'cy_s2'], isNotable: true, statsPerRank: { moveSpeed: 14, armor: 75 } },
      { id: 'cy_w2', name: 'Endless Hurricane', description: '+30% More Attack Speed and 35% Double-Hit Chance.', x: 12, y: 50, maxRank: 1, connections: ['cy_w1'], isKeystone: true, statsPerRank: { moreAttackSpeed: 30, doubleCastChance: 35 } },
    ],
  },

  shield_throw: {
    id: 'shield_throw',
    name: 'Spectral Shield Throw',
    subtitle: 'Ricocheting Shield Shatter',
    description: 'Hurls a spectral copy of your equipped Shield that gains bonus damage from your Armor, chains between foes, and shatters into piercing icy shards on impact.',
    tags: ['shield', 'projectile', 'physical', 'cold'],
    requiredOffhand: 'shield',
    baseDamageType: 'cold',
    baseDamageMin: 22,
    baseDamageMax: 36,
    baseCooldown: 0.52,
    baseManaCost: 8,
    baseCritChance: 8.5,
    baseAoeRadius: 64,
    baseProjectiles: 1,
    range: 340,
    color: '#67E8F9',
    secondaryColor: '#D4A853',
    tree: [
      { id: 'st_root', name: 'Aegis Toss', description: 'Root of Spectral Shield Throw. +2 Chains & +60 Armor.', x: 50, y: 50, maxRank: 1, connections: ['st_n1', 'st_e1', 'st_s1', 'st_w1'], isStart: true, statsPerRank: { chainCount: 2, armor: 60 } },
      { id: 'st_n1', name: 'Shattering Rim', description: '+1 Additional Shatter Shard & +14% Cold Damage per rank.', x: 50, y: 31, maxRank: 3, connections: ['st_root', 'st_n2', 'st_ne'], statsPerRank: { extraProjectiles: 1, incCold: 14 } },
      { id: 'st_n2', name: 'Glacial Bulwark', description: '+3 Additional Shards and 28% More Projectile Damage.', x: 50, y: 13, maxRank: 1, connections: ['st_n1', 'st_nw'], isKeystone: true, statsPerRank: { extraProjectiles: 3, moreDamage: 28 } },
      { id: 'st_nw', name: 'Herald of Ice Shatter', description: 'Chilled foes explode for +11% Max Life in Cold AoE per rank.', x: 24, y: 22, maxRank: 2, connections: ['st_n2', 'st_w1'], isNotable: true, statsPerRank: { explodeOnDeathPct: 11, crimsonShatter: 1 } },
      { id: 'st_e1', name: 'Ricochet Mastery', description: '+1 Chain and +1 Fork per rank.', x: 70, y: 50, maxRank: 2, connections: ['st_root', 'st_e2', 'st_ne'], statsPerRank: { chainCount: 1, forkCount: 1 } },
      { id: 'st_ne', name: 'Piercing Rim', description: '+2 Pierce and +18% Projectile Damage per rank.', x: 75, y: 26, maxRank: 2, connections: ['st_n1', 'st_e1', 'st_e2'], isNotable: true, statsPerRank: { pierceCount: 2, incProjectile: 18 } },
      { id: 'st_e2', name: 'Captain Boomerang', description: 'Shield always returns to the exile after chaining; +26% More Damage.', x: 88, y: 48, maxRank: 1, connections: ['st_e1', 'st_ne', 'st_se'], isKeystone: true, statsPerRank: { projectileReturn: 1, moreDamage: 26 } },
      { id: 'st_s1', name: 'Seething Fury', description: '+2.5% Base Crit Chance and +28% Crit Multiplier per rank.', x: 50, y: 69, maxRank: 3, connections: ['st_root', 'st_s2', 'st_se'], statsPerRank: { flatCritChance: 2.5, critMulti: 28 } },
      { id: 'st_se', name: 'Fortified Edge', description: '+110 Armor and +20% Cold Damage per rank.', x: 74, y: 74, maxRank: 2, connections: ['st_s1', 'st_e2'], isNotable: true, statsPerRank: { armor: 110, incCold: 20 } },
      { id: 'st_s2', name: 'Emperor Vigilance', description: '40% More Damage and +180 Armor.', x: 50, y: 87, maxRank: 1, connections: ['st_s1', 'st_sw'], isKeystone: true, statsPerRank: { moreDamage: 40, armor: 180 } },
      { id: 'st_w1', name: 'Vanguard Tempo', description: '+16% Attack Speed and +2% Life Leech per rank.', x: 30, y: 50, maxRank: 3, connections: ['st_root', 'st_w2', 'st_nw', 'st_sw'], statsPerRank: { attackSpeed: 16, lifeLeechPct: 2 } },
      { id: 'st_sw', name: 'Glacial Bastion', description: '+45 Max Energy Shield and +25% Chill Chance per rank.', x: 25, y: 75, maxRank: 2, connections: ['st_w1', 'st_s2'], isNotable: true, statsPerRank: { maxWard: 45, chillChance: 25 } },
      { id: 'st_w2', name: 'Twin Aegis', description: '50% Double-Throw Echo Chance and +22% More Attack Speed.', x: 12, y: 50, maxRank: 1, connections: ['st_w1'], isKeystone: true, statsPerRank: { doubleCastChance: 50, moreAttackSpeed: 22 } },
    ],
  },
};

export const ACTIVE_SKILL_LIST: ActiveSkillDef[] = Object.values(ACTIVE_SKILLS);
