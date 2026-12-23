import { OriginId, PassiveNodeDef } from '../types';

export interface OriginDef {
  id: OriginId;
  name: string;
  title: string;
  tagline: string;
  portrait: string;
  startNodeId: string;
  starterPrimary: 'cinder_cleave' | 'sanguine_blades' | 'tempest_lance';
  starterSecondary: 'solar_judgement' | 'venom_lash' | 'rift_nova';
  starterSupport: 'inc_aoe' | 'pierce' | 'chain';
  accent: string;
  baseStats: { life: number; ward: number; mana: number; armor: number; evasion: number };
}

export const ORIGINS: Record<OriginId, OriginDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    title: 'Oathbreaker of the Pyre',
    tagline: 'Starts at the Crimson Forge hub. Masters heavy AoE cleaves, armor, fiery death detonations, and ferocious leech.',
    portrait: '/src/assets/images/origin_vanguard_1797960591262.jpg',
    startNodeId: 'origin_vanguard',
    starterPrimary: 'cinder_cleave',
    starterSecondary: 'solar_judgement',
    starterSupport: 'inc_aoe',
    accent: '#D97706',
    baseStats: { life: 155, ward: 20, mana: 68, armor: 80, evasion: 25 },
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow',
    title: 'Wraith of the Gilded Dagger',
    tagline: 'Starts at the Viridian Gale hub. Masters blinding crit velocity, extra projectiles, chains, forks, and Cast on Crit triggers.',
    portrait: '/src/assets/images/origin_shadow_1797960591515.jpg',
    startNodeId: 'origin_shadow',
    starterPrimary: 'sanguine_blades',
    starterSecondary: 'venom_lash',
    starterSupport: 'pierce',
    accent: '#10B981',
    baseStats: { life: 125, ward: 35, mana: 86, armor: 30, evasion: 95 },
  },
  occultist: {
    id: 'occultist',
    name: 'Occultist',
    title: 'Astrolabe Heretic',
    tagline: 'Starts at the Sapphire Reliquary hub. Masters elemental devastation, massive spell novas, Energy Shield barriers, and deep Mana pools.',
    portrait: '/src/assets/images/origin_occultist_1797960593494.jpg',
    startNodeId: 'origin_occultist',
    starterPrimary: 'tempest_lance',
    starterSecondary: 'rift_nova',
    starterSupport: 'chain',
    accent: '#60A5FA',
    baseStats: { life: 115, ward: 85, mana: 120, armor: 25, evasion: 40 },
  },
};

