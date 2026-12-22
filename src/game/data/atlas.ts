import { ActiveRunTarget, AtlasPassiveDef, CampaignZoneDef, CrestId, WaystoneItem, WaystoneMod } from '../types';
import { nextUid } from './items';

export const CAMPAIGN_ZONES: CampaignZoneDef[] = [
  {
    id: 'act1_nave',
    act: 1,
    name: 'Shattered Nave of Cinders',
    biome: 'cathedral',
    areaLevel: 1,
    bossName: 'Warden Malakor, Bone Prelate',
    killsToBoss: 24,
    description: 'Obsidian cathedral aisles crawling with skeletal zealots and ash acolytes.',
  },
  {
    id: 'act2_ossuary',
    act: 2,
    name: 'Weeping Ossuary',
    biome: 'ossuary',
    areaLevel: 5,
    bossName: 'Arch-Lich Vespera',
    killsToBoss: 28,
    description: 'Vaults of gilded skulls where frost-bound knights guard forgotten reliquaries.',
  },
  {
    id: 'act3_foundry',
    act: 3,
    name: 'Crucible Foundry',
    biome: 'foundry',
    areaLevel: 10,
    bossName: 'Forge-Titan Ignis',
    killsToBoss: 32,
    description: 'Molten channels and iron walkways patrolled by cinder hulks and pyromancers.',
  },
  {
    id: 'act4_sanctum',
    act: 4,
    name: 'Sanctum of Fractured Gold',
    biome: 'sanctum',
    areaLevel: 15,
    bossName: 'Inquisitor Seraphine',
    killsToBoss: 36,
    description: 'High altars crackling with chained lightning and gilded sentinel legions.',
  },
  {
    id: 'act5_voidspire',
    act: 5,
    name: 'Spire of the Eclipse',
    biome: 'voidspire',
    areaLevel: 20,
    bossName: 'Herald of the Ashen Crown',
    killsToBoss: 40,
    description: 'The threshold of the Atlas. Defeat the Herald to unlock Tier 1–16 Atlas Waystones.',
  },
];

export const WAYSTONE_MOD_POOL: WaystoneMod[] = [
  { id: 'wm_frenzy', label: 'Monsters deal +24% Increased Damage', danger: 2, iiqBonus: 18, iirBonus: 22, packSizeBonus: 10, monsterDamagePct: 24 },
  { id: 'wm_armored', label: 'Monsters have +40% More Life', danger: 2, iiqBonus: 20, iirBonus: 24, packSizeBonus: 12, monsterLifePct: 40 },
  { id: 'wm_hasted', label: 'Monsters have +28% Movement & Attack Speed', danger: 3, iiqBonus: 24, iirBonus: 28, packSizeBonus: 14, monsterSpeedPct: 28 },
  { id: 'wm_proj', label: 'Monsters fire +2 Additional Projectiles', danger: 3, iiqBonus: 26, iirBonus: 30, packSizeBonus: 14, extraMonsterProj: 2 },
  { id: 'wm_twin', label: 'Area contains Twin Map Bosses (2x Boss Loot)', danger: 4, iiqBonus: 32, iirBonus: 45, packSizeBonus: 16, twinBoss: true },
  { id: 'wm_res', label: 'Monsters have +30% Elemental Resistance', danger: 2, iiqBonus: 16, iirBonus: 22, packSizeBonus: 10, elementalResPct: 30 },
  { id: 'wm_swarm', label: 'Massive Monster Packs (+28% Pack Size, +25% Monster Life)', danger: 2, iiqBonus: 22, iirBonus: 20, packSizeBonus: 28, monsterLifePct: 25 },
  { id: 'wm_brutal', label: 'Deadly Strikes (+35% Monster Damage, +35% Rarity)', danger: 3, iiqBonus: 25, iirBonus: 35, packSizeBonus: 12, monsterDamagePct: 35 },
];

const MAP_BIOMES: { name: string; biome: WaystoneItem['biome']; boss: string }[] = [
  { name: 'Crimson Basilica', biome: 'cathedral', boss: 'Archbishop Cinder' },
  { name: 'Gilded Catacombs', biome: 'ossuary', boss: 'Sovereign Boneweaver' },
  { name: 'Slag Furnace', biome: 'foundry', boss: 'Molten Colossus' },
  { name: 'Vault of Mirrors', biome: 'sanctum', boss: 'Prism Arbiter' },
  { name: 'Abyssal Observatory', biome: 'voidspire', boss: 'Eclipse Harbinger' },
];

