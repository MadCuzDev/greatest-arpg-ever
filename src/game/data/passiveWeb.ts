import { OriginId, PassiveNodeDef } from '../types';

export interface OriginDef {
  id: OriginId;
  name: string;
  title: string;
  tagline: string;
  portrait: string;
  startNodeId: string;
  starterPrimary: 'cinder_cleave' | 'sanguine_blades' | 'tempest_lance';
  starterSecondary: 'solar_judgement' | 'gale_barrage' | 'rift_nova';
  starterSupport: 'inc_aoe' | 'pierce' | 'chain';
  accent: string;
  baseStats: { life: number; ward: number; armor: number; evasion: number };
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
    baseStats: { life: 155, ward: 20, armor: 80, evasion: 25 },
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow',
    title: 'Wraith of the Gilded Dagger',
    tagline: 'Starts at the Viridian Gale hub. Masters blinding crit velocity, extra projectiles, chains, forks, and Cast on Crit triggers.',
    portrait: '/src/assets/images/origin_shadow_1797960591515.jpg',
    startNodeId: 'origin_shadow',
    starterPrimary: 'sanguine_blades',
    starterSecondary: 'gale_barrage',
    starterSupport: 'pierce',
    accent: '#10B981',
    baseStats: { life: 125, ward: 35, armor: 30, evasion: 95 },
  },
  occultist: {
    id: 'occultist',
    name: 'Occultist',
    title: 'Astrolabe Heretic',
    tagline: 'Starts at the Sapphire Reliquary hub. Masters elemental devastation, massive spell novas, ward shields, and chain-shatter packs.',
    portrait: '/src/assets/images/origin_occultist_1797960593494.jpg',
    startNodeId: 'origin_occultist',
    starterPrimary: 'tempest_lance',
    starterSecondary: 'rift_nova',
    starterSupport: 'chain',
    accent: '#60A5FA',
    baseStats: { life: 115, ward: 85, armor: 25, evasion: 40 },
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
    stats: { maxWard: 45, incSpell: 15, aoeRadius: 10 },
    description: 'Starting hub of the Occultist. +45 Max Ward, +15% Spell Damage, +10% Area Radius.',
  });

  // Inner spokes connecting origins to Nexus Core
  add({ id: 'spoke_v1', name: 'Forged Will', kind: 'small', x: -80, y: 58, stats: { incLife: 6, incDamage: 10 }, description: '+6% Max Life, +10% Damage.' });
  add({ id: 'spoke_s1', name: 'Quickened Step', kind: 'small', x: 80, y: 58, stats: { attackCastSpeed: 6, moveSpeed: 6 }, description: '+6% Attack & Cast Speed, +6% Move Speed.' });
  add({ id: 'spoke_o1', name: 'Arcane Insight', kind: 'small', x: 0, y: -74, stats: { incSpell: 12, maxWard: 18 }, description: '+12% Spell Damage, +18 Max Ward.' });
  link('origin_vanguard', 'spoke_v1'); link('spoke_v1', 'nexus_core');
  link('origin_shadow', 'spoke_s1'); link('spoke_s1', 'nexus_core');
  link('origin_occultist', 'spoke_o1'); link('spoke_o1', 'nexus_core');

  // Inner ring highways connecting the 3 origins to each other
  // Vanguard <-> Shadow (Bottom highway)
  add({ id: 'hw_vs1', name: 'Iron Reflexes Path', kind: 'small', x: -75, y: 152, stats: { armor: 30, attackCastSpeed: 5 }, description: '+30 Armor, +5% Speed.' });
  add({ id: 'hw_vs_mid', name: 'Mercenary Resolve', kind: 'notable', cluster: 'Southern Highway', x: 0, y: 168, stats: { incLife: 10, attackCastSpeed: 10, lifeLeechPct: 1.5 }, description: '+10% Max Life, +10% Speed, +1.5% Life Leech.' });
  add({ id: 'hw_vs2', name: 'Predator Instinct', kind: 'small', x: 75, y: 152, stats: { evasion: 30, critMulti: 14 }, description: '+30 Evasion, +14% Crit Multiplier.' });
  link('origin_vanguard', 'hw_vs1'); link('hw_vs1', 'hw_vs_mid'); link('hw_vs_mid', 'hw_vs2'); link('hw_vs2', 'origin_shadow');

  // Vanguard <-> Occultist (West highway)
  add({ id: 'hw_vo1', name: 'Cinder Chant', kind: 'small', x: -162, y: 15, stats: { incFire: 14, fireRes: 10 }, description: '+14% Fire Damage, +10% Fire Resistance.' });
  add({ id: 'hw_vo_mid', name: 'Templar Conviction', kind: 'notable', cluster: 'Western Highway', x: -138, y: -62, stats: { aoeRadius: 16, incAoeDamage: 22, maxLife: 30 }, description: '+16% Area Radius, +22% Area Damage, +30 Max Life.' });
  add({ id: 'hw_vo2', name: 'Sacred Ember', kind: 'small', x: -82, y: -120, stats: { incFire: 12, maxWard: 20 }, description: '+12% Fire Damage, +20 Max Ward.' });
  link('origin_vanguard', 'hw_vo1'); link('hw_vo1', 'hw_vo_mid'); link('hw_vo_mid', 'hw_vo2'); link('hw_vo2', 'origin_occultist');

  // Shadow <-> Occultist (East highway)
  add({ id: 'hw_so1', name: 'Stormtouched Grace', kind: 'small', x: 162, y: 15, stats: { incLightning: 14, lightningRes: 10 }, description: '+14% Lightning Damage, +10% Lightning Resistance.' });
  add({ id: 'hw_so_mid', name: 'Trickster Conduit', kind: 'notable', cluster: 'Eastern Highway', x: 138, y: -62, stats: { critChance: 35, critMulti: 25, maxWard: 30 }, description: '+35% Crit Chance, +25% Crit Multi, +30 Max Ward.' });
  add({ id: 'hw_so2', name: 'Arcane Velocity', kind: 'small', x: 82, y: -120, stats: { attackCastSpeed: 7, incCold: 12 }, description: '+7% Speed, +12% Cold Damage.' });
  link('origin_shadow', 'hw_so1'); link('hw_so1', 'hw_so_mid'); link('hw_so_mid', 'hw_so2'); link('hw_so2', 'origin_occultist');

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
  add({ id: 'out_n1', name: 'Astral Step', kind: 'small', x: 0, y: -212, stats: { incSpell: 14, maxWard: 18 }, description: '+14% Spell Damage, +18 Max Ward.' });
  link('origin_occultist', 'out_n1'); link('out_n1', 'jewel_n');

  add({ id: 'out_nw1', name: 'Pyromancer Stride', kind: 'small', x: -202, y: -96, stats: { incFire: 14, aoeRadius: 6 }, description: '+14% Fire Damage, +6% Area Radius.' });
  link('hw_vo_mid', 'out_nw1'); link('out_nw1', 'jewel_nw');

  add({ id: 'out_ne1', name: 'Tempest Stride', kind: 'small', x: 202, y: -96, stats: { incLightning: 14, attackCastSpeed: 6 }, description: '+14% Lightning Damage, +6% Speed.' });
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
  add({ id: 'ring_ee', name: 'Gale Wall', kind: 'small', x: 315, y: 0, stats: { attackCastSpeed: 7, incProjectile: 14 }, description: '+7% Speed, +14% Projectile Damage.' });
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

  // 3. Arcane Conduit Wheel (North — Spell, Ward & AoE)
  add({ id: 'cl_arc_1', name: 'Runic Weaving', kind: 'small', cluster: 'Arcane Wheel', x: -46, y: -355, stats: { incSpell: 16, maxWard: 25 }, description: '+16% Spell Damage, +25 Max Ward.' });
  add({ id: 'cl_arc_2', name: 'Eldritch Reach', kind: 'small', cluster: 'Arcane Wheel', x: 46, y: -355, stats: { incSpell: 16, aoeRadius: 10 }, description: '+16% Spell Damage, +10% Area Radius.' });
  add({ id: 'cl_arc_not', name: 'Arcane Conduit', kind: 'notable', cluster: 'Arcane Wheel', x: 0, y: -412, stats: { incSpell: 35, aoeRadius: 18, doubleCastChance: 15, maxWard: 50 }, description: '+35% Spell Damage, +18% Area Radius, +15% Echo Cast Chance, +50 Max Ward.' });
  link('jewel_n', 'cl_arc_1'); link('jewel_n', 'cl_arc_2'); link('cl_arc_1', 'cl_arc_not'); link('cl_arc_2', 'cl_arc_not');

  // 4. Stormcaller Wheel (N-NE — Lightning & Chain)
  add({ id: 'cl_lit_1', name: 'Sparking Wire', kind: 'small', cluster: 'Stormcaller Wheel', x: 108, y: -332, stats: { incLightning: 16, shockChance: 18 }, description: '+16% Lightning Damage, +18% Shock Chance.' });
  add({ id: 'cl_lit_2', name: 'Crackling Surge', kind: 'small', cluster: 'Stormcaller Wheel', x: 192, y: -312, stats: { incLightning: 16, attackCastSpeed: 7 }, description: '+16% Lightning Damage, +7% Cast Speed.' });
  add({ id: 'cl_lit_not', name: 'Tempest Arc', kind: 'notable', cluster: 'Stormcaller Wheel', x: 158, y: -385, stats: { incLightning: 35, chainCount: 1, shockChance: 30 }, description: '+35% Lightning Damage, +1 Additional Chain, +30% Shock Chance.' });
  link('ring_nne', 'cl_lit_1'); link('ring_nne', 'cl_lit_2'); link('cl_lit_1', 'cl_lit_not'); link('cl_lit_2', 'cl_lit_not');

  // 5. Forking Gale Wheel (NE — Projectiles & Fork)
  add({ id: 'cl_proj_1', name: 'Keen Fletching', kind: 'small', cluster: 'Gale Wheel', x: 295, y: -235, stats: { incProjectile: 16, pierceCount: 1 }, description: '+16% Projectile Damage, +1 Pierce.' });
  add({ id: 'cl_proj_2', name: 'Split Wind', kind: 'small', cluster: 'Gale Wheel', x: 352, y: -178, stats: { incProjectile: 16, attackCastSpeed: 7 }, description: '+16% Projectile Damage, +7% Speed.' });
  add({ id: 'cl_proj_not', name: 'Forking Gale', kind: 'notable', cluster: 'Gale Wheel', x: 382, y: -252, stats: { extraProjectiles: 1, forkCount: 1, incProjectile: 30 }, description: '+1 Additional Projectile, +1 Fork, +30% Projectile Damage.' });
  link('jewel_ne', 'cl_proj_1'); link('jewel_ne', 'cl_proj_2'); link('cl_proj_1', 'cl_proj_not'); link('cl_proj_2', 'cl_proj_not');

  // 6. Assassin's Precision Wheel (East — Crit & CoC)
  add({ id: 'cl_crit_1', name: 'Heartseeker Eye', kind: 'small', cluster: 'Assassin Wheel', x: 390, y: -44, stats: { critChance: 28, critMulti: 15 }, description: '+28% Crit Chance, +15% Crit Multiplier.' });
  add({ id: 'cl_crit_2', name: 'Lethal Tempo', kind: 'small', cluster: 'Assassin Wheel', x: 390, y: 44, stats: { critChance: 28, attackCastSpeed: 7 }, description: '+28% Crit Chance, +7% Speed.' });
  add({ id: 'cl_crit_not', name: 'Lethal Ambush', kind: 'notable', cluster: 'Assassin Wheel', x: 452, y: 0, stats: { flatCritChance: 2.0, critChance: 45, critMulti: 45 }, description: '+2% Base Crit Chance, +45% Crit Chance, +45% Crit Multiplier.' });
  link('ring_ee', 'cl_crit_1'); link('ring_ee', 'cl_crit_2'); link('cl_crit_1', 'cl_crit_not'); link('cl_crit_2', 'cl_crit_not');

  // 7. Ricochet Volley Wheel (SE — Extra Proj, Chain & Pierce)
  add({ id: 'cl_vol_1', name: 'Piercing Salvo', kind: 'small', cluster: 'Volley Wheel', x: 375, y: 175, stats: { pierceCount: 1, incProjectile: 16 }, description: '+1 Pierce, +16% Projectile Damage.' });
  add({ id: 'cl_vol_2', name: 'Swift Quiver', kind: 'small', cluster: 'Volley Wheel', x: 318, y: 235, stats: { attackCastSpeed: 8, moveSpeed: 6 }, description: '+8% Speed, +6% Move Speed.' });
  add({ id: 'cl_vol_not', name: 'Endless Barrage', kind: 'notable', cluster: 'Volley Wheel', x: 392, y: 255, stats: { extraProjectiles: 2, chainCount: 1, attackCastSpeed: 12 }, description: '+2 Additional Projectiles, +1 Chain, +12% Attack & Cast Speed.' });
  link('jewel_e', 'cl_vol_1'); link('jewel_e', 'cl_vol_2'); link('cl_vol_1', 'cl_vol_not'); link('cl_vol_2', 'cl_vol_not');

  // 8. Razor Bleed & Speed Wheel (S-SE — Physical, Bleed & Crit)
  add({ id: 'cl_bld_1', name: 'Jagged Steel', kind: 'small', cluster: 'Bleed Wheel', x: 196, y: 318, stats: { incPhys: 18, bleedChance: 20 }, description: '+18% Physical Damage, +20% Bleed Chance.' });
  add({ id: 'cl_bld_2', name: 'Arterial Strike', kind: 'small', cluster: 'Bleed Wheel', x: 112, y: 335, stats: { ailmentEffect: 22, critMulti: 18 }, description: '+22% Ailment Effect, +18% Crit Multiplier.' });
  add({ id: 'cl_bld_not', name: 'Crimson Rupture', kind: 'notable', cluster: 'Bleed Wheel', x: 162, y: 388, stats: { incPhys: 38, bleedChance: 35, ailmentEffect: 35, explodeOnDeathPct: 8 }, description: '+38% Phys Damage, +35% Bleed, Bleeding foes explode for 8% Life.' });
  link('ring_sse', 'cl_bld_1'); link('ring_sse', 'cl_bld_2'); link('cl_bld_1', 'cl_bld_not'); link('cl_bld_2', 'cl_bld_not');

  // 9. Sanguine Constitution Wheel (South — Huge Life & Leech)
  add({ id: 'cl_life_1', name: 'Iron Vitality', kind: 'small', cluster: 'Vitality Wheel', x: -46, y: 352, stats: { incLife: 9, maxLife: 25 }, description: '+9% Max Life, +25 Max Life.' });
  add({ id: 'cl_life_2', name: 'Blood Drinker', kind: 'small', cluster: 'Vitality Wheel', x: 46, y: 352, stats: { incLife: 9, lifeLeechPct: 1.2 }, description: '+9% Max Life, +1.2% Life Leech.' });
  add({ id: 'cl_life_not', name: 'Constitution of Blood', kind: 'notable', cluster: 'Vitality Wheel', x: 0, y: 412, stats: { incLife: 22, maxLife: 80, lifeRegen: 18, lifeLeechPct: 2.0 }, description: '+22% Max Life, +80 Max Life, +18 Life Regen, +2% Life Leech.' });
  link('jewel_s', 'cl_life_1'); link('jewel_s', 'cl_life_2'); link('cl_life_1', 'cl_life_not'); link('cl_life_2', 'cl_life_not');

  // 10. Executioner's Reach Wheel (S-SW — Melee, AoE & Armor)
  add({ id: 'cl_exe_1', name: 'Titanic Cleave', kind: 'small', cluster: 'Executioner Wheel', x: -112, y: 335, stats: { incMelee: 18, aoeRadius: 8 }, description: '+18% Melee Damage, +8% Area Radius.' });
  add({ id: 'cl_exe_2', name: 'Crushing Blow', kind: 'small', cluster: 'Executioner Wheel', x: -196, y: 318, stats: { incMelee: 18, flatPhys: 8 }, description: '+18% Melee Damage, +8 Flat Physical.' });
  add({ id: 'cl_exe_not', name: "Executioner's Reach", kind: 'notable', cluster: 'Executioner Wheel', x: -162, y: 388, stats: { incMelee: 42, aoeRadius: 20, moreDamage: 14 }, description: '+42% Melee Damage, +20% Area Radius, 14% More Damage.' });
  link('ring_ssw', 'cl_exe_1'); link('ring_ssw', 'cl_exe_2'); link('cl_exe_1', 'cl_exe_not'); link('cl_exe_2', 'cl_exe_not');

  // 11. Iron Bastion Wheel (SW — Resistances & Armor)
  add({ id: 'cl_arm_1', name: 'Gilded Plate', kind: 'small', cluster: 'Bastion Wheel', x: -322, y: 235, stats: { armor: 55, fireRes: 12, coldRes: 12 }, description: '+55 Armor, +12% Fire & Cold Res.' });
  add({ id: 'cl_arm_2', name: 'Unbroken Ward', kind: 'small', cluster: 'Bastion Wheel', x: -375, y: 175, stats: { armor: 55, lightningRes: 12, chaosRes: 10 }, description: '+55 Armor, +12% Lightning, +10% Chaos Res.' });
  add({ id: 'cl_arm_not', name: 'Aegis of the Crucible', kind: 'notable', cluster: 'Bastion Wheel', x: -395, y: 255, stats: { armor: 140, fireRes: 18, coldRes: 18, lightningRes: 18, maxLife: 55 }, description: '+140 Armor, +18% All Elemental Res, +55 Max Life.' });
  link('jewel_w', 'cl_arm_1'); link('jewel_w', 'cl_arm_2'); link('cl_arm_1', 'cl_arm_not'); link('cl_arm_2', 'cl_arm_not');

  // 12. Colossal AoE Wheel (West — Massive Area & Double Strike)
  add({ id: 'cl_aoe_1', name: 'Seismic Force', kind: 'small', cluster: 'Seismic Wheel', x: -392, y: -44, stats: { aoeRadius: 12, incAoeDamage: 16 }, description: '+12% Area Radius, +16% Area Damage.' });
  add({ id: 'cl_aoe_2', name: 'Shockwave Tempo', kind: 'small', cluster: 'Seismic Wheel', x: -392, y: 44, stats: { attackCastSpeed: 8, incAoeDamage: 16 }, description: '+8% Speed, +16% Area Damage.' });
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