// Build a clean, deeply interconnected ~110-node PoE-inspired Passive Web
// Coordinate space: x in [-560, 560], y in [-460, 460]
function buildPassiveWeb(): PassiveNodeDef[] {
  const nodes: PassiveNodeDef[] = [];
  const edges: [string, string][] = [];

  const add = (n: Omit<PassiveNodeDef, 'connections'>) => {
    nodes.push({ ...n, connections: [] });
  };
  const link = (a: string, b: string) => {
    edges.push([a, b]);
  };

  // === CENTRAL RELIQUARY NEXUS (Inter-webbed heart) ===
  add({
    id: 'nexus_core',
    name: 'Heart of the Reliquary',
    kind: 'notable',
    cluster: 'Reliquary Nexus',
    x: 0,
    y: 0,
    stats: { incDamage: 18, incLife: 10, skillLevelAll: 1 },
    description: '+1 to Level of All Active Skills, +18% Damage, +10% Maximum Life.',
  });

  // 3 Origin Hubs arranged in a balanced triangle around the nexus
  // Vanguard: Bottom-Left (-150, 115), Shadow: Bottom-Right (150, 115), Occultist: Top (0, -145)
  add({
    id: 'origin_vanguard',
    name: 'Vanguard Origin',
    kind: 'origin',
    origin: 'vanguard',
    x: -155,
    y: 110,
    stats: { maxLife: 35, armor: 40, incMelee: 15 },
    description: 'Starting hub of the Vanguard. +35 Max Life, +40 Armor, +15% Melee Damage.',
  });
  add({
    id: 'origin_shadow',
    name: 'Shadow Origin',
    kind: 'origin',
    origin: 'shadow',
    x: 155,
    y: 110,
    stats: { evasion: 45, critChance: 20, attackCastSpeed: 8 },
    description: 'Starting hub of the Shadow. +45 Evasion, +20% Crit Chance, +8% Attack & Cast Speed.',
  });
  add({
    id: 'origin_occultist',
    name: 'Occultist Origin',
    kind: 'origin',
    origin: 'occultist',
    x: 0,
    y: -145,
    stats: { maxWard: 45, maxMana: 25, incSpell: 15, aoeRadius: 10 },
    description: 'Starting hub of the Occultist. +45 Max Energy Shield, +25 Max Mana, +15% Spell Damage, +10% Area Radius.',
  });

  // Inner spokes connecting origins to Nexus Core
  add({ id: 'spoke_v1', name: 'Forged Will', kind: 'small', x: -80, y: 58, stats: { incLife: 6, incDamage: 10, manaLeechPct: 0.6 }, description: '+6% Max Life, +10% Damage, +0.6% Mana Leech.' });
  add({ id: 'spoke_s1', name: 'Quickened Step', kind: 'small', x: 80, y: 58, stats: { attackCastSpeed: 6, moveSpeed: 6, incManaRegen: 15 }, description: '+6% Attack & Cast Speed, +6% Move Speed, +15% Mana Regen.' });
  add({ id: 'spoke_o1', name: 'Arcane Insight', kind: 'small', x: 0, y: -74, stats: { incSpell: 12, maxWard: 18, incManaRegen: 22 }, description: '+12% Spell Damage, +18 Max Energy Shield, +22% Mana Regen.' });
  link('origin_vanguard', 'spoke_v1'); link('spoke_v1', 'nexus_core');
  link('origin_shadow', 'spoke_s1'); link('spoke_s1', 'nexus_core');
  link('origin_occultist', 'spoke_o1'); link('spoke_o1', 'nexus_core');

  // Inner ring highways connecting the 3 origins to each other
  // Vanguard <-> Shadow (Bottom highway)
  add({ id: 'hw_vs1', name: 'Iron Reflexes Path', kind: 'small', x: -75, y: 152, stats: { armor: 30, attackSpeed: 6 }, description: '+30 Armor, +6% Attack Speed.' });
  add({ id: 'hw_vs_mid', name: 'Mercenary Resolve', kind: 'notable', cluster: 'Southern Highway', x: 0, y: 168, stats: { incLife: 10, attackCastSpeed: 10, lifeLeechPct: 1.5, manaLeechPct: 1.0 }, description: '+10% Max Life, +10% Attack & Cast Speed, +1.5% Life & +1% Mana Leech.' });
  add({ id: 'hw_vs2', name: 'Predator Instinct', kind: 'small', x: 75, y: 152, stats: { evasion: 30, critMulti: 14 }, description: '+30 Evasion, +14% Crit Multiplier.' });
  link('origin_vanguard', 'hw_vs1'); link('hw_vs1', 'hw_vs_mid'); link('hw_vs_mid', 'hw_vs2'); link('hw_vs2', 'origin_shadow');

  // Vanguard <-> Occultist (West highway)
  add({ id: 'hw_vo1', name: 'Cinder Chant', kind: 'small', x: -162, y: 15, stats: { incFire: 14, fireRes: 10 }, description: '+14% Fire Damage, +10% Fire Resistance.' });
  add({ id: 'hw_vo_mid', name: 'Templar Conviction', kind: 'notable', cluster: 'Western Highway', x: -138, y: -62, stats: { aoeRadius: 16, incAoeDamage: 22, maxLife: 30, maxMana: 28 }, description: '+16% Area Radius, +22% Area Damage, +30 Max Life, +28 Max Mana.' });
  add({ id: 'hw_vo2', name: 'Sacred Ember', kind: 'small', x: -82, y: -120, stats: { incFire: 12, maxWard: 20, incManaRegen: 18 }, description: '+12% Fire Damage, +20 Max Energy Shield, +18% Mana Regen.' });
  link('origin_vanguard', 'hw_vo1'); link('hw_vo1', 'hw_vo_mid'); link('hw_vo_mid', 'hw_vo2'); link('hw_vo2', 'origin_occultist');

  // Shadow <-> Occultist (East highway)
  add({ id: 'hw_so1', name: 'Stormtouched Grace', kind: 'small', x: 162, y: 15, stats: { incLightning: 14, lightningRes: 10 }, description: '+14% Lightning Damage, +10% Lightning Resistance.' });
  add({ id: 'hw_so_mid', name: 'Trickster Conduit', kind: 'notable', cluster: 'Eastern Highway', x: 138, y: -62, stats: { critChance: 35, critMulti: 25, maxWard: 30, maxMana: 28 }, description: '+35% Crit Chance, +25% Crit Multi, +30 Max Energy Shield, +28 Max Mana.' });
  add({ id: 'hw_so2', name: 'Arcane Velocity', kind: 'small', x: 82, y: -120, stats: { castSpeed: 8, incCold: 12 }, description: '+8% Cast Speed, +12% Cold Damage.' });
  link('origin_shadow', 'hw_so1'); link('hw_so1', 'hw_so_mid'); link('hw_so_mid', 'hw_so2'); link('hw_so2', 'origin_occultist');

  // Early Inner Mana & Energy Shield Bridge Nodes (accessible immediately near all 3 origins!)
  add({ id: 'mana_inner_nw', name: 'Deep Wellspring', kind: 'small', cluster: 'Mana Wellspring', x: -68, y: -62, stats: { maxMana: 30, incManaRegen: 24, incEnergyShield: 8 }, description: '+30 Max Mana, +24% Mana Regen, +8% Increased Energy Shield.' });
  link('spoke_o1', 'mana_inner_nw'); link('mana_inner_nw', 'hw_vo_mid');
  add({ id: 'mana_inner_ne', name: 'Flow of Focus', kind: 'small', cluster: 'Mana Wellspring', x: 68, y: -62, stats: { maxMana: 28, reducedManaCost: 8, castSpeed: 7 }, description: '+28 Max Mana, 8% Reduced Mana Cost, +7% Cast Speed.' });
  link('spoke_o1', 'mana_inner_ne'); link('mana_inner_ne', 'hw_so_mid');

  // === OUTER RING & 6 JEWEL SOCKETS ===
  // Jewel Sockets sit at strategic highway intersections so any origin can reach 2-4 jewels
  const jewels: { id: string; name: string; x: number; y: number }[] = [
    { id: 'jewel_nw', name: 'Abyssal Jewel Socket', x: -265, y: -125 },
    { id: 'jewel_ne', name: 'Abyssal Jewel Socket', x: 265, y: -125 },
    { id: 'jewel_w', name: 'Abyssal Jewel Socket', x: -295, y: 125 },
    { id: 'jewel_e', name: 'Abyssal Jewel Socket', x: 295, y: 125 },
    { id: 'jewel_s', name: 'Abyssal Jewel Socket', x: 0, y: 275 },
    { id: 'jewel_n', name: 'Abyssal Jewel Socket', x: 0, y: -275 },
  ];
  for (const j of jewels) {
    add({
      id: j.id,
      name: j.name,
      kind: 'jewel',
      x: j.x,
      y: j.y,
      stats: { incDamage: 6 },
      description: 'Allocate to socket a Passive Jewel from your stash, granting custom build modifiers.',
    });
  }

  // Outer highway travel nodes linking inner hubs to outer ring & jewel sockets
  add({ id: 'out_n1', name: 'Astral Step', kind: 'small', x: 0, y: -212, stats: { incSpell: 14, maxWard: 20, maxMana: 24 }, description: '+14% Spell Damage, +20 Max Energy Shield, +24 Max Mana.' });
  link('origin_occultist', 'out_n1'); link('out_n1', 'jewel_n');

  add({ id: 'out_nw1', name: 'Pyromancer Stride', kind: 'small', x: -202, y: -96, stats: { incFire: 14, aoeRadius: 6 }, description: '+14% Fire Damage, +6% Area Radius.' });
  link('hw_vo_mid', 'out_nw1'); link('out_nw1', 'jewel_nw');

  add({ id: 'out_ne1', name: 'Tempest Stride', kind: 'small', x: 202, y: -96, stats: { incLightning: 14, castSpeed: 7 }, description: '+14% Lightning Damage, +7% Cast Speed.' });
  link('hw_so_mid', 'out_ne1'); link('out_ne1', 'jewel_ne');

  add({ id: 'out_w1', name: 'Juggernaut March', kind: 'small', x: -225, y: 118, stats: { maxLife: 24, armor: 35 }, description: '+24 Max Life, +35 Armor.' });
  link('origin_vanguard', 'out_w1'); link('out_w1', 'jewel_w');

  add({ id: 'out_e1', name: 'Phantom Stride', kind: 'small', x: 225, y: 118, stats: { evasion: 40, moveSpeed: 6 }, description: '+40 Evasion, +6% Move Speed.' });
  link('origin_shadow', 'out_e1'); link('out_e1', 'jewel_e');

  add({ id: 'out_s1', name: 'Bloodied Path', kind: 'small', x: 0, y: 222, stats: { incLife: 7, incPhys: 14 }, description: '+7% Max Life, +14% Physical Damage.' });
  link('hw_vs_mid', 'out_s1'); link('out_s1', 'jewel_s');

  // Outer perimeter ring segments connecting the 6 jewel sockets into a true PoE web!
  add({ id: 'ring_nnw', name: 'Sanctified Arc', kind: 'small', x: -135, y: -235, stats: { incAoeDamage: 14, fireRes: 10 }, description: '+14% Area Damage, +10% Fire Res.' });
  add({ id: 'ring_nne', name: 'Starlight Arc', kind: 'small', x: 135, y: -235, stats: { incCold: 14, coldRes: 10 }, description: '+14% Cold Damage, +10% Cold Res.' });
  add({ id: 'ring_ww', name: 'Cinder Wall', kind: 'small', x: -315, y: 0, stats: { incLife: 7, incFire: 12 }, description: '+7% Max Life, +12% Fire Damage.' });
  add({ id: 'ring_ee', name: 'Gale Wall', kind: 'small', x: 315, y: 0, stats: { attackSpeed: 8, incProjectile: 14 }, description: '+8% Attack Speed, +14% Projectile Damage.' });
  add({ id: 'ring_ssw', name: 'Crimson Bastion', kind: 'small', x: -158, y: 235, stats: { maxLife: 28, bleedChance: 15 }, description: '+28 Max Life, +15% Bleed Chance.' });
  add({ id: 'ring_sse', name: 'Deadeye Spine', kind: 'small', x: 158, y: 235, stats: { critChance: 24, critMulti: 16 }, description: '+24% Crit Chance, +16% Crit Multi.' });

  link('jewel_n', 'ring_nnw'); link('ring_nnw', 'jewel_nw');
  link('jewel_n', 'ring_nne'); link('ring_nne', 'jewel_ne');
  link('jewel_nw', 'ring_ww'); link('ring_ww', 'jewel_w');
  link('jewel_ne', 'ring_ee'); link('ring_ee', 'jewel_e');
  link('jewel_w', 'ring_ssw'); link('ring_ssw', 'jewel_s');
  link('jewel_e', 'ring_sse'); link('ring_sse', 'jewel_s');

  // === 12 CLUSTER WHEELS (Each cluster has 2-3 small nodes + 1 impactful Notable!) ===
  // 1. Pyromancer's Heart (NW — Fire, Ignite & Explode)
  add({ id: 'cl_fire_1', name: 'Kindled Ash', kind: 'small', cluster: 'Pyromancer Wheel', x: -345, y: -180, stats: { incFire: 16, igniteChance: 15 }, description: '+16% Fire Damage, +15% Ignite Chance.' });
  add({ id: 'cl_fire_2', name: 'Molten Core', kind: 'small', cluster: 'Pyromancer Wheel', x: -295, y: -235, stats: { incFire: 16, aoeRadius: 8 }, description: '+16% Fire Damage, +8% Area Radius.' });
  add({ id: 'cl_fire_not', name: "Pyromancer's Heart", kind: 'notable', cluster: 'Pyromancer Wheel', x: -378, y: -252, stats: { incFire: 34, igniteChance: 25, explodeOnDeathPct: 8 }, description: '+34% Fire Damage, +25% Ignite Chance, Slain foes explode for 8% Max Life.' });
  link('jewel_nw', 'cl_fire_1'); link('jewel_nw', 'cl_fire_2'); link('cl_fire_1', 'cl_fire_not'); link('cl_fire_2', 'cl_fire_not');

  // 2. Glacial Shatter Wheel (N-NW — Cold & Freeze)
  add({ id: 'cl_cold_1', name: 'Rime Vein', kind: 'small', cluster: 'Glacial Wheel', x: -185, y: -312, stats: { incCold: 16, chillChance: 18 }, description: '+16% Cold Damage, +18% Chill Chance.' });
  add({ id: 'cl_cold_2', name: 'Hoarfrost Edge', kind: 'small', cluster: 'Glacial Wheel', x: -102, y: -332, stats: { incCold: 16, critMulti: 16 }, description: '+16% Cold Damage, +16% Crit Multi.' });
  add({ id: 'cl_cold_not', name: 'Shattered Reliquary', kind: 'notable', cluster: 'Glacial Wheel', x: -150, y: -385, stats: { incCold: 36, chillChance: 30, explodeOnDeathPct: 9, crimsonShatter: 1 }, description: '+36% Cold Damage, +30% Chill Chance, Chilled foes shatter on death for 9% Life.' });
  link('ring_nnw', 'cl_cold_1'); link('ring_nnw', 'cl_cold_2'); link('cl_cold_1', 'cl_cold_not'); link('cl_cold_2', 'cl_cold_not');

  // 3. Arcane Conduit Wheel (North — Spell, Energy Shield, Mana & AoE)
  add({ id: 'cl_arc_1', name: 'Runic Weaving', kind: 'small', cluster: 'Arcane Wheel', x: -46, y: -355, stats: { incSpell: 16, maxWard: 25, incEnergyShield: 10 }, description: '+16% Spell Damage, +25 Max Energy Shield, +10% Increased ES.' });
  add({ id: 'cl_arc_2', name: 'Eldritch Reach', kind: 'small', cluster: 'Arcane Wheel', x: 46, y: -355, stats: { incSpell: 16, aoeRadius: 10, maxMana: 26 }, description: '+16% Spell Damage, +10% Area Radius, +26 Max Mana.' });
  add({ id: 'cl_arc_not', name: 'Arcane Conduit', kind: 'notable', cluster: 'Arcane Wheel', x: 0, y: -412, stats: { incSpell: 35, aoeRadius: 18, doubleCastChance: 15, maxWard: 55, incManaRegen: 30 }, description: '+35% Spell Damage, +18% Area Radius, +15% Echo Cast, +55 Max Energy Shield, +30% Mana Regen.' });
  link('jewel_n', 'cl_arc_1'); link('jewel_n', 'cl_arc_2'); link('cl_arc_1', 'cl_arc_not'); link('cl_arc_2', 'cl_arc_not');

  // 4. Stormcaller Wheel (N-NE — Lightning, Cast Speed & Chain)
  add({ id: 'cl_lit_1', name: 'Sparking Wire', kind: 'small', cluster: 'Stormcaller Wheel', x: 108, y: -332, stats: { incLightning: 16, shockChance: 18 }, description: '+16% Lightning Damage, +18% Shock Chance.' });
  add({ id: 'cl_lit_2', name: 'Crackling Surge', kind: 'small', cluster: 'Stormcaller Wheel', x: 192, y: -312, stats: { incLightning: 16, castSpeed: 9 }, description: '+16% Lightning Damage, +9% Cast Speed.' });
  add({ id: 'cl_lit_not', name: 'Tempest Arc', kind: 'notable', cluster: 'Stormcaller Wheel', x: 158, y: -385, stats: { incLightning: 35, chainCount: 1, shockChance: 30 }, description: '+35% Lightning Damage, +1 Additional Chain, +30% Shock Chance.' });
  link('ring_nne', 'cl_lit_1'); link('ring_nne', 'cl_lit_2'); link('cl_lit_1', 'cl_lit_not'); link('cl_lit_2', 'cl_lit_not');

  // 5. Forking Gale Wheel (NE — Projectiles & Fork)
  add({ id: 'cl_proj_1', name: 'Keen Fletching', kind: 'small', cluster: 'Gale Wheel', x: 295, y: -235, stats: { incProjectile: 16, pierceCount: 1 }, description: '+16% Projectile Damage, +1 Pierce.' });
  add({ id: 'cl_proj_2', name: 'Split Wind', kind: 'small', cluster: 'Gale Wheel', x: 352, y: -178, stats: { incProjectile: 16, attackSpeed: 8 }, description: '+16% Projectile Damage, +8% Attack Speed.' });
  add({ id: 'cl_proj_not', name: 'Forking Gale', kind: 'notable', cluster: 'Gale Wheel', x: 382, y: -252, stats: { extraProjectiles: 1, forkCount: 1, incProjectile: 30 }, description: '+1 Additional Projectile, +1 Fork, +30% Projectile Damage.' });
  link('jewel_ne', 'cl_proj_1'); link('jewel_ne', 'cl_proj_2'); link('cl_proj_1', 'cl_proj_not'); link('cl_proj_2', 'cl_proj_not');

  // 6. Assassin's Precision Wheel (East — Crit & CoC)
  add({ id: 'cl_crit_1', name: 'Heartseeker Eye', kind: 'small', cluster: 'Assassin Wheel', x: 390, y: -44, stats: { critChance: 28, critMulti: 15 }, description: '+28% Crit Chance, +15% Crit Multiplier.' });
  add({ id: 'cl_crit_2', name: 'Lethal Tempo', kind: 'small', cluster: 'Assassin Wheel', x: 390, y: 44, stats: { critChance: 28, attackCastSpeed: 7 }, description: '+28% Crit Chance, +7% Attack & Cast Speed.' });
  add({ id: 'cl_crit_not', name: 'Lethal Ambush', kind: 'notable', cluster: 'Assassin Wheel', x: 452, y: 0, stats: { flatCritChance: 2.0, critChance: 45, critMulti: 45 }, description: '+2% Base Crit Chance, +45% Crit Chance, +45% Crit Multiplier.' });
  link('ring_ee', 'cl_crit_1'); link('ring_ee', 'cl_crit_2'); link('cl_crit_1', 'cl_crit_not'); link('cl_crit_2', 'cl_crit_not');

  // 7. Ricochet Volley Wheel (SE — Extra Proj, Attack Speed, Chain & Pierce)
  add({ id: 'cl_vol_1', name: 'Piercing Salvo', kind: 'small', cluster: 'Volley Wheel', x: 375, y: 175, stats: { pierceCount: 1, incProjectile: 16 }, description: '+1 Pierce, +16% Projectile Damage.' });
  add({ id: 'cl_vol_2', name: 'Swift Quiver', kind: 'small', cluster: 'Volley Wheel', x: 318, y: 235, stats: { attackSpeed: 10, moveSpeed: 6, manaLeechPct: 0.8 }, description: '+10% Attack Speed, +6% Move Speed, +0.8% Mana Leech.' });
  add({ id: 'cl_vol_not', name: 'Endless Barrage', kind: 'notable', cluster: 'Volley Wheel', x: 392, y: 255, stats: { extraProjectiles: 2, chainCount: 1, attackSpeed: 14 }, description: '+2 Additional Projectiles, +1 Chain, +14% Attack Speed.' });
  link('jewel_e', 'cl_vol_1'); link('jewel_e', 'cl_vol_2'); link('cl_vol_1', 'cl_vol_not'); link('cl_vol_2', 'cl_vol_not');

  // 8. Razor Bleed & Speed Wheel (S-SE — Physical, Bleed & Crit)
  add({ id: 'cl_bld_1', name: 'Jagged Steel', kind: 'small', cluster: 'Bleed Wheel', x: 196, y: 318, stats: { incPhys: 18, bleedChance: 20 }, description: '+18% Physical Damage, +20% Bleed Chance.' });
  add({ id: 'cl_bld_2', name: 'Arterial Strike', kind: 'small', cluster: 'Bleed Wheel', x: 112, y: 335, stats: { ailmentEffect: 22, critMulti: 18 }, description: '+22% Ailment Effect, +18% Crit Multiplier.' });
  add({ id: 'cl_bld_not', name: 'Crimson Rupture', kind: 'notable', cluster: 'Bleed Wheel', x: 162, y: 388, stats: { incPhys: 38, bleedChance: 35, ailmentEffect: 35, explodeOnDeathPct: 8 }, description: '+38% Phys Damage, +35% Bleed, Bleeding foes explode for 8% Life.' });
  link('ring_sse', 'cl_bld_1'); link('ring_sse', 'cl_bld_2'); link('cl_bld_1', 'cl_bld_not'); link('cl_bld_2', 'cl_bld_not');

  // 9. Sanguine Constitution Wheel (South — Huge Life & Leech)
  add({ id: 'cl_life_1', name: 'Iron Vitality', kind: 'small', cluster: 'Vitality Wheel', x: -46, y: 352, stats: { incLife: 9, maxLife: 25 }, description: '+9% Max Life, +25 Max Life.' });
  add({ id: 'cl_life_2', name: 'Blood Drinker', kind: 'small', cluster: 'Vitality Wheel', x: 46, y: 352, stats: { incLife: 9, lifeLeechPct: 1.2, manaLeechPct: 0.8 }, description: '+9% Max Life, +1.2% Life Leech, +0.8% Mana Leech.' });
  add({ id: 'cl_life_not', name: 'Constitution of Blood', kind: 'notable', cluster: 'Vitality Wheel', x: 0, y: 412, stats: { incLife: 22, maxLife: 80, lifeRegen: 18, lifeLeechPct: 2.0 }, description: '+22% Max Life, +80 Max Life, +18 Life Regen, +2% Life Leech.' });
  link('jewel_s', 'cl_life_1'); link('jewel_s', 'cl_life_2'); link('cl_life_1', 'cl_life_not'); link('cl_life_2', 'cl_life_not');

  // 10. Executioner's Reach Wheel (S-SW — Melee, AoE & Armor)
  add({ id: 'cl_exe_1', name: 'Titanic Cleave', kind: 'small', cluster: 'Executioner Wheel', x: -112, y: 335, stats: { incMelee: 18, aoeRadius: 8 }, description: '+18% Melee Damage, +8% Area Radius.' });
  add({ id: 'cl_exe_2', name: 'Crushing Blow', kind: 'small', cluster: 'Executioner Wheel', x: -196, y: 318, stats: { incMelee: 18, flatPhys: 8 }, description: '+18% Melee Damage, +8 Flat Physical.' });
  add({ id: 'cl_exe_not', name: "Executioner's Reach", kind: 'notable', cluster: 'Executioner Wheel', x: -162, y: 388, stats: { incMelee: 42, aoeRadius: 20, moreDamage: 14 }, description: '+42% Melee Damage, +20% Area Radius, 14% More Damage.' });
  link('ring_ssw', 'cl_exe_1'); link('ring_ssw', 'cl_exe_2'); link('cl_exe_1', 'cl_exe_not'); link('cl_exe_2', 'cl_exe_not');

  // 11. Iron Bastion Wheel (SW — Resistances & Armor)
  add({ id: 'cl_arm_1', name: 'Gilded Plate', kind: 'small', cluster: 'Bastion Wheel', x: -322, y: 235, stats: { armor: 55, fireRes: 12, coldRes: 12 }, description: '+55 Armor, +12% Fire & Cold Res.' });
  add({ id: 'cl_arm_2', name: 'Unbroken Aegis', kind: 'small', cluster: 'Bastion Wheel', x: -375, y: 175, stats: { armor: 55, lightningRes: 12, chaosRes: 10 }, description: '+55 Armor, +12% Lightning, +10% Chaos Res.' });
  add({ id: 'cl_arm_not', name: 'Aegis of the Crucible', kind: 'notable', cluster: 'Bastion Wheel', x: -395, y: 255, stats: { armor: 140, fireRes: 18, coldRes: 18, lightningRes: 18, maxLife: 55 }, description: '+140 Armor, +18% All Elemental Res, +55 Max Life.' });
  link('jewel_w', 'cl_arm_1'); link('jewel_w', 'cl_arm_2'); link('cl_arm_1', 'cl_arm_not'); link('cl_arm_2', 'cl_arm_not');

  // 12. Colossal AoE Wheel (West — Massive Area & Double Strike)
  add({ id: 'cl_aoe_1', name: 'Seismic Force', kind: 'small', cluster: 'Seismic Wheel', x: -392, y: -44, stats: { aoeRadius: 12, incAoeDamage: 16 }, description: '+12% Area Radius, +16% Area Damage.' });
  add({ id: 'cl_aoe_2', name: 'Shockwave Tempo', kind: 'small', cluster: 'Seismic Wheel', x: -392, y: 44, stats: { attackSpeed: 9, incAoeDamage: 16 }, description: '+9% Attack Speed, +16% Area Damage.' });
  add({ id: 'cl_aoe_not', name: 'Cataclysmic Pulse', kind: 'notable', cluster: 'Seismic Wheel', x: -454, y: 0, stats: { aoeRadius: 28, incAoeDamage: 38, doubleCastChance: 16 }, description: '+28% Area Radius, +38% Area Damage, +16% Double-Cast Echo Chance.' });
  link('ring_ww', 'cl_aoe_1'); link('ring_ww', 'cl_aoe_2'); link('cl_aoe_1', 'cl_aoe_not'); link('cl_aoe_2', 'cl_aoe_not');

  // === 8 BUILD-DEFINING OUTER KEYSTONES (with genuine ARPG trade-offs!) ===
  add({
    id: 'ks_crimson_detonation',
    name: 'Ashen Obliteration',
    kind: 'keystone',
    x: -468,
    y: -292,
    stats: { explodeOnDeathPct: 20, aoeRadius: 25, incLife: -12 },
    description: 'Slain enemies violently detonate for +20% of their Max Life in a wide shockwave; +25% Area Radius.',
    downside: '12% Reduced Maximum Life.',
  });
  link('cl_fire_not', 'ks_crimson_detonation');

  add({
    id: 'ks_elemental_overload',
    name: 'Elemental Overload',
    kind: 'keystone',
    x: -225,
    y: -435,
    stats: { moreDamage: 38, ailmentEffect: 35, critMulti: -80 },
    description: '38% More Elemental & Spell Damage and +35% Ailment Effect.',
    downside: '-80% Critical Strike Multiplier (favors non-crit & ailment builds).',
  });
  link('cl_cold_not', 'ks_elemental_overload');

  add({
    id: 'ks_ancestral_echo',
    name: 'Ancestral Echo',
    kind: 'keystone',
    x: 225,
    y: -435,
    stats: { doubleCastChance: 65, chainCount: 1, moreDamage: -12 },
    description: '+65% Chance for all skills to instantly echo-cast a second time; +1 Chain.',
    downside: '12% Less Hit Damage per individual cast.',
  });
  link('cl_lit_not', 'ks_ancestral_echo');

  add({
    id: 'ks_point_blank',
    name: 'Prism Cascade',
    kind: 'keystone',
    x: 472,
    y: -292,
    stats: { extraProjectiles: 3, forkCount: 1, pierceCount: 2, moreAoeRadius: -20 },
    description: '+3 Additional Projectiles, +1 Fork, and +2 Pierce on all projectile skills.',
    downside: '20% Less Area of Effect Radius.',
  });
  link('cl_proj_not', 'ks_point_blank');

  add({
    id: 'ks_cast_on_crit',
    name: 'Maelstrom Trigger',
    kind: 'keystone',
    x: 530,
    y: 0,
    stats: { castOnCritEnabled: 1, flatCritChance: 3.5, moreAttackCastSpeed: 18, incLife: -15 },
    description: 'All Critical Strikes automatically trigger your Secondary Skill; +3.5% Base Crit & 18% More Speed.',
    downside: '15% Reduced Maximum Life.',
  });
  link('cl_crit_not', 'ks_cast_on_crit');

  add({
    id: 'ks_returning_blades',
    name: 'Nimis Orbit',
    kind: 'keystone',
    x: 475,
    y: 300,
    stats: { projectileReturn: 1, randomProjectileDirections: 1, moreDamage: 24 },
    description: 'Projectiles fire in random directions across 360 degrees and return back to you; 24% More Damage.',
    downside: 'Projectiles fire in random 360-degree directions instead of aimed cone.',
  });
  link('cl_vol_not', 'ks_returning_blades');

  add({
    id: 'ks_vaal_pact',
    name: 'Vaal Pact',
    kind: 'keystone',
    x: -225,
    y: 438,
    stats: { lifeLeechPct: 6.5, moreAttackCastSpeed: 15, lifeRegen: -25 },
    description: '+6.5% Instant Life Leech on hit and 15% More Attack & Cast Speed.',
    downside: 'Life Regeneration is heavily suppressed (-25/s).',
  });
  link('cl_exe_not', 'ks_vaal_pact');

  add({
    id: 'ks_juggernaut_titan',
    name: 'Titan of the Crucible',
    kind: 'keystone',
    x: -475,
    y: 300,
    stats: { incLife: 32, armor: 220, aoeRadius: 30, moveSpeed: -12 },
    description: '+32% Maximum Life, +220 Armor, and +30% Area of Effect Radius.',
    downside: '12% Reduced Movement Speed.',
  });
  link('cl_arm_not', 'ks_juggernaut_titan');

  // Extra cross-web treasure/utility clusters for rich pathing variety!
  add({ id: 'cl_loot_1', name: 'Reliquary Greed', kind: 'small', cluster: 'Reliquary Fortune', x: -245, y: 15, stats: { itemRarity: 18, itemQuantity: 6 }, description: '+18% Item Rarity, +6% Item Quantity.' });
  add({ id: 'cl_loot_not', name: 'Gilded Harvester', kind: 'notable', cluster: 'Reliquary Fortune', x: -245, y: -42, stats: { itemQuantity: 15, itemRarity: 40, incDamage: 16 }, description: '+15% Item Quantity, +40% Item Rarity, +16% Damage.' });
  link('hw_vo1', 'cl_loot_1'); link('cl_loot_1', 'cl_loot_not'); link('cl_loot_not', 'out_nw1');

  add({ id: 'cl_haste_1', name: 'Quicksilver Veins', kind: 'small', cluster: 'Quicksilver', x: 245, y: 15, stats: { moveSpeed: 10, attackCastSpeed: 8 }, description: '+10% Move Speed, +8% Speed.' });
  add({ id: 'cl_haste_not', name: 'Phantom Accelerator', kind: 'notable', cluster: 'Quicksilver', x: 245, y: -42, stats: { moveSpeed: 18, moreAttackCastSpeed: 14, evasion: 80 }, description: '+18% Move Speed, 14% More Speed, +80 Evasion.' });
  link('hw_so1', 'cl_haste_1'); link('cl_haste_1', 'cl_haste_not'); link('cl_haste_not', 'out_ne1');

  // === 4 INNER-MID POCKET CLUSTERS (Dense early-to-mid build specialization) ===
  add({ id: 'pk_nw_1', name: 'Ashen Barrier', kind: 'small', cluster: 'Sanctum Pocket', x: -82, y: -186, stats: { maxWard: 24, incEnergyShield: 8, fireRes: 10 }, description: '+24 Max Energy Shield, +8% Increased ES, +10% Fire Res.' });
  add({ id: 'pk_nw_not', name: 'Hallowed Pyre', kind: 'notable', cluster: 'Sanctum Pocket', x: -136, y: -162, stats: { incFire: 28, maxWard: 45, maxMana: 35, lifeRegen: 10 }, description: '+28% Fire Damage, +45 Max Energy Shield, +35 Max Mana, +10 Life Regen/s.' });
  link('out_n1', 'pk_nw_1'); link('pk_nw_1', 'pk_nw_not'); link('pk_nw_not', 'ring_nnw');

  add({ id: 'pk_ne_1', name: 'Static Focus', kind: 'small', cluster: 'Tempest Pocket', x: 82, y: -186, stats: { critChance: 22, castSpeed: 7, lightningRes: 10 }, description: '+22% Crit Chance, +7% Cast Speed, +10% Lightning Res.' });
  add({ id: 'pk_ne_not', name: 'Arcane Surge', kind: 'notable', cluster: 'Tempest Pocket', x: 136, y: -162, stats: { incLightning: 28, castSpeed: 14, maxWard: 42, incManaRegen: 32 }, description: '+28% Lightning Damage, +14% Cast Speed, +42 Max Energy Shield, +32% Mana Regen.' });
  link('out_n1', 'pk_ne_1'); link('pk_ne_1', 'pk_ne_not'); link('pk_ne_not', 'ring_nne');

  // Dedicated Mid-Ring Mana & Energy Shield Wellspring Notables (accessible from all 4 quadrants!)
  add({ id: 'cl_mana_nw_not', name: 'Font of Arcana', kind: 'notable', cluster: 'Mana Wellspring', x: -212, y: -196, stats: { maxMana: 55, incMana: 20, incManaRegen: 45, incEnergyShield: 16 }, description: '+55 Max Mana, +20% Max Mana, +45% Mana Regen, +16% Energy Shield.' });
  link('pk_nw_not', 'cl_mana_nw_not'); link('cl_mana_nw_not', 'jewel_nw'); link('cl_mana_nw_not', 'ring_nnw');

  add({ id: 'cl_mana_ne_not', name: 'Dreamer Conduit', kind: 'notable', cluster: 'Mana Wellspring', x: 212, y: -196, stats: { maxMana: 55, reducedManaCost: 14, castSpeed: 12, maxWard: 48 }, description: '+55 Max Mana, 14% Reduced Mana Cost, +12% Cast Speed, +48 Max Energy Shield.' });
  link('pk_ne_not', 'cl_mana_ne_not'); link('cl_mana_ne_not', 'jewel_ne'); link('cl_mana_ne_not', 'ring_nne');

  add({ id: 'cl_mana_sw_not', name: 'Spirit Siphon', kind: 'notable', cluster: 'Mana Wellspring', x: -222, y: 186, stats: { maxMana: 45, manaLeechPct: 2.0, reducedManaCost: 12, attackSpeed: 10 }, description: '+45 Max Mana, +2% Mana Leech on Hit, 12% Reduced Mana Cost, +10% Attack Speed.' });
  link('out_w1', 'cl_mana_sw_not'); link('cl_mana_sw_not', 'ring_ssw');

  add({ id: 'cl_mana_se_not', name: 'Essence Sap', kind: 'notable', cluster: 'Mana Wellspring', x: 222, y: 186, stats: { maxMana: 45, manaLeechPct: 2.0, incManaRegen: 35, attackSpeed: 10 }, description: '+45 Max Mana, +2% Mana Leech on Hit, +35% Mana Regen, +10% Attack Speed.' });
  link('out_e1', 'cl_mana_se_not'); link('cl_mana_se_not', 'ring_sse');

  add({ id: 'pk_sw_1', name: 'Tempered Blood', kind: 'small', cluster: 'Crucible Pocket', x: -84, y: 228, stats: { maxLife: 28, armor: 40 }, description: '+28 Max Life, +40 Armor.' });
  add({ id: 'pk_sw_not', name: 'Crucible Veteran', kind: 'notable', cluster: 'Crucible Pocket', x: -124, y: 185, stats: { incLife: 12, armor: 85, incPhys: 26 }, description: '+12% Max Life, +85 Armor, +26% Physical Damage.' });
  link('out_s1', 'pk_sw_1'); link('pk_sw_1', 'pk_sw_not'); link('pk_sw_not', 'ring_ssw');

  add({ id: 'pk_se_1', name: 'Venomous Edge', kind: 'small', cluster: 'Nightshade Pocket', x: 84, y: 228, stats: { incChaos: 16, chaosRes: 10 }, description: '+16% Chaos Damage, +10% Chaos Resistance.' });
  add({ id: 'pk_se_not', name: 'Nightshade Fang', kind: 'notable', cluster: 'Nightshade Pocket', x: 124, y: 185, stats: { incChaos: 34, critMulti: 28, lifeLeechPct: 1.4 }, description: '+34% Chaos Damage, +28% Crit Multi, +1.4% Life Leech.' });
  link('out_s1', 'pk_se_1'); link('pk_se_1', 'pk_se_not'); link('pk_se_not', 'ring_sse');

  // ============================================================================
  // === GRAND OUTER HIGHWAY RING (6 Outer Jewel Sockets + 12 Ring Stations) ===
  // Coordinate expansion: x in [-920, 920], y in [-780, 780]
  // ============================================================================
  const outerJewels: { id: string; name: string; x: number; y: number }[] = [
    { id: 'jewel_outer_n', name: 'Grand Abyssal Socket', x: 0, y: -535 },
    { id: 'jewel_outer_nw', name: 'Grand Abyssal Socket', x: -570, y: -360 },
    { id: 'jewel_outer_ne', name: 'Grand Abyssal Socket', x: 570, y: -360 },
    { id: 'jewel_outer_sw', name: 'Grand Abyssal Socket', x: -570, y: 360 },
    { id: 'jewel_outer_se', name: 'Grand Abyssal Socket', x: 570, y: 360 },
    { id: 'jewel_outer_s', name: 'Grand Abyssal Socket', x: 0, y: 535 },
  ];
  for (const j of outerJewels) {
    add({
      id: j.id,
      name: j.name,
      kind: 'jewel',
      x: j.x,
      y: j.y,
      stats: { incDamage: 10 },
      description: 'Outer Grand Jewel Socket. Allocate to socket a Passive Jewel and grant +10% Damage.',
    });
  }

  // Grand Outer Perimeter Waypoints (between outer jewel sockets)
  add({ id: 'gr_nnw', name: 'Frostspire Highway', kind: 'small', x: -315, y: -505, stats: { incCold: 16, coldRes: 12 }, description: '+16% Cold Damage, +12% Cold Resistance.' });
  add({ id: 'gr_nne', name: 'Thunderhead Highway', kind: 'small', x: 315, y: -505, stats: { incLightning: 16, lightningRes: 12 }, description: '+16% Lightning Damage, +12% Lightning Resistance.' });
  add({ id: 'gr_wnw', name: 'Cindercrest Highway', kind: 'small', x: -620, y: -175, stats: { incFire: 16, incAoeDamage: 14 }, description: '+16% Fire Damage, +14% Area Damage.' });
  add({ id: 'gr_w', name: 'Monolith Gate', kind: 'notable', cluster: 'Western Frontier', x: -655, y: 0, stats: { incLife: 12, aoeRadius: 16, armor: 90 }, description: '+12% Max Life, +16% Area Radius, +90 Armor.' });
  add({ id: 'gr_wsw', name: 'Ironbound Highway', kind: 'small', x: -620, y: 175, stats: { maxLife: 32, armor: 55 }, description: '+32 Max Life, +55 Armor.' });
  add({ id: 'gr_ene', name: 'Windrunner Highway', kind: 'small', x: 620, y: -175, stats: { incProjectile: 16, moveSpeed: 8 }, description: '+16% Projectile Damage, +8% Move Speed.' });
  add({ id: 'gr_e', name: 'Eclipse Gate', kind: 'notable', cluster: 'Eastern Frontier', x: 655, y: 0, stats: { critChance: 35, critMulti: 30, attackCastSpeed: 10 }, description: '+35% Crit Chance, +30% Crit Multi, +10% Speed.' });
  add({ id: 'gr_ese', name: 'Shadowstep Highway', kind: 'small', x: 620, y: 175, stats: { evasion: 60, attackCastSpeed: 8 }, description: '+60 Evasion, +8% Speed.' });
  add({ id: 'gr_ssw', name: 'Warlord Highway', kind: 'small', x: -315, y: 505, stats: { incMelee: 18, maxLife: 30 }, description: '+18% Melee Damage, +30 Max Life.' });
  add({ id: 'gr_sse', name: 'Reaver Highway', kind: 'small', x: 315, y: 505, stats: { incPhys: 18, critMulti: 18 }, description: '+18% Physical Damage, +18% Crit Multi.' });

  // Outer Perimeter Ring Connections (full 360-degree outer highway!)
  link('jewel_outer_n', 'gr_nnw'); link('gr_nnw', 'jewel_outer_nw');
  link('jewel_outer_nw', 'gr_wnw'); link('gr_wnw', 'gr_w'); link('gr_w', 'gr_wsw'); link('gr_wsw', 'jewel_outer_sw');
  link('jewel_outer_sw', 'gr_ssw'); link('gr_ssw', 'jewel_outer_s');
  link('jewel_outer_s', 'gr_sse'); link('gr_sse', 'jewel_outer_se');
  link('jewel_outer_se', 'gr_ese'); link('gr_ese', 'gr_e'); link('gr_e', 'gr_ene'); link('gr_ene', 'jewel_outer_ne');
  link('jewel_outer_ne', 'gr_nne'); link('gr_nne', 'jewel_outer_n');

  // Radial Bridge Nodes connecting the Mid Web cleanly out to the Grand Outer Highway
  add({ id: 'br_n', name: 'Astral Spire', kind: 'small', x: 0, y: -474, stats: { incSpell: 16, maxWard: 28, maxMana: 30 }, description: '+16% Spell Damage, +28 Max Energy Shield, +30 Max Mana.' });
  link('cl_arc_not', 'br_n'); link('br_n', 'jewel_outer_n');

  add({ id: 'br_s', name: 'Sanguine Pillar', kind: 'small', x: 0, y: 474, stats: { incLife: 9, maxLife: 30 }, description: '+9% Max Life, +30 Max Life.' });
  link('cl_life_not', 'br_s'); link('br_s', 'jewel_outer_s');

  add({ id: 'br_w', name: 'Seismic Causeway', kind: 'small', x: -554, y: 0, stats: { incAoeDamage: 16, maxLife: 28 }, description: '+16% Area Damage, +28 Max Life.' });
  link('cl_aoe_not', 'br_w'); link('br_w', 'gr_w');

  link('ks_cast_on_crit', 'gr_e');
  link('ks_crimson_detonation', 'jewel_outer_nw');
  link('ks_elemental_overload', 'gr_nnw');
  link('ks_ancestral_echo', 'gr_nne');
  link('ks_point_blank', 'jewel_outer_ne');
  link('ks_returning_blades', 'jewel_outer_se');
  link('ks_vaal_pact', 'gr_ssw');
  link('ks_juggernaut_titan', 'jewel_outer_sw');
  link('cl_bld_not', 'gr_sse');

  // ============================================================================
  // === 12 GRAND OUTER SPECIALIZED CLUSTER WHEELS (48+ High-Impact Nodes) ===
  // ============================================================================

  // 13. Sovereign Energy Shield, Mana & Spell Wheel (Far North)
  add({ id: 'ow_n_1', name: 'Aether Conduit', kind: 'small', cluster: 'Sovereign Arcana', x: -64, y: -612, stats: { incSpell: 18, maxWard: 36, incEnergyShield: 12 }, description: '+18% Spell Damage, +36 Max Energy Shield, +12% Increased ES.' });
  add({ id: 'ow_n_2', name: 'Echoing Glyph', kind: 'small', cluster: 'Sovereign Arcana', x: 64, y: -612, stats: { incSpell: 18, doubleCastChance: 10, maxMana: 38 }, description: '+18% Spell Damage, +10% Double-Cast Echo, +38 Max Mana.' });
  add({ id: 'ow_n_3', name: 'Astrolabe Focus', kind: 'small', cluster: 'Sovereign Arcana', x: 0, y: -626, stats: { aoeRadius: 12, maxWard: 40, incManaRegen: 28 }, description: '+12% Area Radius, +40 Max Energy Shield, +28% Mana Regen.' });
  add({ id: 'ow_n_not', name: 'Archmage Dominion', kind: 'notable', cluster: 'Sovereign Arcana', x: 0, y: -684, stats: { incSpell: 45, maxWard: 100, incEnergyShield: 20, maxMana: 85, skillLevelAll: 1, doubleCastChance: 16 }, description: '+1 All Skill Levels, +45% Spell Damage, +100 Max ES (+20% ES), +85 Max Mana, +16% Echo Cast.' });
  link('jewel_outer_n', 'ow_n_1'); link('jewel_outer_n', 'ow_n_2'); link('jewel_outer_n', 'ow_n_3');
  link('ow_n_1', 'ow_n_not'); link('ow_n_2', 'ow_n_not'); link('ow_n_3', 'ow_n_not');

  // 14. Absolute Zero Wheel (Far N-NW)
  add({ id: 'ow_nnw_1', name: 'Permafrost Core', kind: 'small', cluster: 'Absolute Zero', x: -378, y: -582, stats: { incCold: 18, physToColdPct: 25 }, description: '+18% Cold Damage, 25% Physical Converted to Cold.' });
  add({ id: 'ow_nnw_2', name: 'Glacial Lance', kind: 'small', cluster: 'Absolute Zero', x: -264, y: -592, stats: { incCold: 18, chillChance: 22 }, description: '+18% Cold Damage, +22% Chill Chance.' });
  add({ id: 'ow_nnw_not', name: 'Heart of Winter', kind: 'notable', cluster: 'Absolute Zero', x: -332, y: -658, stats: { incCold: 44, physToColdPct: 25, critMulti: 36, coldRes: 20 }, description: '+44% Cold Damage, 25% Phys to Cold, +36% Crit Multi, +20% Cold Res.' });
  link('gr_nnw', 'ow_nnw_1'); link('gr_nnw', 'ow_nnw_2'); link('ow_nnw_1', 'ow_nnw_not'); link('ow_nnw_2', 'ow_nnw_not');

  // 15. Infernal Cataclysm Wheel (Far NW)
  add({ id: 'ow_nw_1', name: 'Cinder Torrent', kind: 'small', cluster: 'Infernal Cataclysm', x: -662, y: -405, stats: { incFire: 18, physToFirePct: 25 }, description: '+18% Fire Damage, 25% Physical Converted to Fire.' });
  add({ id: 'ow_nw_2', name: 'Blazing Detonator', kind: 'small', cluster: 'Infernal Cataclysm', x: -598, y: -468, stats: { incFire: 18, igniteChance: 22 }, description: '+18% Fire Damage, +22% Ignite Chance.' });
  add({ id: 'ow_nw_not', name: 'Solar Supernova', kind: 'notable', cluster: 'Infernal Cataclysm', x: -685, y: -482, stats: { incFire: 46, physToFirePct: 25, explodeOnDeathPct: 10, aoeRadius: 18 }, description: '+46% Fire Damage, 25% Phys to Fire, +10% Death Explosion, +18% Area Radius.' });
  link('jewel_outer_nw', 'ow_nw_1'); link('jewel_outer_nw', 'ow_nw_2'); link('ow_nw_1', 'ow_nw_not'); link('ow_nw_2', 'ow_nw_not');

  // 16. Worldshaker Tremor Wheel (Far West)
  add({ id: 'ow_w_1', name: 'Tectonic Plate', kind: 'small', cluster: 'Worldshaker', x: -735, y: -62, stats: { aoeRadius: 14, incAoeDamage: 20 }, description: '+14% Area Radius, +20% Area Damage.' });
  add({ id: 'ow_w_2', name: 'Aftershock Rhythm', kind: 'small', cluster: 'Worldshaker', x: -735, y: 62, stats: { doubleCastChance: 12, incAoeDamage: 20 }, description: '+12% Echo Cast Chance, +20% Area Damage.' });
  add({ id: 'ow_w_3', name: 'Molten Earth', kind: 'small', cluster: 'Worldshaker', x: -748, y: 0, stats: { maxLife: 40, armor: 65 }, description: '+40 Max Life, +65 Armor.' });
  add({ id: 'ow_w_not', name: 'Worldshaker Dominion', kind: 'notable', cluster: 'Worldshaker', x: -815, y: 0, stats: { aoeRadius: 30, incAoeDamage: 48, doubleCastChance: 18, maxLife: 65 }, description: '+30% Area Radius, +48% Area Damage, +18% Echo Cast, +65 Max Life.' });
  link('gr_w', 'ow_w_1'); link('gr_w', 'ow_w_2'); link('gr_w', 'ow_w_3');
  link('ow_w_1', 'ow_w_not'); link('ow_w_2', 'ow_w_not'); link('ow_w_3', 'ow_w_not');

  // 17. Obsidian Fortress Wheel (Far SW)
  add({ id: 'ow_sw_1', name: 'Adamant Bulwark', kind: 'small', cluster: 'Obsidian Fortress', x: -662, y: 405, stats: { armor: 85, fireRes: 14, coldRes: 14 }, description: '+85 Armor, +14% Fire & Cold Resistance.' });
  add({ id: 'ow_sw_2', name: 'Void-Tempered Steel', kind: 'small', cluster: 'Obsidian Fortress', x: -598, y: 468, stats: { armor: 85, lightningRes: 14, chaosRes: 16 }, description: '+85 Armor, +14% Lightning & +16% Chaos Resistance.' });
  add({ id: 'ow_sw_not', name: 'Unbreakable Citadel', kind: 'notable', cluster: 'Obsidian Fortress', x: -685, y: 482, stats: { armor: 220, incLife: 16, fireRes: 18, coldRes: 18, lightningRes: 18, chaosRes: 18 }, description: '+220 Armor, +16% Max Life, +18% All Elemental & Chaos Resistances.' });
  link('jewel_outer_sw', 'ow_sw_1'); link('jewel_outer_sw', 'ow_sw_2'); link('ow_sw_1', 'ow_sw_not'); link('ow_sw_2', 'ow_sw_not');

  // 18. Colossus Breaker Wheel (Far S-SW)
  add({ id: 'ow_ssw_1', name: 'Shattering Blow', kind: 'small', cluster: 'Colossus Breaker', x: -378, y: 582, stats: { incMelee: 22, flatPhys: 12 }, description: '+22% Melee Damage, +12 Flat Physical Damage.' });
  add({ id: 'ow_ssw_2', name: 'Heavy Impact', kind: 'small', cluster: 'Colossus Breaker', x: -264, y: 592, stats: { incMelee: 22, aoeRadius: 12 }, description: '+22% Melee Damage, +12% Area Radius.' });
  add({ id: 'ow_ssw_not', name: 'Colossus Cleaver', kind: 'notable', cluster: 'Colossus Breaker', x: -332, y: 658, stats: { incMelee: 50, flatPhys: 24, moreDamage: 16, lifeLeechPct: 1.5 }, description: '+50% Melee Damage, +24 Flat Physical, 16% More Damage, +1.5% Life Leech.' });
  link('gr_ssw', 'ow_ssw_1'); link('gr_ssw', 'ow_ssw_2'); link('ow_ssw_1', 'ow_ssw_not'); link('ow_ssw_2', 'ow_ssw_not');

  // 19. Immortal Bloodline Wheel (Far South)
  add({ id: 'ow_s_1', name: 'Crimson Vessel', kind: 'small', cluster: 'Immortal Bloodline', x: -64, y: 612, stats: { incLife: 10, maxLife: 40 }, description: '+10% Max Life, +40 Flat Max Life.' });
  add({ id: 'ow_s_2', name: 'Undying Pulse', kind: 'small', cluster: 'Immortal Bloodline', x: 64, y: 612, stats: { incLife: 10, lifeRegen: 16 }, description: '+10% Max Life, +16 Life Regen/s.' });
  add({ id: 'ow_s_3', name: 'Vital Surge', kind: 'small', cluster: 'Immortal Bloodline', x: 0, y: 626, stats: { lifeLeechPct: 1.6, chaosRes: 12 }, description: '+1.6% Life Leech, +12% Chaos Resistance.' });
  add({ id: 'ow_s_not', name: 'Heart of the Immortal', kind: 'notable', cluster: 'Immortal Bloodline', x: 0, y: 684, stats: { incLife: 28, maxLife: 110, lifeRegen: 26, lifeLeechPct: 2.2 }, description: '+28% Max Life, +110 Flat Life, +26 Life Regen/s, +2.2% Life Leech.' });
  link('jewel_outer_s', 'ow_s_1'); link('jewel_outer_s', 'ow_s_2'); link('jewel_outer_s', 'ow_s_3');
  link('ow_s_1', 'ow_s_not'); link('ow_s_2', 'ow_s_not'); link('ow_s_3', 'ow_s_not');

  // 20. Rending Slaughter Wheel (Far S-SE)
  add({ id: 'ow_sse_1', name: 'Serrated Edge', kind: 'small', cluster: 'Rending Slaughter', x: 264, y: 592, stats: { incPhys: 20, bleedChance: 22 }, description: '+20% Physical Damage, +22% Bleed Chance.' });
  add({ id: 'ow_sse_2', name: 'Hemorrhage Flow', kind: 'small', cluster: 'Rending Slaughter', x: 378, y: 582, stats: { ailmentEffect: 25, critMulti: 22 }, description: '+25% Ailment Effect, +22% Crit Multiplier.' });
  add({ id: 'ow_sse_not', name: 'Bloodletter Savagery', kind: 'notable', cluster: 'Rending Slaughter', x: 332, y: 658, stats: { incPhys: 48, bleedChance: 35, critMulti: 40, explodeOnDeathPct: 10 }, description: '+48% Phys Damage, +35% Bleed, +40% Crit Multi, +10% Death Explosion.' });
  link('gr_sse', 'ow_sse_1'); link('gr_sse', 'ow_sse_2'); link('ow_sse_1', 'ow_sse_not'); link('ow_sse_2', 'ow_sse_not');

  // 21. Endless Salvo Wheel (Far SE — synergizes directly with Nimis Orbit & unlimited projectiles!)
  add({ id: 'ow_se_1', name: 'Twin Quivers', kind: 'small', cluster: 'Endless Salvo', x: 598, y: 468, stats: { extraProjectiles: 1, incProjectile: 18 }, description: '+1 Additional Projectile, +18% Projectile Damage.' });
  add({ id: 'ow_se_2', name: 'Hurricane Draw', kind: 'small', cluster: 'Endless Salvo', x: 662, y: 405, stats: { attackSpeed: 12, pierceCount: 2 }, description: '+12% Attack Speed, +2 Pierce.' });
  add({ id: 'ow_se_not', name: 'Skyfall Barrage', kind: 'notable', cluster: 'Endless Salvo', x: 685, y: 482, stats: { extraProjectiles: 3, chainCount: 1, attackSpeed: 16, moveSpeed: 10 }, description: '+3 Additional Projectiles, +1 Chain, +16% Attack Speed, +10% Move Speed.' });
  link('jewel_outer_se', 'ow_se_1'); link('jewel_outer_se', 'ow_se_2'); link('ow_se_1', 'ow_se_not'); link('ow_se_2', 'ow_se_not');

  // 22. Nightblade Execution Wheel (Far East)
  add({ id: 'ow_e_1', name: 'Shadow Precision', kind: 'small', cluster: 'Nightblade Execution', x: 735, y: -62, stats: { critChance: 32, critMulti: 20 }, description: '+32% Crit Chance, +20% Crit Multiplier.' });
  add({ id: 'ow_e_2', name: 'Phantom Reflex', kind: 'small', cluster: 'Nightblade Execution', x: 735, y: 62, stats: { evasion: 75, attackCastSpeed: 10 }, description: '+75 Evasion, +10% Attack & Cast Speed.' });
  add({ id: 'ow_e_3', name: 'Void Infused Blade', kind: 'small', cluster: 'Nightblade Execution', x: 748, y: 0, stats: { incChaos: 22, flatChaos: 14 }, description: '+22% Chaos Damage, +14 Flat Chaos Damage.' });
  add({ id: 'ow_e_not', name: 'Nightblade Sovereign', kind: 'notable', cluster: 'Nightblade Execution', x: 815, y: 0, stats: { flatCritChance: 2.5, critChance: 55, critMulti: 55, attackCastSpeed: 12 }, description: '+2.5% Base Crit Chance, +55% Crit Chance, +55% Crit Multi, +12% Speed.' });
  link('gr_e', 'ow_e_1'); link('gr_e', 'ow_e_2'); link('gr_e', 'ow_e_3');
  link('ow_e_1', 'ow_e_not'); link('ow_e_2', 'ow_e_not'); link('ow_e_3', 'ow_e_not');

  // 23. Arrowstorm Horizon Wheel (Far NE — Projectiles, Fork & Pierce)
  add({ id: 'ow_ne_1', name: 'Splitting Barbs', kind: 'small', cluster: 'Arrowstorm Horizon', x: 598, y: -468, stats: { extraProjectiles: 1, forkCount: 1 }, description: '+1 Additional Projectile, +1 Fork.' });
  add({ id: 'ow_ne_2', name: 'Gale Piercer', kind: 'small', cluster: 'Arrowstorm Horizon', x: 662, y: -405, stats: { incProjectile: 20, pierceCount: 2 }, description: '+20% Projectile Damage, +2 Pierce.' });
  add({ id: 'ow_ne_not', name: 'Horizon Volley', kind: 'notable', cluster: 'Arrowstorm Horizon', x: 685, y: -482, stats: { extraProjectiles: 2, forkCount: 1, pierceCount: 2, incProjectile: 42 }, description: '+2 Additional Projectiles, +1 Fork, +2 Pierce, +42% Projectile Damage.' });
  link('jewel_outer_ne', 'ow_ne_1'); link('jewel_outer_ne', 'ow_ne_2'); link('ow_ne_1', 'ow_ne_not'); link('ow_ne_2', 'ow_ne_not');

  // 24. Voltaic Sovereign Wheel (Far N-NE)
  add({ id: 'ow_nne_1', name: 'High Voltage', kind: 'small', cluster: 'Voltaic Sovereign', x: 264, y: -592, stats: { incLightning: 18, physToLightningPct: 25 }, description: '+18% Lightning Damage, 25% Physical Converted to Lightning.' });
  add({ id: 'ow_nne_2', name: 'Conductive Arc', kind: 'small', cluster: 'Voltaic Sovereign', x: 378, y: -582, stats: { incLightning: 18, shockChance: 24 }, description: '+18% Lightning Damage, +24% Shock Chance.' });
  add({ id: 'ow_nne_not', name: 'Stormlord Conduit', kind: 'notable', cluster: 'Voltaic Sovereign', x: 332, y: -658, stats: { incLightning: 46, physToLightningPct: 25, chainCount: 2, shockChance: 35 }, description: '+46% Lightning Damage, 25% Phys to Lightning, +2 Additional Chains, +35% Shock.' });
  link('gr_nne', 'ow_nne_1'); link('gr_nne', 'ow_nne_2'); link('ow_nne_1', 'ow_nne_not'); link('ow_nne_2', 'ow_nne_not');

  // ============================================================================
  // === 8 OUTER PINNACLE KEYSTONES (Grand Perimeter Build-Definers!) ===
  // ============================================================================
  add({
    id: 'ks_sovereign_overcharge',
    name: 'Sovereign Overcharge',
    kind: 'keystone',
    x: 0,
    y: -762,
    stats: { skillLevelAll: 2, moreDamage: 24, maxWard: 120, incEnergyShield: 25, maxMana: 110, incLife: -15 },
    description: '+2 to Level of All Active Skills, 24% More Damage, +120 Max Energy Shield (+25% ES), and +110 Max Mana.',
    downside: '15% Reduced Maximum Life.',
  });
  link('ow_n_not', 'ks_sovereign_overcharge');

  add({
    id: 'ks_thousand_arrows',
    name: 'Thousand-Arrow Tempest',
    kind: 'keystone',
    x: 770,
    y: -545,
    stats: { extraProjectiles: 5, forkCount: 1, chainCount: 1, moreDamage: -14 },
    description: '+5 Additional Projectiles, +1 Fork, and +1 Chain on all projectile skills.',
    downside: '14% Less Hit Damage per individual projectile.',
  });
  link('ow_ne_not', 'ks_thousand_arrows');

  add({
    id: 'ks_heart_of_void',
    name: 'Heart of the Void',
    kind: 'keystone',
    x: 905,
    y: 0,
    stats: { fireToChaosPct: 50, incChaos: 55, chaosRes: 30, moreDamage: 26, fireRes: -18, coldRes: -18, lightningRes: -18 },
    description: '50% of Fire Damage Converted to Chaos, +55% Chaos Damage, +30% Chaos Res, 26% More Damage.',
    downside: '-18% to All Elemental Resistances.',
  });
  link('ow_e_not', 'ks_heart_of_void');

  add({
    id: 'ks_phantom_omnislash',
    name: 'Phantom Velocity',
    kind: 'keystone',
    x: 770,
    y: 545,
    stats: { moreAttackCastSpeed: 32, moveSpeed: 24, evasion: 160, incLife: -15, armor: -80 },
    description: '32% More Attack & Cast Speed, +24% Movement Speed, and +160 Evasion.',
    downside: '15% Reduced Maximum Life and -80 Armor.',
  });
  link('ow_se_not', 'ks_phantom_omnislash');

  add({
    id: 'ks_blood_sanctuary',
    name: 'Blood Magic Sanctuary',
    kind: 'keystone',
    x: 0,
    y: 762,
    stats: { incLife: 45, maxLife: 160, lifeRegen: 38, reducedManaCost: 40, maxWard: -120 },
    description: '+45% Maximum Life, +160 Flat Life, +38 Life Regen/s, and 40% Reduced Mana Cost.',
    downside: 'Drains Maximum Energy Shield (-120 Energy Shield).',
  });
  link('ow_s_not', 'ks_blood_sanctuary');

  add({
    id: 'ks_fortress_colossus',
    name: 'Iron Sovereign',
    kind: 'keystone',
    x: -770,
    y: 545,
    stats: { armor: 360, incLife: 24, fireRes: 20, coldRes: 20, lightningRes: 20, moveSpeed: -14 },
    description: '+360 Armor, +24% Maximum Life, and +20% to All Elemental Resistances.',
    downside: '14% Reduced Movement Speed.',
  });
  link('ow_sw_not', 'ks_fortress_colossus');

  add({
    id: 'ks_world_eater',
    name: 'World-Eater Cataclysm',
    kind: 'keystone',
    x: -905,
    y: 0,
    stats: { aoeRadius: 42, moreDamage: 34, explodeOnDeathPct: 16, moreAttackCastSpeed: -14 },
    description: '+42% Area of Effect Radius, 34% More Damage, and Slain foes explode for 16% Max Life.',
    downside: '14% Less Attack & Cast Speed.',
  });
  link('ow_w_not', 'ks_world_eater');

  add({
    id: 'ks_eclipse_ascendant',
    name: 'Eclipse Ascendant',
    kind: 'keystone',
    x: -770,
    y: -545,
    stats: { itemQuantity: 28, itemRarity: 65, moreDamage: 22, incLife: -14 },
    description: '+28% Item Quantity, +65% Item Rarity, and 22% More Damage for endgame mapping.',
    downside: '14% Reduced Maximum Life.',
  });
  link('ow_nw_not', 'ks_eclipse_ascendant');

  // ============================================================================
  // === 8 MID-OUTER CROSS-SECTOR POCKETS (32 Hybrid Specialization Nodes) ===
  // ============================================================================
  const midPockets: Array<{
    prefix: string;
    cluster: string;
    anchorA: string;
    anchorB: string;
    cx: number;
    cy: number;
    dx: number;
    dy: number;
    s1: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    s2: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    s3: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    notable: { name: string; stats: PassiveNodeDef['stats']; desc: string };
  }> = [
    {
      prefix: 'mo_nnw',
      cluster: 'Runic Frostfire',
      anchorA: 'br_n',
      anchorB: 'gr_nnw',
      cx: -162,
      cy: -485,
      dx: 42,
      dy: -48,
      s1: { name: 'Thermal Shard', stats: { incFire: 16, incCold: 16 }, desc: '+16% Fire Damage, +16% Cold Damage.' },
      s2: { name: 'Cinder Frost', stats: { maxWard: 32, igniteChance: 16, chillChance: 16 }, desc: '+32 Max Energy Shield, +16% Ignite & Chill Chance.' },
      s3: { name: 'Tempered Equilibrium', stats: { fireRes: 12, coldRes: 12, incSpell: 16, maxMana: 28 }, desc: '+12% Fire & Cold Res, +16% Spell Damage, +28 Max Mana.' },
      notable: { name: 'Frostfire Equilibrium', stats: { incFire: 34, incCold: 34, maxWard: 65, incManaRegen: 28, ailmentEffect: 25 }, desc: '+34% Fire & Cold Damage, +65 Max Energy Shield, +28% Mana Regen, +25% Ailment Effect.' },
    },
    {
      prefix: 'mo_nne',
      cluster: 'Voltaic Focus',
      anchorA: 'br_n',
      anchorB: 'gr_nne',
      cx: 162,
      cy: -485,
      dx: -42,
      dy: -48,
      s1: { name: 'Arc Focus', stats: { incLightning: 18, critChance: 24 }, desc: '+18% Lightning Damage, +24% Crit Chance.' },
      s2: { name: 'Static Cadence', stats: { castSpeed: 9, shockChance: 18 }, desc: '+9% Cast Speed, +18% Shock Chance.' },
      s3: { name: 'Resonant Coil', stats: { doubleCastChance: 10, maxWard: 30, incManaRegen: 22 }, desc: '+10% Echo Cast, +30 Max Energy Shield, +22% Mana Regen.' },
      notable: { name: 'Overclocked Relay', stats: { incLightning: 38, critMulti: 36, doubleCastChance: 16, chainCount: 1 }, desc: '+38% Lightning Damage, +36% Crit Multi, +16% Echo Cast, +1 Chain.' },
    },
    {
      prefix: 'mo_wnw',
      cluster: 'Pyroclastic Tremor',
      anchorA: 'br_w',
      anchorB: 'gr_wnw',
      cx: -545,
      cy: -120,
      dx: 48,
      dy: -42,
      s1: { name: 'Magma Surge', stats: { incFire: 18, aoeRadius: 10 }, desc: '+18% Fire Damage, +10% Area Radius.' },
      s2: { name: 'Ashen Mantle', stats: { maxLife: 34, fireRes: 14 }, desc: '+34 Max Life, +14% Fire Resistance.' },
      s3: { name: 'Searing Aftershock', stats: { incAoeDamage: 18, igniteChance: 18 }, desc: '+18% Area Damage, +18% Ignite Chance.' },
      notable: { name: 'Pyroclastic Heart', stats: { incFire: 40, incAoeDamage: 32, aoeRadius: 16, explodeOnDeathPct: 8 }, desc: '+40% Fire Damage, +32% Area Damage, +16% AoE Radius, +8% Death Explosion.' },
    },
    {
      prefix: 'mo_wsw',
      cluster: 'Iron Juggernaut',
      anchorA: 'br_w',
      anchorB: 'gr_wsw',
      cx: -545,
      cy: 120,
      dx: 48,
      dy: 42,
      s1: { name: 'Riveted Plate', stats: { armor: 75, maxLife: 30 }, desc: '+75 Armor, +30 Max Life.' },
      s2: { name: 'Crushing Stance', stats: { incMelee: 18, incPhys: 16 }, desc: '+18% Melee Damage, +16% Physical Damage.' },
      s3: { name: 'Steadfast Vigor', stats: { incLife: 9, lifeRegen: 14 }, desc: '+9% Max Life, +14 Life Regen/s.' },
      notable: { name: 'Crucible Juggernaut', stats: { armor: 185, incLife: 16, incMelee: 36, flatPhys: 18 }, desc: '+185 Armor, +16% Max Life, +36% Melee Damage, +18 Flat Phys.' },
    },
    {
      prefix: 'mo_ene',
      cluster: 'Gale Marksman',
      anchorA: 'ks_cast_on_crit',
      anchorB: 'gr_ene',
      cx: 545,
      cy: -120,
      dx: -48,
      dy: -42,
      s1: { name: 'Featherweight Shaft', stats: { incProjectile: 18, attackSpeed: 9 }, desc: '+18% Projectile Damage, +9% Attack Speed.' },
      s2: { name: 'Windborne Reflex', stats: { evasion: 65, moveSpeed: 8 }, desc: '+65 Evasion, +8% Move Speed.' },
      s3: { name: 'Piercing Sight', stats: { pierceCount: 1, critChance: 26 }, desc: '+1 Pierce, +26% Crit Chance.' },
      notable: { name: 'Zephyr Deadeye', stats: { extraProjectiles: 2, incProjectile: 36, moveSpeed: 12, critMulti: 32 }, desc: '+2 Extra Projectiles, +36% Projectile Damage, +12% Move Speed, +32% Crit Multi.' },
    },
    {
      prefix: 'mo_ese',
      cluster: 'Shadow Venom',
      anchorA: 'ks_cast_on_crit',
      anchorB: 'gr_ese',
      cx: 545,
      cy: 120,
      dx: -48,
      dy: 42,
      s1: { name: 'Blighted Blade', stats: { incChaos: 20, flatChaos: 12 }, desc: '+20% Chaos Damage, +12 Flat Chaos.' },
      s2: { name: 'Nightstalker Drain', stats: { lifeLeechPct: 1.4, manaLeechPct: 1.0, evasion: 60 }, desc: '+1.4% Life & +1% Mana Leech, +60 Evasion.' },
      s3: { name: 'Umbral Edge', stats: { critMulti: 24, chaosRes: 14 }, desc: '+24% Crit Multi, +14% Chaos Resistance.' },
      notable: { name: 'Abyssal Nightblade', stats: { incChaos: 44, flatChaos: 26, critChance: 40, lifeLeechPct: 2.0 }, desc: '+44% Chaos Damage, +26 Flat Chaos, +40% Crit Chance, +2% Life Leech.' },
    },
    {
      prefix: 'mo_ssw',
      cluster: 'Bloodied Vanguard',
      anchorA: 'br_s',
      anchorB: 'gr_ssw',
      cx: -162,
      cy: 485,
      dx: 42,
      dy: 48,
      s1: { name: 'Sanguine Might', stats: { incLife: 9, incPhys: 18 }, desc: '+9% Max Life, +18% Physical Damage.' },
      s2: { name: 'Reaver Thirst', stats: { lifeLeechPct: 1.5, manaLeechPct: 1.0, maxLife: 32 }, desc: '+1.5% Life & +1% Mana Leech, +32 Max Life.' },
      s3: { name: 'Warlord Reach', stats: { incMelee: 20, aoeRadius: 10 }, desc: '+20% Melee Damage, +10% Area Radius.' },
      notable: { name: 'Warlord of Ash', stats: { incLife: 18, incMelee: 40, lifeLeechPct: 2.2, moreDamage: 12 }, desc: '+18% Max Life, +40% Melee Damage, +2.2% Life Leech, 12% More Damage.' },
    },
    {
      prefix: 'mo_sse',
      cluster: 'Hemorrhage Edge',
      anchorA: 'br_s',
      anchorB: 'gr_sse',
      cx: 162,
      cy: 485,
      dx: -42,
      dy: 48,
      s1: { name: 'Barbed Fang', stats: { bleedChance: 22, incPhys: 18 }, desc: '+22% Bleed Chance, +18% Physical Damage.' },
      s2: { name: 'Rending Tempo', stats: { attackSpeed: 10, critMulti: 20 }, desc: '+10% Attack Speed, +20% Crit Multiplier.' },
      s3: { name: 'Lacerate Mastery', stats: { ailmentEffect: 24, flatPhys: 12 }, desc: '+24% Ailment Effect, +12 Flat Physical.' },
      notable: { name: 'Exsanguinate Master', stats: { incPhys: 42, bleedChance: 35, ailmentEffect: 36, critMulti: 34 }, desc: '+42% Phys Damage, +35% Bleed, +36% Ailment Effect, +34% Crit Multi.' },
    },
  ];

  for (const p of midPockets) {
    const id1 = `${p.prefix}_1`;
    const id2 = `${p.prefix}_2`;
    const id3 = `${p.prefix}_3`;
    const idN = `${p.prefix}_not`;
    add({ id: id1, name: p.s1.name, kind: 'small', cluster: p.cluster, x: p.cx - Math.round(p.dx * 0.72), y: p.cy, stats: p.s1.stats, description: p.s1.desc });
    add({ id: id2, name: p.s2.name, kind: 'small', cluster: p.cluster, x: p.cx + Math.round(p.dx * 0.72), y: p.cy, stats: p.s2.stats, description: p.s2.desc });
    add({ id: id3, name: p.s3.name, kind: 'small', cluster: p.cluster, x: p.cx, y: p.cy + Math.round(p.dy * 0.7), stats: p.s3.stats, description: p.s3.desc });
    add({ id: idN, name: p.notable.name, kind: 'notable', cluster: p.cluster, x: p.cx, y: p.cy - Math.round(p.dy * 0.85), stats: p.notable.stats, description: p.notable.desc });
    link(p.anchorA, id1);
    link(p.anchorB, id2);
    link(id1, id3);
    link(id2, id3);
    link(id1, idN);
    link(id2, idN);
  }

  // ============================================================================
  // === 3RD CONCENTRIC LAYER: ASTRAL SOVEREIGN RING (rx=1120, ry=945) ===
  // 8 Astral Jewel Sockets + 16 Astral Highway Stations + 12 Radial Bridges
  // + 16 Endgame Astral Cluster Wheels + 8 Astral Transcendent Keystones
  // Total Coordinate Expanse: x in [-1460, 1460], y in [-1230, 1230]
  // ============================================================================
  const polar = (deg: number, rx: number, ry: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.round(Math.cos(rad) * rx), y: Math.round(Math.sin(rad) * ry) };
  };

  const ASTRAL_RX = 1120;
  const ASTRAL_RY = 945;

  // 24-station Astral Sovereign Perimeter Ring (every 15 degrees, starting at 0° East)
  const astralRingSpecs: Array<{
    deg: number;
    id: string;
    name: string;
    kind: 'jewel' | 'small';
    stats: PassiveNodeDef['stats'];
    description: string;
  }> = [
    { deg: 0, id: 'jewel_astral_e', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 15, id: 'ar_01', name: 'Voidstep Promenade', kind: 'small', stats: { incChaos: 18, attackCastSpeed: 8 }, description: '+18% Chaos Damage, +8% Attack & Cast Speed.' },
    { deg: 30, id: 'ar_02', name: 'Galebound Promenade', kind: 'small', stats: { incProjectile: 20, moveSpeed: 8 }, description: '+20% Projectile Damage, +8% Move Speed.' },
    { deg: 45, id: 'jewel_astral_se', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 60, id: 'ar_03', name: 'Crimsonblade Promenade', kind: 'small', stats: { incPhys: 20, bleedChance: 18 }, description: '+20% Physical Damage, +18% Bleed Chance.' },
    { deg: 75, id: 'ar_04', name: 'Bloodsworn Promenade', kind: 'small', stats: { incLife: 10, lifeLeechPct: 1.4 }, description: '+10% Max Life, +1.4% Life Leech.' },
    { deg: 90, id: 'jewel_astral_s', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 105, id: 'ar_05', name: 'Titanblood Promenade', kind: 'small', stats: { maxLife: 45, incLife: 9 }, description: '+45 Max Life, +9% Max Life.' },
    { deg: 120, id: 'ar_06', name: 'Breaker Promenade', kind: 'small', stats: { incMelee: 22, flatPhys: 14 }, description: '+22% Melee Damage, +14 Flat Physical.' },
    { deg: 135, id: 'jewel_astral_sw', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 150, id: 'ar_07', name: 'Obsidian Promenade', kind: 'small', stats: { armor: 95, fireRes: 12, coldRes: 12 }, description: '+95 Armor, +12% Fire & Cold Resistance.' },
    { deg: 165, id: 'ar_08', name: 'Tectonic Promenade', kind: 'small', stats: { aoeRadius: 12, incAoeDamage: 20 }, description: '+12% Area Radius, +20% Area Damage.' },
    { deg: 180, id: 'jewel_astral_w', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 195, id: 'ar_09', name: 'Cinderfall Promenade', kind: 'small', stats: { incFire: 20, igniteChance: 18 }, description: '+20% Fire Damage, +18% Ignite Chance.' },
    { deg: 210, id: 'ar_10', name: 'Reliquary Promenade', kind: 'small', stats: { itemQuantity: 8, itemRarity: 24 }, description: '+8% Item Quantity, +24% Item Rarity.' },
    { deg: 225, id: 'jewel_astral_nw', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 240, id: 'ar_11', name: 'Permafrost Promenade', kind: 'small', stats: { incCold: 20, chillChance: 20 }, description: '+20% Cold Damage, +20% Chill Chance.' },
    { deg: 255, id: 'ar_12', name: 'Starweave Promenade', kind: 'small', stats: { incSpell: 20, maxWard: 42, maxMana: 36 }, description: '+20% Spell Damage, +42 Max Energy Shield, +36 Max Mana.' },
    { deg: 270, id: 'jewel_astral_n', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 285, id: 'ar_13', name: 'Astrolabe Promenade', kind: 'small', stats: { doubleCastChance: 10, incSpell: 18, incManaRegen: 26 }, description: '+10% Echo Cast, +18% Spell Damage, +26% Mana Regen.' },
    { deg: 300, id: 'ar_14', name: 'Tempest Promenade', kind: 'small', stats: { incLightning: 20, shockChance: 20 }, description: '+20% Lightning Damage, +20% Shock Chance.' },
    { deg: 315, id: 'jewel_astral_ne', name: 'Astral Jewel Socket', kind: 'jewel', stats: { incDamage: 14 }, description: 'Astral Rim Jewel Socket. Allocate to socket a Passive Jewel and grant +14% Damage.' },
    { deg: 330, id: 'ar_15', name: 'Volley Promenade', kind: 'small', stats: { extraProjectiles: 1, incProjectile: 16 }, description: '+1 Extra Projectile, +16% Projectile Damage.' },
    { deg: 345, id: 'ar_16', name: 'Nightfall Promenade', kind: 'small', stats: { critChance: 30, critMulti: 22 }, description: '+30% Crit Chance, +22% Crit Multiplier.' },
  ];

  for (const st of astralRingSpecs) {
    const pt = polar(st.deg, ASTRAL_RX, ASTRAL_RY);
    add({
      id: st.id,
      name: st.name,
      kind: st.kind,
      cluster: 'Astral Sovereign Ring',
      x: pt.x,
      y: pt.y,
      stats: st.stats,
      description: st.description,
    });
  }
  for (let i = 0; i < astralRingSpecs.length; i++) {
    const cur = astralRingSpecs[i];
    const nxt = astralRingSpecs[(i + 1) % astralRingSpecs.length];
    link(cur.id, nxt.id);
  }

  // 12 Radial Bridge Nodes tying the Outer Web cleanly to the Astral Sovereign Ring
  const astralBridges: Array<{
    id: string;
    name: string;
    from: string;
    to: string;
    x: number;
    y: number;
    stats: PassiveNodeDef['stats'];
    desc: string;
  }> = [
    { id: 'ab_n', name: 'Celestial Causeway', from: 'ks_sovereign_overcharge', to: 'jewel_astral_n', x: 0, y: -854, stats: { incSpell: 20, maxWard: 45, maxMana: 40 }, desc: '+20% Spell Damage, +45 Max Energy Shield, +40 Max Mana.' },
    { id: 'ab_s', name: 'Immortal Causeway', from: 'ks_blood_sanctuary', to: 'jewel_astral_s', x: 0, y: 854, stats: { incLife: 11, maxLife: 45 }, desc: '+11% Max Life, +45 Flat Max Life.' },
    { id: 'ab_e', name: 'Void Causeway', from: 'ks_heart_of_void', to: 'jewel_astral_e', x: 1012, y: 0, stats: { incChaos: 22, critMulti: 24 }, desc: '+22% Chaos Damage, +24% Crit Multiplier.' },
    { id: 'ab_w', name: 'Worldshaker Causeway', from: 'ks_world_eater', to: 'jewel_astral_w', x: -1012, y: 0, stats: { aoeRadius: 14, incAoeDamage: 22 }, desc: '+14% Area Radius, +22% Area Damage.' },
    { id: 'ab_nnw', name: 'Glacial Causeway', from: 'ow_nnw_not', to: 'ar_11', x: -450, y: -740, stats: { incCold: 20, coldRes: 14 }, desc: '+20% Cold Damage, +14% Cold Resistance.' },
    { id: 'ab_nne', name: 'Storm Causeway', from: 'ow_nne_not', to: 'ar_14', x: 450, y: -740, stats: { incLightning: 20, lightningRes: 14 }, desc: '+20% Lightning Damage, +14% Lightning Resistance.' },
    { id: 'ab_ssw', name: 'Colossus Causeway', from: 'ow_ssw_not', to: 'ar_06', x: -450, y: 740, stats: { incMelee: 22, armor: 80 }, desc: '+22% Melee Damage, +80 Armor.' },
    { id: 'ab_sse', name: 'Reaver Causeway', from: 'ow_sse_not', to: 'ar_03', x: 450, y: 740, stats: { incPhys: 22, bleedChance: 22 }, desc: '+22% Physical Damage, +22% Bleed Chance.' },
  ];
  for (const b of astralBridges) {
    add({ id: b.id, name: b.name, kind: 'small', cluster: 'Astral Bridges', x: b.x, y: b.y, stats: b.stats, description: b.desc });
    link(b.from, b.id);
    link(b.id, b.to);
  }
  // Direct diagonal links from the 4 corner Outer Keystones to the 4 corner Astral Jewel Sockets
  link('ks_thousand_arrows', 'jewel_astral_ne');
  link('ks_phantom_omnislash', 'jewel_astral_se');
  link('ks_fortress_colossus', 'jewel_astral_sw');
  link('ks_eclipse_ascendant', 'jewel_astral_nw');

  // ============================================================================
  // === 16 MASSIVE ASTRAL ENDGAME CLUSTER WHEELS (96 High-Tier Nodes!) ===
  // Each wheel attaches to one of the 16 Astral Highway stations and fans outward
  // in a crisp 6-node constellation diamond (4 small + 2 notables or 5 small + 1 notable)
  // ============================================================================
  const astralWheels: Array<{
    deg: number;
    anchor: string;
    prefix: string;
    cluster: string;
    s1: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    s2: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    s3: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    s4: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    midNotable: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    apexNotable: { name: string; stats: PassiveNodeDef['stats']; desc: string };
  }> = [
    {
      deg: 15, anchor: 'ar_01', prefix: 'aw_void', cluster: 'Abyssal Voidweaver',
      s1: { name: 'Null Vein', stats: { incChaos: 22, flatChaos: 14 }, desc: '+22% Chaos Damage, +14 Flat Chaos.' },
      s2: { name: 'Entropy Pulse', stats: { incChaos: 22, fireToChaosPct: 25 }, desc: '+22% Chaos Damage, 25% Fire Converted to Chaos.' },
      s3: { name: 'Darkened Aegis', stats: { chaosRes: 16, maxWard: 45, incEnergyShield: 10 }, desc: '+16% Chaos Resistance, +45 Max Energy Shield, +10% Increased ES.' },
      s4: { name: 'Rift Corrosion', stats: { ailmentEffect: 24, incChaos: 24 }, desc: '+24% Ailment Effect, +24% Chaos Damage.' },
      midNotable: { name: 'Voidborn Conduit', stats: { incChaos: 44, flatChaos: 28, chaosRes: 20 }, desc: '+44% Chaos Damage, +28 Flat Chaos, +20% Chaos Res.' },
      apexNotable: { name: 'Harbinger of Nothingness', stats: { incChaos: 65, fireToChaosPct: 25, moreDamage: 18, explodeOnDeathPct: 10 }, desc: '+65% Chaos Damage, 25% Fire to Chaos, 18% More Damage, +10% Death Explosion.' },
    },
    {
      deg: 30, anchor: 'ar_02', prefix: 'aw_quiver', cluster: 'Infinite Quiver',
      s1: { name: 'Split Volley', stats: { extraProjectiles: 1, incProjectile: 20 }, desc: '+1 Extra Projectile, +20% Projectile Damage.' },
      s2: { name: 'Gale Drawstring', stats: { attackSpeed: 12, moveSpeed: 8 }, desc: '+12% Attack Speed, +8% Move Speed.' },
      s3: { name: 'Needlehead Barbs', stats: { pierceCount: 2, incProjectile: 22 }, desc: '+2 Pierce, +22% Projectile Damage.' },
      s4: { name: 'Ricochet Fletching', stats: { chainCount: 1, forkCount: 1 }, desc: '+1 Chain, +1 Fork.' },
      midNotable: { name: 'Tempest Quiver', stats: { extraProjectiles: 2, pierceCount: 2, incProjectile: 40 }, desc: '+2 Extra Projectiles, +2 Pierce, +40% Projectile Damage.' },
      apexNotable: { name: 'Rain of a Thousand Arrows', stats: { extraProjectiles: 4, chainCount: 1, forkCount: 1, attackSpeed: 18 }, desc: '+4 Extra Projectiles, +1 Chain, +1 Fork, +18% Attack Speed.' },
    },
    {
      deg: 60, anchor: 'ar_03', prefix: 'aw_bleed', cluster: 'Hemorrhage Reaver',
      s1: { name: 'Serrated Cleaver', stats: { incPhys: 22, bleedChance: 22 }, desc: '+22% Physical Damage, +22% Bleed Chance.' },
      s2: { name: 'Arterial Rupture', stats: { ailmentEffect: 26, flatPhys: 16 }, desc: '+26% Ailment Effect, +16 Flat Physical.' },
      s3: { name: 'Crimson Frenzy', stats: { attackSpeed: 12, lifeLeechPct: 1.4, manaLeechPct: 1.0 }, desc: '+12% Attack Speed, +1.4% Life & +1% Mana Leech.' },
      s4: { name: 'Rending Edge', stats: { critMulti: 28, incPhys: 24 }, desc: '+28% Crit Multi, +24% Physical Damage.' },
      midNotable: { name: 'Fleshrender', stats: { incPhys: 46, bleedChance: 35, ailmentEffect: 36 }, desc: '+46% Phys Damage, +35% Bleed Chance, +36% Ailment Effect.' },
      apexNotable: { name: 'Sovereign of Hemorrhage', stats: { incPhys: 62, flatPhys: 34, explodeOnDeathPct: 14, moreDamage: 18 }, desc: '+62% Phys Damage, +34 Flat Phys, +14% Death Explosion, 18% More Damage.' },
    },
    {
      deg: 75, anchor: 'ar_04', prefix: 'aw_sanguine', cluster: 'Sanguine Executioner',
      s1: { name: 'Bloodthirst Vow', stats: { lifeLeechPct: 1.8, manaLeechPct: 1.2, incLife: 10 }, desc: '+1.8% Life & +1.2% Mana Leech, +10% Max Life.' },
      s2: { name: 'Executioner Swing', stats: { incMelee: 24, critMulti: 22 }, desc: '+24% Melee Damage, +22% Crit Multiplier.' },
      s3: { name: 'Voracious Drain', stats: { maxLife: 48, lifeLeechPct: 1.6 }, desc: '+48 Max Life, +1.6% Life Leech.' },
      s4: { name: 'Cleave Cadence', stats: { attackSpeed: 12, aoeRadius: 12 }, desc: '+12% Attack Speed, +12% Area Radius.' },
      midNotable: { name: 'Sanguine Reaper', stats: { incLife: 18, incMelee: 44, lifeLeechPct: 2.8 }, desc: '+18% Max Life, +44% Melee Damage, +2.8% Life Leech.' },
      apexNotable: { name: 'Crimson Executioner', stats: { incMelee: 64, moreDamage: 20, incLife: 22, lifeLeechPct: 3.5 }, desc: '+64% Melee Damage, 20% More Damage, +22% Max Life, +3.5% Life Leech.' },
    },
    {
      deg: 105, anchor: 'ar_05', prefix: 'aw_titanblood', cluster: 'Titanblood Lineage',
      s1: { name: 'Giants Marrow', stats: { incLife: 12, maxLife: 48 }, desc: '+12% Max Life, +48 Flat Max Life.' },
      s2: { name: 'Heartblood Spring', stats: { lifeRegen: 22, incLife: 10 }, desc: '+22 Life Regen/s, +10% Max Life.' },
      s3: { name: 'Undying Sinew', stats: { maxLife: 56, chaosRes: 14 }, desc: '+56 Max Life, +14% Chaos Resistance.' },
      s4: { name: 'Vital Bastion', stats: { armor: 90, incLife: 12 }, desc: '+90 Armor, +12% Max Life.' },
      midNotable: { name: 'Blood of the Firstborn', stats: { incLife: 26, maxLife: 120, lifeRegen: 28 }, desc: '+26% Max Life, +120 Flat Life, +28 Life Regen/s.' },
      apexNotable: { name: 'Primordial Vitality', stats: { incLife: 40, maxLife: 180, lifeRegen: 42, chaosRes: 20 }, desc: '+40% Max Life, +180 Flat Life, +42 Life Regen/s, +20% Chaos Res.' },
    },
    {
      deg: 120, anchor: 'ar_06', prefix: 'aw_colossus', cluster: 'Titanic Breaker',
      s1: { name: 'Heavy Maul', stats: { incMelee: 24, flatPhys: 16 }, desc: '+24% Melee Damage, +16 Flat Physical.' },
      s2: { name: 'Earthsplitter', stats: { aoeRadius: 14, incAoeDamage: 20 }, desc: '+14% Area Radius, +20% Area Damage.' },
      s3: { name: 'Iron Grip', stats: { armor: 95, flatPhys: 16 }, desc: '+95 Armor, +16 Flat Physical.' },
      s4: { name: 'Seismic Force', stats: { doubleCastChance: 12, incMelee: 24 }, desc: '+12% Echo Cast Chance, +24% Melee Damage.' },
      midNotable: { name: 'Titan Cleaver', stats: { incMelee: 48, flatPhys: 30, aoeRadius: 18 }, desc: '+48% Melee Damage, +30 Flat Phys, +18% Area Radius.' },
      apexNotable: { name: 'Shatterer of Kingdoms', stats: { incMelee: 68, flatPhys: 42, moreDamage: 22, doubleCastChance: 18 }, desc: '+68% Melee Damage, +42 Flat Phys, 22% More Damage, +18% Echo Cast.' },
    },
    {
      deg: 150, anchor: 'ar_07', prefix: 'aw_monolith', cluster: 'Juggernaut Monolith',
      s1: { name: 'Bastion Forging', stats: { armor: 115, fireRes: 14 }, desc: '+115 Armor, +14% Fire Resistance.' },
      s2: { name: 'Elemental Bulwark', stats: { coldRes: 14, lightningRes: 14, armor: 95 }, desc: '+14% Cold & Lightning Res, +95 Armor.' },
      s3: { name: 'Void-Plated Greaves', stats: { chaosRes: 18, maxLife: 45 }, desc: '+18% Chaos Resistance, +45 Max Life.' },
      s4: { name: 'Fortress Stance', stats: { armor: 125, incLife: 11 }, desc: '+125 Armor, +11% Max Life.' },
      midNotable: { name: 'Obsidian Wall', stats: { armor: 240, fireRes: 18, coldRes: 18, lightningRes: 18 }, desc: '+240 Armor, +18% All Elemental Resistances.' },
      apexNotable: { name: 'Aegis of the Monolith', stats: { armor: 420, incLife: 24, fireRes: 22, coldRes: 22, lightningRes: 22, chaosRes: 22 }, desc: '+420 Armor, +24% Max Life, +22% All Elemental & Chaos Resistances.' },
    },
    {
      deg: 165, anchor: 'ar_08', prefix: 'aw_tectonic', cluster: 'Tectonic Cataclysm',
      s1: { name: 'Faultline Rift', stats: { aoeRadius: 16, incAoeDamage: 22 }, desc: '+16% Area Radius, +22% Area Damage.' },
      s2: { name: 'Resonant Shockwave', stats: { doubleCastChance: 14, incAoeDamage: 22 }, desc: '+14% Echo Cast Chance, +22% Area Damage.' },
      s3: { name: 'Magma Crust', stats: { incFire: 22, maxLife: 44 }, desc: '+22% Fire Damage, +44 Max Life.' },
      s4: { name: 'Tremor Echo', stats: { aoeRadius: 16, explodeOnDeathPct: 8 }, desc: '+16% Area Radius, +8% Death Explosion.' },
      midNotable: { name: 'Seismic Overlord', stats: { aoeRadius: 28, incAoeDamage: 48, doubleCastChance: 16 }, desc: '+28% Area Radius, +48% Area Damage, +16% Echo Cast.' },
      apexNotable: { name: 'Continental Rupture', stats: { aoeRadius: 42, incAoeDamage: 68, explodeOnDeathPct: 16, moreDamage: 18 }, desc: '+42% Area Radius, +68% Area Damage, +16% Death Explosion, 18% More Damage.' },
    },
    {
      deg: 195, anchor: 'ar_09', prefix: 'aw_supernova', cluster: 'Supernova Crucible',
      s1: { name: 'Solar Flare', stats: { incFire: 24, flatFire: 18 }, desc: '+24% Fire Damage, +18 Flat Fire.' },
      s2: { name: 'Molten Conversion', stats: { physToFirePct: 25, incFire: 20 }, desc: '25% Physical Converted to Fire, +20% Fire Damage.' },
      s3: { name: 'Cremation Pyre', stats: { igniteChance: 26, ailmentEffect: 24 }, desc: '+26% Ignite Chance, +24% Ailment Effect.' },
      s4: { name: 'Ashen Nova', stats: { aoeRadius: 14, explodeOnDeathPct: 9 }, desc: '+14% Area Radius, +9% Death Explosion.' },
      midNotable: { name: 'Crucible Sunheart', stats: { incFire: 50, flatFire: 34, igniteChance: 32 }, desc: '+50% Fire Damage, +34 Flat Fire, +32% Ignite Chance.' },
      apexNotable: { name: 'Supernova Incarnate', stats: { incFire: 72, physToFirePct: 25, explodeOnDeathPct: 16, moreDamage: 20 }, desc: '+72% Fire Damage, 25% Phys to Fire, +16% Death Explosion, 20% More Damage.' },
    },
    {
      deg: 210, anchor: 'ar_10', prefix: 'aw_reliquary', cluster: 'Reliquary Sovereign',
      s1: { name: 'Gilded Seeker', stats: { itemQuantity: 10, itemRarity: 26 }, desc: '+10% Item Quantity, +26% Item Rarity.' },
      s2: { name: 'Vault Plunderer', stats: { itemRarity: 32, moveSpeed: 8 }, desc: '+32% Item Rarity, +8% Move Speed.' },
      s3: { name: 'Sovereign Spoils', stats: { itemQuantity: 12, incDamage: 18 }, desc: '+12% Item Quantity, +18% Damage.' },
      s4: { name: 'Golden Momentum', stats: { attackCastSpeed: 10, itemRarity: 28 }, desc: '+10% Speed, +28% Item Rarity.' },
      midNotable: { name: 'Master Reliquarian', stats: { itemQuantity: 18, itemRarity: 55, incDamage: 28 }, desc: '+18% Item Quantity, +55% Item Rarity, +28% Damage.' },
      apexNotable: { name: 'Crown of Endless Vaults', stats: { itemQuantity: 30, itemRarity: 90, moreDamage: 16, moveSpeed: 14 }, desc: '+30% Item Quantity, +90% Item Rarity, 16% More Damage, +14% Move Speed.' },
    },
    {
      deg: 240, anchor: 'ar_11', prefix: 'aw_cryo', cluster: 'Cryo Singularity',
      s1: { name: 'Zero-Point Shard', stats: { incCold: 24, flatCold: 18 }, desc: '+24% Cold Damage, +18 Flat Cold.' },
      s2: { name: 'Glacial Conversion', stats: { physToColdPct: 25, incCold: 20 }, desc: '25% Physical Converted to Cold, +20% Cold Damage.' },
      s3: { name: 'Brittle Fracture', stats: { critMulti: 28, chillChance: 26 }, desc: '+28% Crit Multiplier, +26% Chill Chance.' },
      s4: { name: 'Rime Detonation', stats: { explodeOnDeathPct: 10, incCold: 22 }, desc: '+10% Death Explosion, +22% Cold Damage.' },
      midNotable: { name: 'Glacial Sovereign', stats: { incCold: 50, flatCold: 34, critMulti: 40 }, desc: '+50% Cold Damage, +34 Flat Cold, +40% Crit Multi.' },
      apexNotable: { name: 'Absolute Zero Singularity', stats: { incCold: 72, physToColdPct: 25, crimsonShatter: 1, explodeOnDeathPct: 16, critMulti: 48 }, desc: '+72% Cold Damage, 25% Phys to Cold, Shatter Explosions (+16% Life), +48% Crit Multi.' },
    },
    {
      deg: 255, anchor: 'ar_12', prefix: 'aw_ward', cluster: 'Eldritch Energy Shield',
      s1: { name: 'Aegis Threads', stats: { maxWard: 55, incEnergyShield: 14, incSpell: 20 }, desc: '+55 Max Energy Shield, +14% Increased ES, +20% Spell Damage.' },
      s2: { name: 'Prismatic Barrier', stats: { maxWard: 55, maxMana: 45, fireRes: 12, coldRes: 12, lightningRes: 12 }, desc: '+55 Max Energy Shield, +45 Max Mana, +12% All Elemental Res.' },
      s3: { name: 'Nullifying Veil', stats: { maxWard: 60, incManaRegen: 32, chaosRes: 16 }, desc: '+60 Max Energy Shield, +32% Mana Regen, +16% Chaos Res.' },
      s4: { name: 'Arcane Resonance', stats: { doubleCastChance: 14, maxWard: 55, reducedManaCost: 10 }, desc: '+14% Echo Cast, +55 Max Energy Shield, 10% Reduced Mana Cost.' },
      midNotable: { name: 'Citadel of Energy Shield', stats: { maxWard: 150, incEnergyShield: 24, maxMana: 75, incSpell: 42, fireRes: 15, coldRes: 15, lightningRes: 15 }, desc: '+150 Max ES (+24% ES), +75 Max Mana, +42% Spell Damage, +15% All Res.' },
      apexNotable: { name: 'Astral Aegis Sovereign', stats: { maxWard: 250, incEnergyShield: 36, incMana: 25, incManaRegen: 45, incSpell: 60, doubleCastChance: 22, skillLevelAll: 1 }, desc: '+250 Max ES (+36% ES), +25% Max Mana, +45% Mana Regen, +60% Spell, +22% Echo, +1 Skills.' },
    },
    {
      deg: 285, anchor: 'ar_13', prefix: 'aw_celestial', cluster: 'Celestial Arcana',
      s1: { name: 'Starlight Chant', stats: { incSpell: 24, aoeRadius: 12, maxMana: 40 }, desc: '+24% Spell Damage, +12% Area Radius, +40 Max Mana.' },
      s2: { name: 'Twin Incantation', stats: { doubleCastChance: 14, castSpeed: 12 }, desc: '+14% Echo Cast Chance, +12% Cast Speed.' },
      s3: { name: 'Runic Mastery', stats: { incSpell: 24, critChance: 28, reducedManaCost: 10 }, desc: '+24% Spell Damage, +28% Crit Chance, 10% Reduced Mana Cost.' },
      s4: { name: 'Astral Amplification', stats: { incAoeDamage: 24, maxWard: 50, incManaRegen: 30 }, desc: '+24% Area Damage, +50 Max Energy Shield, +30% Mana Regen.' },
      midNotable: { name: 'Grand Astrolabe', stats: { incSpell: 52, doubleCastChance: 20, castSpeed: 14, aoeRadius: 18 }, desc: '+52% Spell Damage, +20% Echo Cast, +14% Cast Speed, +18% Area Radius.' },
      apexNotable: { name: 'Archon of the Reliquary', stats: { skillLevelAll: 2, incSpell: 70, doubleCastChance: 24, incMana: 22, moreDamage: 18 }, desc: '+2 All Skill Levels, +70% Spell Damage, +24% Echo Cast, +22% Max Mana, 18% More Damage.' },
    },
    {
      deg: 300, anchor: 'ar_14', prefix: 'aw_voltaic', cluster: 'Voltaic Maelstrom',
      s1: { name: 'Arc Lightning', stats: { incLightning: 24, flatLightning: 20 }, desc: '+24% Lightning Damage, +20 Flat Lightning.' },
      s2: { name: 'Storm Conversion', stats: { physToLightningPct: 25, incLightning: 20 }, desc: '25% Physical Converted to Lightning, +20% Lightning Damage.' },
      s3: { name: 'Chaining Surge', stats: { chainCount: 1, shockChance: 26 }, desc: '+1 Chain, +26% Shock Chance.' },
      s4: { name: 'Thunderbolt Tempo', stats: { castSpeed: 13, incLightning: 22 }, desc: '+13% Cast Speed, +22% Lightning Damage.' },
      midNotable: { name: 'Fulmination Conduit', stats: { incLightning: 52, chainCount: 2, shockChance: 34 }, desc: '+52% Lightning Damage, +2 Chains, +34% Shock Chance.' },
      apexNotable: { name: 'Sovereign of the Maelstrom', stats: { incLightning: 74, physToLightningPct: 25, chainCount: 2, moreCastSpeed: 18, flatLightning: 38 }, desc: '+74% Lightning, 25% Phys to Lightning, +2 Chains, 18% More Cast Speed, +38 Flat Lightning.' },
    },
    {
      deg: 330, anchor: 'ar_15', prefix: 'aw_ricochet', cluster: 'Ricochet Storm',
      s1: { name: 'Branching Bolts', stats: { forkCount: 1, incProjectile: 22 }, desc: '+1 Fork, +22% Projectile Damage.' },
      s2: { name: 'Multi-Volley', stats: { extraProjectiles: 1, attackSpeed: 12 }, desc: '+1 Extra Projectile, +12% Attack Speed.' },
      s3: { name: 'Seeker Arc', stats: { chainCount: 1, pierceCount: 2 }, desc: '+1 Chain, +2 Pierce.' },
      s4: { name: 'Storm Fletching', stats: { incProjectile: 24, critChance: 28 }, desc: '+24% Projectile Damage, +28% Crit Chance.' },
      midNotable: { name: 'Prism Scatter', stats: { extraProjectiles: 2, forkCount: 1, chainCount: 1 }, desc: '+2 Extra Projectiles, +1 Fork, +1 Chain.' },
      apexNotable: { name: 'Kaleidoscope Barrage', stats: { extraProjectiles: 4, forkCount: 2, pierceCount: 3, incProjectile: 54 }, desc: '+4 Extra Projectiles, +2 Fork, +3 Pierce, +54% Projectile Damage.' },
    },
    {
      deg: 345, anchor: 'ar_16', prefix: 'aw_assassin', cluster: 'Phantom Assassin',
      s1: { name: 'Viper Precision', stats: { flatCritChance: 1.2, critChance: 32 }, desc: '+1.2% Base Crit Chance, +32% Crit Chance.' },
      s2: { name: 'Lethal Severance', stats: { critMulti: 32, attackCastSpeed: 9 }, desc: '+32% Crit Multiplier, +9% Speed.' },
      s3: { name: 'Mirage Footwork', stats: { evasion: 95, moveSpeed: 10 }, desc: '+95 Evasion, +10% Move Speed.' },
      s4: { name: 'Shadow Execution', stats: { critMulti: 34, critChance: 32 }, desc: '+34% Crit Multi, +32% Crit Chance.' },
      midNotable: { name: 'Heartstopper', stats: { flatCritChance: 2.2, critChance: 50, critMulti: 55 }, desc: '+2.2% Base Crit Chance, +50% Crit Chance, +55% Crit Multi.' },
      apexNotable: { name: 'Executioner of Shadows', stats: { flatCritChance: 3.5, critMulti: 85, moreAttackCastSpeed: 16, evasion: 140 }, desc: '+3.5% Base Crit Chance, +85% Crit Multi, 16% More Speed, +140 Evasion.' },
    },
  ];

  for (const w of astralWheels) {
    const pMid = polar(w.deg, 1215, 1025);
    const pL1 = polar(w.deg - 4.2, 1235, 1042);
    const pR1 = polar(w.deg + 4.2, 1235, 1042);
    const pL2 = polar(w.deg - 3.6, 1320, 1114);
    const pR2 = polar(w.deg + 3.6, 1320, 1114);
    const pApex = polar(w.deg, 1385, 1168);

    const id1 = `${w.prefix}_1`;
    const id2 = `${w.prefix}_2`;
    const id3 = `${w.prefix}_3`;
    const id4 = `${w.prefix}_4`;
    const idMid = `${w.prefix}_mid`;
    const idApex = `${w.prefix}_apex`;

    add({ id: id1, name: w.s1.name, kind: 'small', cluster: w.cluster, x: pL1.x, y: pL1.y, stats: w.s1.stats, description: w.s1.desc });
    add({ id: id2, name: w.s2.name, kind: 'small', cluster: w.cluster, x: pR1.x, y: pR1.y, stats: w.s2.stats, description: w.s2.desc });
    add({ id: id3, name: w.s3.name, kind: 'small', cluster: w.cluster, x: pL2.x, y: pL2.y, stats: w.s3.stats, description: w.s3.desc });
    add({ id: id4, name: w.s4.name, kind: 'small', cluster: w.cluster, x: pR2.x, y: pR2.y, stats: w.s4.stats, description: w.s4.desc });
    add({ id: idMid, name: w.midNotable.name, kind: 'notable', cluster: w.cluster, x: pMid.x, y: pMid.y, stats: w.midNotable.stats, description: w.midNotable.desc });
    add({ id: idApex, name: w.apexNotable.name, kind: 'notable', cluster: w.cluster, x: pApex.x, y: pApex.y, stats: w.apexNotable.stats, description: w.apexNotable.desc });

    link(w.anchor, id1);
    link(w.anchor, id2);
    link(id1, idMid);
    link(id2, idMid);
    link(id1, id3);
    link(id2, id4);
    link(idMid, id3);
    link(idMid, id4);
    link(id3, idApex);
    link(id4, idApex);
  }

  // ============================================================================
  // === 8 ASTRAL TRANSCENDENT KEYSTONE GAUNTLETS (24 Nodes: 16 Small + 8 Keystones) ===
  // Perched along the outermost rim (rx=1430, ry=1205) off the 8 Astral Jewel Sockets
  // ============================================================================
  const astralKeystones: Array<{
    deg: number;
    anchor: string;
    prefix: string;
    g1: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    g2: { name: string; stats: PassiveNodeDef['stats']; desc: string };
    ks: { id: string; name: string; stats: PassiveNodeDef['stats']; desc: string; downside: string };
  }> = [
    {
      deg: 270, anchor: 'jewel_astral_n', prefix: 'ag_n',
      g1: { name: 'Astral Attunement', stats: { incSpell: 26, maxWard: 60, incEnergyShield: 16 }, desc: '+26% Spell Damage, +60 Max Energy Shield, +16% Increased ES.' },
      g2: { name: 'Eldritch Ascension', stats: { doubleCastChance: 16, maxMana: 70, incManaRegen: 35, skillLevelAll: 1 }, desc: '+16% Echo Cast, +70 Max Mana, +35% Mana Regen, +1 All Skill Levels.' },
      ks: {
        id: 'ks_astral_omnipotence',
        name: 'Astral Omnipotence',
        stats: { skillLevelAll: 3, moreDamage: 30, maxWard: 190, incEnergyShield: 35, maxMana: 140, incManaRegen: 45, incLife: -20 },
        desc: '+3 All Skill Levels, 30% More Damage, +190 Max ES (+35% ES), +140 Max Mana & +45% Mana Regen.',
        downside: '20% Reduced Maximum Life.',
      },
    },
    {
      deg: 315, anchor: 'jewel_astral_ne', prefix: 'ag_ne',
      g1: { name: 'Hurricane Quiver', stats: { extraProjectiles: 2, incProjectile: 24 }, desc: '+2 Extra Projectiles, +24% Projectile Damage.' },
      g2: { name: 'Skybreaker Volley', stats: { pierceCount: 2, chainCount: 1 }, desc: '+2 Pierce, +1 Chain.' },
      ks: {
        id: 'ks_infinite_barrage',
        name: 'Infinite Barrage',
        stats: { extraProjectiles: 8, pierceCount: 2, chainCount: 2, moreDamage: -18 },
        desc: '+8 Additional Projectiles, +2 Pierce, and +2 Chain on all projectile skills.',
        downside: '18% Less Hit Damage per individual projectile.',
      },
    },
    {
      deg: 0, anchor: 'jewel_astral_e', prefix: 'ag_e',
      g1: { name: 'Umbral Singularity', stats: { incChaos: 28, flatChaos: 20 }, desc: '+28% Chaos Damage, +20 Flat Chaos.' },
      g2: { name: 'Event Horizon', stats: { critMulti: 38, chaosRes: 18 }, desc: '+38% Crit Multi, +18% Chaos Resistance.' },
      ks: {
        id: 'ks_abyssal_singularity',
        name: 'Abyssal Singularity',
        stats: { fireToChaosPct: 100, incChaos: 85, moreDamage: 28, fireRes: -22, coldRes: -22, lightningRes: -22 },
        desc: '100% of Fire Damage Converted to Chaos, +85% Chaos Damage, and 28% More Damage.',
        downside: '-22% to All Elemental Resistances.',
      },
    },
    {
      deg: 45, anchor: 'jewel_astral_se', prefix: 'ag_se',
      g1: { name: 'Slipstream Step', stats: { attackCastSpeed: 14, moveSpeed: 12 }, desc: '+14% Attack & Cast Speed, +12% Move Speed.' },
      g2: { name: 'Hyper-Reflexes', stats: { evasion: 130, critChance: 38 }, desc: '+130 Evasion, +38% Crit Chance.' },
      ks: {
        id: 'ks_chronoshift_frenzy',
        name: 'Chronoshift Frenzy',
        stats: { moreAttackCastSpeed: 42, moveSpeed: 32, evasion: 220, incLife: -18, moreDamage: -10 },
        desc: '42% More Attack & Cast Speed, +32% Movement Speed, and +220 Evasion.',
        downside: '18% Reduced Maximum Life and 10% Less Hit Damage.',
      },
    },
    {
      deg: 90, anchor: 'jewel_astral_s', prefix: 'ag_s',
      g1: { name: 'Behemoth Core', stats: { incLife: 15, maxLife: 70 }, desc: '+15% Max Life, +70 Flat Life.' },
      g2: { name: 'Undying Colossus', stats: { armor: 150, lifeRegen: 28 }, desc: '+150 Armor, +28 Life Regen/s.' },
      ks: {
        id: 'ks_immortal_colossus',
        name: 'Immortal Colossus',
        stats: { incLife: 60, maxLife: 260, armor: 450, lifeRegen: 48, moveSpeed: -16, moreAttackCastSpeed: -14 },
        desc: '+60% Maximum Life, +260 Flat Life, +450 Armor, and +48 Life Regeneration/s.',
        downside: '16% Reduced Movement Speed and 14% Less Attack & Cast Speed.',
      },
    },
    {
      deg: 135, anchor: 'jewel_astral_sw', prefix: 'ag_sw',
      g1: { name: 'Crucible Breaker', stats: { incMelee: 28, flatPhys: 22 }, desc: '+28% Melee Damage, +22 Flat Physical.' },
      g2: { name: 'Bloodforge Fury', stats: { lifeLeechPct: 2.4, aoeRadius: 16 }, desc: '+2.4% Life Leech, +16% Area Radius.' },
      ks: {
        id: 'ks_blood_god_avatar',
        name: 'Avatar of the Crucible',
        stats: { incMelee: 95, flatPhys: 60, moreDamage: 32, lifeLeechPct: 5.0, maxWard: -200, evasion: -150 },
        desc: '+95% Melee Damage, +60 Flat Physical, 32% More Damage, and +5% Life Leech.',
        downside: 'Strips Energy Shield (-200) and Evasion (-150).',
      },
    },
    {
      deg: 180, anchor: 'jewel_astral_w', prefix: 'ag_w',
      g1: { name: 'Cataclysm Focus', stats: { aoeRadius: 20, incAoeDamage: 28 }, desc: '+20% Area Radius, +28% Area Damage.' },
      g2: { name: 'Obliteration Wave', stats: { explodeOnDeathPct: 12, incFire: 28 }, desc: '+12% Death Explosion, +28% Fire Damage.' },
      ks: {
        id: 'ks_apocalypse_nova',
        name: 'Apocalypse Nova',
        stats: { aoeRadius: 55, explodeOnDeathPct: 24, moreDamage: 38, moreAttackCastSpeed: -18 },
        desc: '+55% Area of Effect Radius, Slain foes detonate for +24% Max Life, and 38% More Damage.',
        downside: '18% Less Attack & Cast Speed.',
      },
    },
    {
      deg: 225, anchor: 'jewel_astral_nw', prefix: 'ag_nw',
      g1: { name: 'Sovereign Fortune', stats: { itemQuantity: 14, itemRarity: 40 }, desc: '+14% Item Quantity, +40% Item Rarity.' },
      g2: { name: 'Shatter Conduit', stats: { doubleCastChance: 18, ailmentEffect: 32 }, desc: '+18% Echo Cast Chance, +32% Ailment Effect.' },
      ks: {
        id: 'ks_gilded_emperor',
        name: 'Gilded Reliquary Emperor',
        stats: { itemQuantity: 45, itemRarity: 110, doubleCastChance: 40, moveSpeed: 22, incLife: -16, fireRes: -12, coldRes: -12, lightningRes: -12 },
        desc: '+45% Item Quantity, +110% Item Rarity, +40% Echo Cast Chance, and +22% Move Speed.',
        downside: '16% Reduced Maximum Life and -12% to All Elemental Resistances.',
      },
    },
  ];

  for (const ak of astralKeystones) {
    const pG1 = polar(ak.deg - 2.6, 1265, 1068);
    const pG2 = polar(ak.deg + 2.6, 1265, 1068);
    const pKs = polar(ak.deg, 1425, 1202);
    const id1 = `${ak.prefix}_1`;
    const id2 = `${ak.prefix}_2`;
    add({ id: id1, name: ak.g1.name, kind: 'small', cluster: 'Astral Pinnacle', x: pG1.x, y: pG1.y, stats: ak.g1.stats, description: ak.g1.desc });
    add({ id: id2, name: ak.g2.name, kind: 'small', cluster: 'Astral Pinnacle', x: pG2.x, y: pG2.y, stats: ak.g2.stats, description: ak.g2.desc });
    add({
      id: ak.ks.id,
      name: ak.ks.name,
      kind: 'keystone',
      cluster: 'Astral Pinnacle',
      x: pKs.x,
      y: pKs.y,
      stats: ak.ks.stats,
      description: ak.ks.desc,
      downside: ak.ks.downside,
    });
    link(ak.anchor, id1);
    link(ak.anchor, id2);
    link(id1, ak.ks.id);
    link(id2, ak.ks.id);
  }

  // Wire bidirectional connections
  const byId = new Map<string, PassiveNodeDef>();
  for (const n of nodes) byId.set(n.id, n);
  for (const [a, b] of edges) {
    const na = byId.get(a);
    const nb = byId.get(b);
    if (na && nb) {
      if (!na.connections.includes(b)) na.connections.push(b);
      if (!nb.connections.includes(a)) nb.connections.push(a);
    }
  }

  return nodes;
}