export const ATLAS_PASSIVES: AtlasPassiveDef[] = [
  { id: 'ap_pack', name: 'Teeming Reliquaries', description: '+22% Monster Pack Size in all Atlas Maps.', cost: 1, effect: { packSizePct: 22 } },
  { id: 'ap_curr', name: 'Alchemist Veins', description: '+35% Currency Orb drop rate from all monsters.', cost: 1, effect: { currencyDropPct: 35 } },
  { id: 'ap_sustain', name: 'Cartographer Compass', description: '+45% Waystone drop sustain & higher tier bias.', cost: 1, effect: { waystoneSustainPct: 45 } },
  { id: 'ap_xp', name: 'Scholar of Ashes', description: '+30% Character & Skill XP gained in Atlas Maps.', cost: 1, effect: { xpBonusPct: 30 } },
  { id: 'ap_exalt', name: 'Exalted Resonance', description: '+55% chance for Rare drops to roll T6/T7 Exalted affixes.', cost: 1, requires: 'ap_curr', effect: { exaltedChancePct: 55 } },
  { id: 'ap_lp', name: 'Eternity Conflux', description: '+65% higher Legendary Potential (1–4 LP) on Unique drops.', cost: 1, requires: 'ap_exalt', effect: { uniqueLpChancePct: 65 } },
  { id: 'ap_slates', name: 'Divinity Quarry', description: '+70% Divinity Slate & Passive Jewel drop frequency.', cost: 1, requires: 'ap_pack', effect: { slateDropPct: 70 } },
  { id: 'ap_boss_dbl', name: 'Reliquary Overlord', description: '50% chance for Map Bosses to drop double Uniques & Currencies.', cost: 1, requires: 'ap_sustain', effect: { bossDoubleDropPct: 50 } },
  { id: 'ap_crest', name: 'Sovereign Trail', description: '+60% Pinnacle Crest Fragment drop chance from Tier 5+ Map Bosses.', cost: 1, requires: 'ap_boss_dbl', effect: { crestDropPct: 60 } },
  { id: 'ap_mega_pack', name: 'Abyssal Breach', description: '+35% Monster Pack Size and +25% Currency Drops.', cost: 2, requires: 'ap_slates', effect: { packSizePct: 35, currencyDropPct: 25 } },
  { id: 'ap_apex_exalt', name: 'T7 Singularity', description: '+85% Exalted drop chance and +50% LP roll luck.', cost: 2, requires: 'ap_lp', effect: { exaltedChancePct: 85, uniqueLpChancePct: 50 } },
  { id: 'ap_sovereign_wrath', name: 'Crown of Embers', description: '100% Double Boss Loot & +40% Experience in Tier 8+ Maps.', cost: 2, requires: 'ap_crest', effect: { bossDoubleDropPct: 100, xpBonusPct: 40 } },
];

export const CREST_META: Record<CrestId, { name: string; color: string; short: string }> = {
  crest_ember: { name: 'Crest of Embers', color: '#F59E0B', short: 'Ember' },
  crest_rime: { name: 'Crest of Rime', color: '#38BDF8', short: 'Rime' },
  crest_tempest: { name: 'Crest of Tempest', color: '#60A5FA', short: 'Tempest' },
  crest_void: { name: 'Crest of the Void', color: '#C084FC', short: 'Void' },
};

export function generateWaystone(tier: number, rarity: WaystoneItem['rarity'] = 'normal'): WaystoneItem {
  const clampedTier = Math.max(1, Math.min(16, tier));
  const picked = MAP_BIOMES[Math.floor(Math.random() * MAP_BIOMES.length)];
  const ws: WaystoneItem = {
    id: nextUid('ws'),
    name: `${picked.name}`,
    biome: picked.biome,
    tier: clampedTier,
    rarity,
    mods: [],
    iiq: clampedTier * 8,
    iir: clampedTier * 12,
    packSize: clampedTier * 4,
  };
  if (rarity === 'magic') return rollWaystoneWithOrb(ws, 'transmute');
  if (rarity === 'rare') return rollWaystoneWithOrb(ws, 'alchemy');
  return ws;
}

export function recalcWaystoneBonuses(ws: WaystoneItem): WaystoneItem {
  const baseIiq = ws.tier * 8;
  const baseIir = ws.tier * 12;
  const basePack = ws.tier * 4;
  const modIiq = ws.mods.reduce((s, m) => s + m.iiqBonus, 0);
  const modIir = ws.mods.reduce((s, m) => s + m.iirBonus, 0);
  const modPack = ws.mods.reduce((s, m) => s + m.packSizeBonus, 0);
  const corruptMult = ws.corrupted ? 1.25 : 1;
  return {
    ...ws,
    iiq: Math.round((baseIiq + modIiq) * corruptMult),
    iir: Math.round((baseIir + modIir) * corruptMult),
    packSize: Math.round((basePack + modPack) * corruptMult),
  };
}