export const PASSIVE_NODES: PassiveNodeDef[] = buildPassiveWeb();

export const PASSIVE_NODE_MAP: Record<string, PassiveNodeDef> = Object.fromEntries(
  PASSIVE_NODES.map((n) => [n.id, n])
);

export function canAllocatePassive(nodeId: string, allocated: string[]): boolean {
  if (allocated.includes(nodeId)) return false;
  const node = PASSIVE_NODE_MAP[nodeId];
  if (!node) return false;
  return node.connections.some((c) => allocated.includes(c));
}

// Verify removing a node leaves all remaining allocated nodes connected to the origin start node
export function canRefundPassive(nodeId: string, allocated: string[], originStartId: string): boolean {
  if (nodeId === originStartId) return false;
  if (!allocated.includes(nodeId)) return false;
  const remaining = new Set(allocated.filter((id) => id !== nodeId));
  const visited = new Set<string>();
  const queue: string[] = [originStartId];
  visited.add(originStartId);
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const def = PASSIVE_NODE_MAP[curr];
    if (!def) continue;
    for (const next of def.connections) {
      if (remaining.has(next) && !visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === remaining.size;
}

export type PassiveThemeId =
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'chaos'
  | 'life'
  | 'es_mana'
  | 'defense'
  | 'melee_phys'
  | 'proj_speed'
  | 'crit'
  | 'loot'
  | 'jewel';

export interface PassiveThemeMeta {
  id: PassiveThemeId;
  label: string;
  shortLabel: string;
  accent: string; // Bright primary hue (legend dot, badge, glow)
  unallocFill: string; // Dark tinted interior when unallocated
  unallocStroke: string; // Distinct muted thematic ring when unallocated
  allocFill: string; // Rich luminous interior when allocated
  allocStroke: string; // Crisp bright thematic ring when allocated
  edgeTint: string; // Subtle connection line tint for nodes in same theme
}

export const PASSIVE_THEMES: Record<PassiveThemeId, PassiveThemeMeta> = {
  fire: {
    id: 'fire',
    label: 'Fire & Ignite',
    shortLabel: 'Fire',
    accent: '#FB923C',
    unallocFill: '#2B140A',
    unallocStroke: '#C2571A',
    allocFill: '#8A300F',
    allocStroke: '#FDBA74',
    edgeTint: 'rgba(249, 115, 22, 0.28)',
  },
  cold: {
    id: 'cold',
    label: 'Cold & Freeze',
    shortLabel: 'Cold',
    accent: '#38BDF8',
    unallocFill: '#0C2030',
    unallocStroke: '#0284C7',
    allocFill: '#075985',
    allocStroke: '#7DD3FC',
    edgeTint: 'rgba(56, 189, 248, 0.28)',
  },
  lightning: {
    id: 'lightning',
    label: 'Lightning & Chain',
    shortLabel: 'Lightning',
    accent: '#A5B4FC',
    unallocFill: '#19193A',
    unallocStroke: '#6366F1',
    allocFill: '#3730A3',
    allocStroke: '#C7D2FE',
    edgeTint: 'rgba(129, 140, 248, 0.28)',
  },
  chaos: {
    id: 'chaos',
    label: 'Chaos & Void',
    shortLabel: 'Chaos',
    accent: '#C084FC',
    unallocFill: '#221033',
    unallocStroke: '#9333EA',
    allocFill: '#6B21A8',
    allocStroke: '#E9D5FF',
    edgeTint: 'rgba(192, 132, 252, 0.28)',
  },
  life: {
    id: 'life',
    label: 'Life & Sustain',
    shortLabel: 'Life',
    accent: '#FB7185',
    unallocFill: '#2D0F18',
    unallocStroke: '#BE123C',
    allocFill: '#9F1239',
    allocStroke: '#FDA4AF',
    edgeTint: 'rgba(244, 63, 94, 0.28)',
  },
  es_mana: {
    id: 'es_mana',
    label: 'ES & Arcane',
    shortLabel: 'ES / Spell',
    accent: '#60A5FA',
    unallocFill: '#101C3A',
    unallocStroke: '#2563EB',
    allocFill: '#1D4ED8',
    allocStroke: '#93C5FD',
    edgeTint: 'rgba(96, 165, 250, 0.28)',
  },
  defense: {
    id: 'defense',
    label: 'Armor & Res',
    shortLabel: 'Armor',
    accent: '#CBD5E1',
    unallocFill: '#1E232E',
    unallocStroke: '#64748B',
    allocFill: '#475569',
    allocStroke: '#F1F5F9',
    edgeTint: 'rgba(148, 163, 184, 0.28)',
  },
  melee_phys: {
    id: 'melee_phys',
    label: 'Melee & Bleed',
    shortLabel: 'Melee',
    accent: '#F87171',
    unallocFill: '#2D1111',
    unallocStroke: '#B91C1C',
    allocFill: '#991B1B',
    allocStroke: '#FCA5A5',
    edgeTint: 'rgba(239, 68, 68, 0.28)',
  },
  proj_speed: {
    id: 'proj_speed',
    label: 'Proj & Speed',
    shortLabel: 'Proj / Spd',
    accent: '#34D399',
    unallocFill: '#0C261D',
    unallocStroke: '#059669',
    allocFill: '#047857',
    allocStroke: '#6EE7B7',
    edgeTint: 'rgba(52, 211, 153, 0.28)',
  },
  crit: {
    id: 'crit',
    label: 'Crit & Execute',
    shortLabel: 'Crit',
    accent: '#FACC15',
    unallocFill: '#2B220B',
    unallocStroke: '#CA8A04',
    allocFill: '#A16207',
    allocStroke: '#FEF08A',
    edgeTint: 'rgba(250, 204, 21, 0.28)',
  },
  loot: {
    id: 'loot',
    label: 'Fortune & Relic',
    shortLabel: 'Fortune',
    accent: '#E6BE6A',
    unallocFill: '#261D11',
    unallocStroke: '#9E7937',
    allocFill: '#78571D',
    allocStroke: '#FDE68A',
    edgeTint: 'rgba(212, 168, 83, 0.28)',
  },
  jewel: {
    id: 'jewel',
    label: 'Jewel Socket',
    shortLabel: 'Jewel',
    accent: '#2DD4BF',
    unallocFill: '#0F292B',
    unallocStroke: '#0D9488',
    allocFill: '#0F766E',
    allocStroke: '#99F6E4',
    edgeTint: 'rgba(45, 212, 191, 0.30)',
  },
};

export const PASSIVE_THEME_LIST: PassiveThemeMeta[] = [
  PASSIVE_THEMES.fire,
  PASSIVE_THEMES.cold,
  PASSIVE_THEMES.lightning,
  PASSIVE_THEMES.chaos,
  PASSIVE_THEMES.melee_phys,
  PASSIVE_THEMES.proj_speed,
  PASSIVE_THEMES.crit,
  PASSIVE_THEMES.es_mana,
  PASSIVE_THEMES.life,
  PASSIVE_THEMES.defense,
  PASSIVE_THEMES.loot,
  PASSIVE_THEMES.jewel,
];

export function getPassiveNodeTheme(node: PassiveNodeDef): PassiveThemeMeta {
  if (node.kind === 'jewel') return PASSIVE_THEMES.jewel;
  if (node.kind === 'origin') {
    if (node.origin === 'vanguard') return PASSIVE_THEMES.fire;
    if (node.origin === 'shadow') return PASSIVE_THEMES.proj_speed;
    return PASSIVE_THEMES.es_mana;
  }

  const s = node.stats || {};
  const scores: Record<Exclude<PassiveThemeId, 'jewel'>, number> = {
    fire: 0,
    cold: 0,
    lightning: 0,
    chaos: 0,
    life: 0,
    es_mana: 0,
    defense: 0,
    melee_phys: 0,
    proj_speed: 0,
    crit: 0,
    loot: 0,
  };

  // Stat-driven weights
  if (s.incFire) scores.fire += 4;
  if (s.flatFire) scores.fire += 3;
  if (s.igniteChance) scores.fire += 4;
  if (s.physToFirePct) scores.fire += 4;
  if (s.explodeOnDeathPct) scores.fire += 1.5;

  if (s.incCold) scores.cold += 4;
  if (s.flatCold) scores.cold += 3;
  if (s.chillChance) scores.cold += 4;
  if (s.physToColdPct) scores.cold += 4;
  if (s.crimsonShatter) scores.cold += 3;

  if (s.incLightning) scores.lightning += 4;
  if (s.flatLightning) scores.lightning += 3;
  if (s.shockChance) scores.lightning += 4;
  if (s.physToLightningPct) scores.lightning += 4;
  if (s.chainCount) scores.lightning += 2.5;

  if (s.incChaos) scores.chaos += 4;
  if (s.flatChaos) scores.chaos += 3;
  if (s.fireToChaosPct) scores.chaos += 5;
  if (s.chaosRes && !s.fireRes && !s.armor) scores.chaos += 2;

  if (s.maxLife) scores.life += 3;
  if (s.incLife) scores.life += 3.5;
  if (s.lifeRegen) scores.life += 3;
  if (s.lifeLeechPct) scores.life += 2.5;

  if (s.maxWard) scores.es_mana += 3.5;
  if (s.incEnergyShield) scores.es_mana += 4;
  if (s.maxMana) scores.es_mana += 3;
  if (s.incMana) scores.es_mana += 3;
  if (s.manaRegen || s.incManaRegen || s.manaLeechPct || s.reducedManaCost) scores.es_mana += 3;
  if (s.incSpell) scores.es_mana += 3.5;
  if (s.castSpeed || s.moreCastSpeed) scores.es_mana += 2.5;

  if (s.armor) scores.defense += 4;
  if (s.fireRes && s.coldRes && s.lightningRes) scores.defense += 4;

  if (s.incMelee) scores.melee_phys += 4.5;
  if (s.incPhys || s.flatPhys) scores.melee_phys += 3.5;
  if (s.bleedChance) scores.melee_phys += 4;
  if (s.aoeRadius || s.moreAoeRadius || s.incAoeDamage) scores.melee_phys += 2.2;

  if (s.extraProjectiles) scores.proj_speed += 4;
  if (s.incProjectile) scores.proj_speed += 4;
  if (s.pierceCount || s.forkCount || s.projectileReturn || s.randomProjectileDirections) scores.proj_speed += 3.5;
  if (s.attackSpeed || s.moreAttackSpeed) scores.proj_speed += 2.5;
  if (s.moveSpeed || s.evasion) scores.proj_speed += 2.2;

  if (s.critChance) scores.crit += 3.5;
  if (s.flatCritChance) scores.crit += 4.5;
  if (s.critMulti) scores.crit += 3.5;
  if (s.castOnCritEnabled) scores.crit += 4.5;
  if (s.doubleCastChance) scores.crit += 2;

  if (s.itemQuantity || s.itemRarity) scores.loot += 5;
  if (s.skillLevelAll) scores.loot += 2.5;

  // Cluster & name contextual reinforcement so wheels share cohesive color identity
  const text = `${node.cluster || ''} ${node.name}`.toLowerCase();
  if (/pyro|infernal|supernova|fire|ember|flame|cinder|ash|crucible/.test(text) && !/frostfire/.test(text)) {
    scores.fire += 3.5;
  }
  if (/glacial|cryo|zero|frost|cold|rime|ice/.test(text)) scores.cold += 3.5;
  if (/storm|voltaic|tempest|lightning|thunder|arc/.test(text)) scores.lightning += 3.5;
  if (/void|chaos|venom|nightshade|abyss|plague/.test(text)) scores.chaos += 3.5;
  if (/vitality|bloodline|titanblood|immortal|life/.test(text)) scores.life += 3.5;
  if (/arcane|arcana|eldritch|mana|sanctum|spell/.test(text)) scores.es_mana += 3.5;
  if (/bastion|fortress|juggernaut|iron|monolith|citadel|adamant/.test(text)) scores.defense += 3.5;
  if (/bleed|hemorrhage|rending|sanguine|colossus|seismic|worldshaker|tectonic|breaker|vanguard|slaughter/.test(text)) {
    scores.melee_phys += 3.5;
  }
  if (/gale|volley|arrow|salvo|quiver|ricochet|quicksilver|marksman/.test(text)) scores.proj_speed += 3.5;
  if (/assassin|execution|nightblade|phantom|crit/.test(text)) scores.crit += 3.5;
  if (/fortune|reliquary|nexus/.test(text)) scores.loot += 3.5;

  let best: Exclude<PassiveThemeId, 'jewel'> = 'loot';
  let bestScore = -1;
  for (const key of Object.keys(scores) as Exclude<PassiveThemeId, 'jewel'>[]) {
    if (scores[key] > bestScore) {
      bestScore = scores[key];
      best = key;
    }
  }
  return PASSIVE_THEMES[best];
}