export function rollWaystoneWithOrb(
  ws: WaystoneItem,
  orb: 'transmute' | 'alchemy' | 'chaos' | 'corruption'
): WaystoneItem {
  if (ws.corrupted) return ws;
  const pool = [...WAYSTONE_MOD_POOL];
  const takeMods = (count: number): WaystoneMod[] => {
    const out: WaystoneMod[] = [];
    for (let i = 0; i < count && pool.length > 0; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  };

  if (orb === 'transmute') {
    return recalcWaystoneBonuses({ ...ws, rarity: 'magic', mods: takeMods(2) });
  }
  if (orb === 'alchemy' || orb === 'chaos') {
    return recalcWaystoneBonuses({ ...ws, rarity: 'rare', mods: takeMods(4) });
  }
  if (orb === 'corruption') {
    const extraMods = takeMods(Math.min(6, Math.max(5, ws.mods.length + 2)));
    const nextTier = Math.random() < 0.45 ? Math.min(16, ws.tier + 1) : ws.tier;
    return recalcWaystoneBonuses({
      ...ws,
      tier: nextTier,
      rarity: 'corrupted',
      corrupted: true,
      mods: extraMods,
    });
  }
  return ws;
}

export function buildCampaignRun(zone: CampaignZoneDef): ActiveRunTarget {
  return {
    mode: 'campaign',
    zoneId: zone.id,
    areaLevel: zone.areaLevel,
    name: `Act ${zone.act}: ${zone.name}`,
    biome: zone.biome,
    bossName: zone.bossName,
    killsToBoss: zone.killsToBoss,
    iiq: (zone.act - 1) * 12,
    iir: (zone.act - 1) * 18,
    packSize: (zone.act - 1) * 8,
    monsterLifeMult: 1,
    monsterDamageMult: 1,
    monsterSpeedMult: 1,
    extraMonsterProj: 0,
    twinBoss: false,
  };
}

export function buildWaystoneRun(ws: WaystoneItem, atlasBonusPack = 0): ActiveRunTarget {
  const biomeDef = MAP_BIOMES.find((b) => b.biome === ws.biome) || MAP_BIOMES[0];
  const mLife = 1 + ws.mods.reduce((s, m) => s + (m.monsterLifePct || 0), 0) / 100;
  const mDmg = 1 + ws.mods.reduce((s, m) => s + (m.monsterDamagePct || 0), 0) / 100;
  const mSpd = 1 + ws.mods.reduce((s, m) => s + (m.monsterSpeedPct || 0), 0) / 100;
  const mProj = ws.mods.reduce((s, m) => s + (m.extraMonsterProj || 0), 0);
  const twinBoss = ws.mods.some((m) => m.twinBoss);

  return {
    mode: 'atlas',
    waystone: ws,
    areaLevel: 21 + ws.tier * 2,
    name: `T${ws.tier} ${ws.name}`,
    biome: ws.biome,
    bossName: biomeDef.boss,
    killsToBoss: 34 + Math.floor(ws.tier * 1.5),
    iiq: ws.iiq,
    iir: ws.iir,
    packSize: ws.packSize + atlasBonusPack,
    monsterLifeMult: mLife,
    monsterDamageMult: mDmg,
    monsterSpeedMult: mSpd,
    extraMonsterProj: mProj,
    twinBoss,
  };
}

export function buildPinnacleRun(): ActiveRunTarget {
  return {
    mode: 'pinnacle',
    areaLevel: 50,
    name: 'Throne of the Ashen Sovereign',
    biome: 'voidspire',
    bossName: 'The Ashen Sovereign',
    killsToBoss: 12,
    iiq: 260,
    iir: 420,
    packSize: 45,
    monsterLifeMult: 2.4,
    monsterDamageMult: 1.7,
    monsterSpeedMult: 1.25,
    extraMonsterProj: 2,
    twinBoss: false,
  };
}

export function sumAtlasEffects(allocatedIds: string[]) {
  const totals = {
    currencyDropPct: 0,
    exaltedChancePct: 0,
    uniqueLpChancePct: 0,
    slateDropPct: 0,
    packSizePct: 0,
    bossDoubleDropPct: 0,
    waystoneSustainPct: 0,
    crestDropPct: 0,
    xpBonusPct: 0,
  };
  for (const id of allocatedIds) {
    const def = ATLAS_PASSIVES.find((p) => p.id === id);
    if (!def) continue;
    totals.currencyDropPct += def.effect.currencyDropPct || 0;
    totals.exaltedChancePct += def.effect.exaltedChancePct || 0;
    totals.uniqueLpChancePct += def.effect.uniqueLpChancePct || 0;
    totals.slateDropPct += def.effect.slateDropPct || 0;
    totals.packSizePct += def.effect.packSizePct || 0;
    totals.bossDoubleDropPct += def.effect.bossDoubleDropPct || 0;
    totals.waystoneSustainPct += def.effect.waystoneSustainPct || 0;
    totals.crestDropPct += def.effect.crestDropPct || 0;
    totals.xpBonusPct += def.effect.xpBonusPct || 0;
  }
  return totals;
}
