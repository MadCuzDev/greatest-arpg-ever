import {
  ActiveRunTarget,
  ActTownDef,
  AtlasMapDef,
  AtlasPassiveDef,
  BossVariantId,
  CampaignZoneDef,
  CrestId,
  WaystoneItem,
  WaystoneMod,
} from '../types';
import { nextUid } from './items';

export interface ActBossMeta {
  variant: BossVariantId;
  act?: 1 | 2 | 3 | 4;
  name: string;
  title: string;
  accentColor: string;
  secondaryColor: string;
  barGradient: string;
  borderColor: string;
  signatureUniqueId: string;
  signatureUniqueName: string;
  mechanicsSummary: string;
  phases: number;
}

export const ACT_BOSS_META: Record<BossVariantId, ActBossMeta> = {
  act1_prelate: {
    variant: 'act1_prelate',
    act: 1,
    name: 'Malakor, Bone Prelate',
    title: 'High Prelate of the Ashen Cathedral',
    accentColor: '#EF4444',
    secondaryColor: '#F59E0B',
    barGradient: 'from-[#7F1D1D] via-[#DC2626] to-[#F59E0B]',
    borderColor: '#C82828',
    signatureUniqueId: 'u_malakor_mitre',
    signatureUniqueName: "Malakor's Blazing Mitre",
    mechanicsSummary: 'Consecrated Pyre Pillars · Rotating Inquisitor Cross · Phase 2 Sanctified Barrage',
    phases: 2,
  },
  act2_archlich: {
    variant: 'act2_archlich',
    act: 2,
    name: 'Arch-Lich Vespera',
    title: 'Sovereign of the Weeping Ossuary',
    accentColor: '#38BDF8',
    secondaryColor: '#A7F3D0',
    barGradient: 'from-[#1E3A8A] via-[#0284C7] to-[#67E8F9]',
    borderColor: '#0284C7',
    signatureUniqueId: 'u_vespera_phylactery',
    signatureUniqueName: "Vespera's Rime Phylactery",
    mechanicsSummary: 'Rime Shatter Novas · Bone-Lance Spiral · Phase 2 Summoned Sepulchre Guard',
    phases: 2,
  },
  act3_forgetitan: {
    variant: 'act3_forgetitan',
    act: 3,
    name: 'Forge-Titan Ignis',
    title: 'Colossus of the Crucible Foundry',
    accentColor: '#F97316',
    secondaryColor: '#FDE047',
    barGradient: 'from-[#7C2D12] via-[#EA580C] to-[#FACC15]',
    borderColor: '#EA580C',
    signatureUniqueId: 'u_ignis_gauntlets',
    signatureUniqueName: 'Crucible-Breaker Gauntlets',
    mechanicsSummary: 'Anvil Quake Slams · Molten Slag Mortar · Phase 2 Overheated Triple-Cascade',
    phases: 2,
  },
  act4_herald: {
    variant: 'act4_herald',
    act: 4,
    name: 'Herald of the Ashen Crown',
    title: 'Warden of the Shattered Eclipse',
    accentColor: '#C084FC',
    secondaryColor: '#D4A853',
    barGradient: 'from-[#4C1D95] via-[#9333EA] to-[#F59E0B]',
    borderColor: '#9333EA',
    signatureUniqueId: 'u_herald_signet',
    signatureUniqueName: 'Signet of the Shattered Eclipse',
    mechanicsSummary: '3-Phase Finale · Eclipse Rift Pillars · Abyssal Blink-Slam · Dual Void-Gold Spiral',
    phases: 3,
  },
  pinnacle_sovereign: {
    variant: 'pinnacle_sovereign',
    name: 'The Ashen Sovereign',
    title: 'Undying Monarch of the Reliquary',
    accentColor: '#D4A853',
    secondaryColor: '#EF4444',
    barGradient: 'from-[#7F1D1D] via-[#B91C1C] to-[#D4A853]',
    borderColor: '#D4A853',
    signatureUniqueId: 'u_sovereign_aegis',
    signatureUniqueName: "Ashen Sovereign's Regalia",
    mechanicsSummary: 'Pinnacle Encounter · Twin Eclipse Pillars · Sovereign Storm Barrage',
    phases: 3,
  },
};

export interface ActMeta {
  act: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  levelRange: string;
}

export const CAMPAIGN_ACTS: ActMeta[] = [
  { act: 1, title: 'Act 1: The Ashen Cathedral', subtitle: 'Descend through the burnt nave to confront the Bone Prelate.', levelRange: 'Lv 1–10' },
  { act: 2, title: 'Act 2: The Weeping Ossuary', subtitle: 'Breach the frost-bound catacombs and shatter the Arch-Lich.', levelRange: 'Lv 12–21' },
  { act: 3, title: 'Act 3: The Crucible Foundry', subtitle: 'Traverse molten slag channels to topple the Forge-Titan.', levelRange: 'Lv 23–32' },
  { act: 4, title: 'Act 4: Sanctum of Eclipse', subtitle: 'Ascend the fractured spire and slay the Herald to unlock the Atlas of Worlds.', levelRange: 'Lv 34–44' },
];

// 4 Path of Exile-Style Act Sanctuary Towns (Safe hubs with Waypoint, Stash, Vendors, Forge, Noticeboard, & Return Portal)
export const CAMPAIGN_TOWNS: ActTownDef[] = [
  {
    id: 'act1_town',
    act: 1,
    name: 'Ashen Watch',
    subtitle: 'Act 1 Sanctuary Encampment · Refills Life, ES, Mana & Flasks',
    biome: 'cathedral',
    gearVendorName: 'Tarkel, Ash-Smith',
    gearVendorTitle: 'Arms & Armour Vendor',
    gemVendorName: 'Sister Maren',
    gemVendorTitle: 'Orbs & Reliquary Scribe',
    areaLevel: 1,
    accentColor: '#D4A853',
    greeting: 'Welcome back to Ashen Watch, Exile. Rest by the braziers and ready your blade.',
  },
  {
    id: 'act2_town',
    act: 2,
    name: 'Barrow Encampment',
    subtitle: 'Act 2 Frost-Shield Refuge · Refills Life, ES, Mana & Flasks',
    biome: 'ossuary',
    gearVendorName: 'Garrick, Crypt-Warder',
    gearVendorTitle: 'Arms & Armour Vendor',
    gemVendorName: 'Lirael, Ossuary Seer',
    gemVendorTitle: 'Orbs & Jewels Merchant',
    areaLevel: 12,
    accentColor: '#38BDF8',
    greeting: 'The catacomb chill bites deep—stock up on flasks and frost-tempered steel here.',
  },
  {
    id: 'act3_town',
    act: 3,
    name: 'Crucible Outpost',
    subtitle: 'Act 3 Iron Foundry Bastion · Refills Life, ES, Mana & Flasks',
    biome: 'foundry',
    gearVendorName: 'Hargan, Slag-Forger',
    gearVendorTitle: 'Master Armorer',
    gemVendorName: 'Vexia, Ember Alchemist',
    gemVendorTitle: 'Orbs & Glyphs Vendor',
    areaLevel: 23,
    accentColor: '#F97316',
    greeting: 'Keep your iron hot and your stash sorted, Exile. Ignis awaits in the furnace core.',
  },
  {
    id: 'act4_town',
    act: 4,
    name: 'Highspire Haven',
    subtitle: 'Act 4 Astral Citadel & Map Hub · Refills Life, ES, Mana & Flasks',
    biome: 'sanctum',
    gearVendorName: 'Oren, Eclipse Artificer',
    gearVendorTitle: 'Reliquary Outfitter',
    gemVendorName: 'Aurelia, Cartographer',
    gemVendorTitle: 'Maps, Orbs & Relics',
    areaLevel: 34,
    accentColor: '#C084FC',
    greeting: 'From Highspire Haven the entire Atlas lies open—visit the Map Device when ready.',
  },
];

export function getTownForAct(act: 1 | 2 | 3 | 4): ActTownDef {
  return CAMPAIGN_TOWNS.find((t) => t.act === act) || CAMPAIGN_TOWNS[0];
}

export function buildTownRun(act: 1 | 2 | 3 | 4, returnTarget?: ActiveRunTarget | null): ActiveRunTarget {
  const town = getTownForAct(act);
  return {
    mode: 'campaign',
    isTown: true,
    isHideout: false,
    townAct: town.act,
    zoneId: town.id,
    nextZoneId: returnTarget?.zoneId,
    nextZoneLabel: returnTarget ? returnTarget.name : undefined,
    areaLevel: town.areaLevel,
    name: `Act ${town.act} Town: ${town.name}`,
    biome: town.biome,
    bossName: '',
    killsToBoss: 1,
    iiq: 0,
    iir: 0,
    packSize: 0,
    monsterLifeMult: 1,
    monsterDamageMult: 1,
    monsterSpeedMult: 1,
    extraMonsterProj: 0,
    twinBoss: false,
  };
}

export const EXILE_HIDEOUT: ActTownDef = {
  id: 'hideout_ashen',
  act: 4,
  name: 'Ashen Hideout',
  subtitle: 'Personal Mapping Sanctuary · Map Device, Stash, Forge & Vendors',
  biome: 'sanctum',
  gearVendorName: 'Oren, Hideout Quartermaster',
  gearVendorTitle: 'Arms & Armour Vendor',
  gemVendorName: 'Aurelia, Atlas Cartographer',
  gemVendorTitle: 'Maps, Orbs & Relics',
  areaLevel: 68,
  accentColor: '#D4A853',
  greeting: 'Welcome home, Exile. Your Map Device, Stash, and Reliquary Forge stand ready.',
};

export function buildHideoutRun(returnTarget?: ActiveRunTarget | null): ActiveRunTarget {
  return {
    mode: 'campaign',
    isTown: true,
    isHideout: true,
    townAct: 4,
    zoneId: EXILE_HIDEOUT.id,
    nextZoneId: returnTarget?.zoneId,
    nextZoneLabel: returnTarget ? returnTarget.name : undefined,
    areaLevel: EXILE_HIDEOUT.areaLevel,
    name: `Hideout: ${EXILE_HIDEOUT.name}`,
    biome: EXILE_HIDEOUT.biome,
    bossName: '',
    killsToBoss: 1,
    iiq: 0,
    iir: 0,
    packSize: 0,
    monsterLifeMult: 1,
    monsterDamageMult: 1,
    monsterSpeedMult: 1,
    extraMonsterProj: 0,
    twinBoss: false,
  };
}

// 4 Acts × 5 Zones = 20 Campaign Zones (Path of Exile structure)
export const CAMPAIGN_ZONES: CampaignZoneDef[] = [
  // ACT 1
  {
    id: 'act1_z1',
    act: 1,
    zoneNumber: 1,
    name: 'Shattered Nave',
    biome: 'cathedral',
    areaLevel: 1,
    bossName: 'Cinder Warden',
    killsToBoss: 14,
    description: 'Ruined cathedral flagstones patrolled by ash zealots and risen thralls.',
  },
  {
    id: 'act1_z2',
    act: 1,
    zoneNumber: 2,
    name: 'Drowned Cloister',
    biome: 'ossuary',
    areaLevel: 3,
    bossName: 'Mire Acolyte',
    killsToBoss: 16,
    description: 'Flooded cloister arcades echoing with occult chants.',
  },
  {
    id: 'act1_z3',
    act: 1,
    zoneNumber: 3,
    name: 'Belfry Courtyard',
    biome: 'cathedral',
    areaLevel: 5,
    bossName: 'Bell-Ringer Kael',
    killsToBoss: 18,
    description: 'Shattered belltowers guarded by blackened templars.',
  },
  {
    id: 'act1_z4',
    act: 1,
    zoneNumber: 4,
    name: 'Reliquary Catacombs',
    biome: 'ossuary',
    areaLevel: 7,
    bossName: 'Ossuary Keeper',
    killsToBoss: 20,
    description: 'Subterranean bone halls lined with forgotten gilded vaults.',
  },
  {
    id: 'act1_z5',
    act: 1,
    zoneNumber: 5,
    name: 'High Altar of Embers',
    biome: 'cathedral',
    areaLevel: 10,
    bossName: 'Malakor, Bone Prelate',
    bossTitle: 'High Prelate of the Ashen Cathedral',
    bossVariant: 'act1_prelate',
    killsToBoss: 22,
    isActBoss: true,
    description: 'Act 1 Finale. Confront Malakor beneath the burning nave to enter Act 2 and earn +1 Passive Point.',
  },

  // ACT 2
  {
    id: 'act2_z1',
    act: 2,
    zoneNumber: 1,
    name: 'Barrow Crossroads',
    biome: 'ossuary',
    areaLevel: 12,
    bossName: 'Grave-Hound Alpha',
    killsToBoss: 20,
    description: 'Mist-choked tombs dividing the ancient ossuary wings.',
  },
  {
    id: 'act2_z2',
    act: 2,
    zoneNumber: 2,
    name: 'Sunken Crypts',
    biome: 'ossuary',
    areaLevel: 14,
    bossName: 'Rime-Bound Sentinel',
    killsToBoss: 22,
    description: 'Permafrost vaults haunted by frost-forged constructs.',
  },
  {
    id: 'act2_z3',
    act: 2,
    zoneNumber: 3,
    name: 'Charnel Galleries',
    biome: 'cathedral',
    areaLevel: 16,
    bossName: 'Flesh-Sculptor Orin',
    killsToBoss: 22,
    description: 'Vaulted bone corridors swarming with cultist covens.',
  },
  {
    id: 'act2_z4',
    act: 2,
    zoneNumber: 4,
    name: 'Hall of Silent Kings',
    biome: 'sanctum',
    areaLevel: 18,
    bossName: 'Gilded Revenant',
    killsToBoss: 24,
    description: 'Royal mausoleums guarded by golden sepulchre knights.',
  },
  {
    id: 'act2_z5',
    act: 2,
    zoneNumber: 5,
    name: 'Sepulchre of Vespera',
    biome: 'ossuary',
    areaLevel: 21,
    bossName: 'Arch-Lich Vespera',
    bossTitle: 'Sovereign of the Weeping Ossuary',
    bossVariant: 'act2_archlich',
    killsToBoss: 26,
    isActBoss: true,
    description: 'Act 2 Finale. Shatter Arch-Lich Vespera and her frost phylactery to enter Act 3 and earn +1 Passive Point.',
  },

  // ACT 3
  {
    id: 'act3_z1',
    act: 3,
    zoneNumber: 1,
    name: 'Slag Aqueducts',
    biome: 'foundry',
    areaLevel: 23,
    bossName: 'Cinder-Spitter Brute',
    killsToBoss: 24,
    description: 'Searing conduits pouring molten ore beneath the crucible.',
  },
  {
    id: 'act3_z2',
    act: 3,
    zoneNumber: 2,
    name: 'Bellows Promenade',
    biome: 'foundry',
    areaLevel: 25,
    bossName: 'Pyre Overseer',
    killsToBoss: 24,
    description: 'Iron catwalks patrolled by flame-wielding inquisitors.',
  },
  {
    id: 'act3_z3',
    act: 3,
    zoneNumber: 3,
    name: 'Smeltery Depths',
    biome: 'foundry',
    areaLevel: 27,
    bossName: 'Obsidian Furnace Golem',
    killsToBoss: 26,
    description: 'Colossal kilns churning with living magma constructs.',
  },
  {
    id: 'act3_z4',
    act: 3,
    zoneNumber: 4,
    name: 'The Gilded Mint',
    biome: 'sanctum',
    areaLevel: 29,
    bossName: 'Aurelian Tax-Warden',
    killsToBoss: 26,
    description: 'Vaults of hammered gold defended by lightning-clad wardens.',
  },
  {
    id: 'act3_z5',
    act: 3,
    zoneNumber: 5,
    name: 'Heart of the Crucible',
    biome: 'foundry',
    areaLevel: 32,
    bossName: 'Forge-Titan Ignis',
    bossTitle: 'Colossus of the Crucible Foundry',
    bossVariant: 'act3_forgetitan',
    killsToBoss: 28,
    isActBoss: true,
    description: 'Act 3 Finale. Topple Forge-Titan Ignis inside the molten furnace to enter Act 4 and earn +1 Passive Point.',
  },

  // ACT 4
  {
    id: 'act4_z1',
    act: 4,
    zoneNumber: 1,
    name: 'Fractured Causeway',
    biome: 'sanctum',
    areaLevel: 34,
    bossName: 'Storm-Crowned Templar',
    killsToBoss: 26,
    description: 'Shattered sky-bridges crackling with golden lightning.',
  },
  {
    id: 'act4_z2',
    act: 4,
    zoneNumber: 2,
    name: 'Mirror Reliquary',
    biome: 'sanctum',
    areaLevel: 36,
    bossName: 'Prism Executioner',
    killsToBoss: 28,
    description: 'Reflective halls housing relics of impossible geometry.',
  },
  {
    id: 'act4_z3',
    act: 4,
    zoneNumber: 3,
    name: 'Astral Cloister',
    biome: 'voidspire',
    areaLevel: 38,
    bossName: 'Star-Drinker Cultist',
    killsToBoss: 28,
    description: 'Starlit obsidian arches steeped in abyssal energy.',
  },
  {
    id: 'act4_z4',
    act: 4,
    zoneNumber: 4,
    name: 'Threshold of Ash',
    biome: 'voidspire',
    areaLevel: 41,
    bossName: 'Eclipse Vanguard',
    killsToBoss: 30,
    description: 'The final bastion before the Sovereign’s herald.',
  },
  {
    id: 'act4_z5',
    act: 4,
    zoneNumber: 5,
    name: 'Throne of the Eclipse',
    biome: 'voidspire',
    areaLevel: 44,
    bossName: 'Herald of the Ashen Crown',
    bossTitle: 'Warden of the Shattered Eclipse',
    bossVariant: 'act4_herald',
    killsToBoss: 32,
    isActBoss: true,
    description: 'Campaign Finale! Conquer the 3-Phase Herald of the Ashen Crown to unlock the Path of Exile Atlas of Worlds & Map Device.',
  },
];

// 16 Interconnected Path of Exile Atlas of Worlds Maps (White T1-T5, Yellow T6-T10, Red T11-T16)
export const ATLAS_MAPS: AtlasMapDef[] = [
  // WHITE MAPS (T1-T5): Bonus Objective = Magic or higher
  {
    id: 'map_t1_strand',
    name: 'Ashen Strand',
    tier: 1,
    tierBand: 'white',
    biome: 'cathedral',
    bossName: 'Warden of the Shore',
    x: 10,
    y: 78,
    connectedTo: ['map_t2_crypt', 'map_t2_cloister'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },
  {
    id: 'map_t2_crypt',
    name: 'Bone Crypt',
    tier: 2,
    tierBand: 'white',
    biome: 'ossuary',
    bossName: 'Ossuary Prelate',
    x: 20,
    y: 58,
    connectedTo: ['map_t1_strand', 'map_t3_cemetery', 'map_t4_foundry'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },
  {
    id: 'map_t2_cloister',
    name: 'Crimson Cloister',
    tier: 2,
    tierBand: 'white',
    biome: 'cathedral',
    bossName: 'Archbishop Cinder',
    x: 24,
    y: 86,
    connectedTo: ['map_t1_strand', 'map_t3_cemetery', 'map_t5_belfry'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },
  {
    id: 'map_t3_cemetery',
    name: 'Weeping Cemetery',
    tier: 3,
    tierBand: 'white',
    biome: 'ossuary',
    bossName: 'Grave-Queen Lyra',
    x: 34,
    y: 70,
    connectedTo: ['map_t2_crypt', 'map_t2_cloister', 'map_t4_foundry', 'map_t5_belfry'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },
  {
    id: 'map_t4_foundry',
    name: 'Cinder Foundry',
    tier: 4,
    tierBand: 'white',
    biome: 'foundry',
    bossName: 'Slag Forgemaster',
    x: 30,
    y: 42,
    connectedTo: ['map_t2_crypt', 'map_t3_cemetery', 'map_t6_catacombs'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },
  {
    id: 'map_t5_belfry',
    name: 'Shattered Belfry',
    tier: 5,
    tierBand: 'white',
    biome: 'cathedral',
    bossName: 'Toll-Keeper Vael',
    x: 46,
    y: 80,
    connectedTo: ['map_t2_cloister', 'map_t3_cemetery', 'map_t7_sanctuary'],
    bonusRequirement: 'Kill Boss in a Magic (or higher) version of this Map',
  },

  // YELLOW MAPS (T6-T10): Bonus Objective = Rare or higher
  {
    id: 'map_t6_catacombs',
    name: 'Gilded Catacombs',
    tier: 6,
    tierBand: 'yellow',
    biome: 'ossuary',
    bossName: 'Sovereign Boneweaver',
    x: 44,
    y: 32,
    connectedTo: ['map_t4_foundry', 'map_t8_furnace', 'map_t9_vault'],
    bonusRequirement: 'Kill Boss in a Rare (or higher) version of this Map',
  },
  {
    id: 'map_t7_sanctuary',
    name: 'Sunlit Sanctuary',
    tier: 7,
    tierBand: 'yellow',
    biome: 'sanctum',
    bossName: 'Solar Inquisitor',
    x: 56,
    y: 66,
    connectedTo: ['map_t5_belfry', 'map_t8_furnace', 'map_t10_basilica'],
    bonusRequirement: 'Kill Boss in a Rare (or higher) version of this Map',
  },
  {
    id: 'map_t8_furnace',
    name: 'Molten Furnace',
    tier: 8,
    tierBand: 'yellow',
    biome: 'foundry',
    bossName: 'Molten Colossus',
    x: 54,
    y: 46,
    connectedTo: ['map_t6_catacombs', 'map_t7_sanctuary', 'map_t9_vault', 'map_t10_basilica'],
    bonusRequirement: 'Kill Boss in a Rare (or higher) version of this Map',
  },
  {
    id: 'map_t9_vault',
    name: 'Vault of Mirrors',
    tier: 9,
    tierBand: 'yellow',
    biome: 'sanctum',
    bossName: 'Prism Arbiter',
    x: 64,
    y: 26,
    connectedTo: ['map_t6_catacombs', 'map_t8_furnace', 'map_t11_ossuary'],
    bonusRequirement: 'Kill Boss in a Rare (or higher) version of this Map',
  },
  {
    id: 'map_t10_basilica',
    name: 'Crimson Basilica',
    tier: 10,
    tierBand: 'yellow',
    biome: 'cathedral',
    bossName: 'Cardinal Sanguine',
    x: 68,
    y: 58,
    connectedTo: ['map_t7_sanctuary', 'map_t8_furnace', 'map_t12_crucible'],
    bonusRequirement: 'Kill Boss in a Rare (or higher) version of this Map',
  },

  // RED MAPS (T11-T16): Bonus Objective = Corrupted Rare
  {
    id: 'map_t11_ossuary',
    name: 'Abyssal Ossuary',
    tier: 11,
    tierBand: 'red',
    biome: 'ossuary',
    bossName: 'Dread Arch-Lich',
    x: 76,
    y: 22,
    connectedTo: ['map_t9_vault', 'map_t13_observatory'],
    bonusRequirement: 'Kill Boss in a Corrupted Rare version of this Map',
  },
  {
    id: 'map_t12_crucible',
    name: 'Infernal Crucible',
    tier: 12,
    tierBand: 'red',
    biome: 'foundry',
    bossName: 'Ashen Titan',
    x: 78,
    y: 74,
    connectedTo: ['map_t10_basilica', 'map_t14_citadel'],
    bonusRequirement: 'Kill Boss in a Corrupted Rare version of this Map',
  },
  {
    id: 'map_t13_observatory',
    name: 'Void Observatory',
    tier: 13,
    tierBand: 'red',
    biome: 'voidspire',
    bossName: 'Eclipse Harbinger',
    x: 84,
    y: 38,
    connectedTo: ['map_t11_ossuary', 'map_t15_spire'],
    bonusRequirement: 'Kill Boss in a Corrupted Rare version of this Map',
  },
  {
    id: 'map_t14_citadel',
    name: 'Gilded Citadel',
    tier: 14,
    tierBand: 'red',
    biome: 'sanctum',
    bossName: 'Grand Seraphim',
    x: 86,
    y: 62,
    connectedTo: ['map_t12_crucible', 'map_t15_spire'],
    bonusRequirement: 'Kill Boss in a Corrupted Rare version of this Map',
  },
  {
    id: 'map_t15_spire',
    name: 'Sovereign Spire',
    tier: 16,
    tierBand: 'red',
    biome: 'voidspire',
    bossName: 'Avatar of the Crown',
    x: 93,
    y: 50,
    connectedTo: ['map_t13_observatory', 'map_t14_citadel'],
    bonusRequirement: 'Kill Boss in a Corrupted Rare version of this Map',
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

export const ATLAS_PASSIVES: AtlasPassiveDef[] = [
  { id: 'ap_pack', name: 'Teeming Reliquaries', description: '+22% Monster Pack Size in all Atlas Maps.', cost: 1, effect: { packSizePct: 22 } },
  { id: 'ap_curr', name: 'Alchemist Veins', description: '+35% Currency Orb drop rate from all monsters.', cost: 1, effect: { currencyDropPct: 35 } },
  { id: 'ap_sustain', name: 'Shaping the Skies', description: '+45% Map drop sustain & +1 Tier upgrade chance.', cost: 1, effect: { waystoneSustainPct: 45 } },
  { id: 'ap_xp', name: 'Scholar of Ashes', description: '+30% Character & Skill XP gained in Atlas Maps.', cost: 1, effect: { xpBonusPct: 30 } },
  { id: 'ap_exalt', name: 'Exalted Resonance', description: '+55% chance for Rare drops to roll T6/T7 Exalted affixes.', cost: 1, requires: 'ap_curr', effect: { exaltedChancePct: 55 } },
  { id: 'ap_lp', name: 'Eternity Conflux', description: '+65% higher Legendary Potential (1–4 LP) on Unique drops.', cost: 1, requires: 'ap_exalt', effect: { uniqueLpChancePct: 65 } },
  { id: 'ap_slates', name: 'Divinity Quarry', description: '+70% Divinity Slate & Passive Jewel drop frequency.', cost: 1, requires: 'ap_pack', effect: { slateDropPct: 70 } },
  { id: 'ap_boss_dbl', name: 'Destructive Play', description: '50% chance for Map Bosses to drop double Uniques & Currencies.', cost: 1, requires: 'ap_sustain', effect: { bossDoubleDropPct: 50 } },
  { id: 'ap_crest', name: 'Sovereign Trail', description: '+60% Pinnacle Crest Fragment drop chance from Red Map Bosses (T11+).', cost: 1, requires: 'ap_boss_dbl', effect: { crestDropPct: 60 } },
  { id: 'ap_mega_pack', name: 'Abyssal Breach', description: '+35% Monster Pack Size and +25% Currency Drops.', cost: 2, requires: 'ap_slates', effect: { packSizePct: 35, currencyDropPct: 25 } },
  { id: 'ap_apex_exalt', name: 'T7 Singularity', description: '+85% Exalted drop chance and +50% LP roll luck.', cost: 2, requires: 'ap_lp', effect: { exaltedChancePct: 85, uniqueLpChancePct: 50 } },
  { id: 'ap_sovereign_wrath', name: 'Crown of Embers', description: '100% Double Boss Loot & +40% Experience in Yellow & Red Maps.', cost: 2, requires: 'ap_crest', effect: { bossDoubleDropPct: 100, xpBonusPct: 40 } },
];

export const CREST_META: Record<CrestId, { name: string; color: string; short: string }> = {
  crest_ember: { name: 'Crest of Embers', color: '#F59E0B', short: 'Ember' },
  crest_rime: { name: 'Crest of Rime', color: '#38BDF8', short: 'Rime' },
  crest_tempest: { name: 'Crest of Tempest', color: '#60A5FA', short: 'Tempest' },
  crest_void: { name: 'Crest of the Void', color: '#C084FC', short: 'Void' },
};

export function doesMapMeetBonusObjective(ws: WaystoneItem): boolean {
  if (ws.tier <= 5) {
    // White maps: Magic, Rare, or Corrupted
    return ws.rarity !== 'normal';
  }
  if (ws.tier <= 10) {
    // Yellow maps: Rare or Corrupted
    return ws.rarity === 'rare' || ws.rarity === 'corrupted';
  }
  // Red maps (T11-T16): Corrupted Rare (corrupted with at least 4 mods)
  return Boolean(ws.corrupted && ws.mods.length >= 4);
}

export function generateMapItemForDef(
  mapDef: AtlasMapDef,
  rarity: WaystoneItem['rarity'] = 'normal'
): WaystoneItem {
  const ws: WaystoneItem = {
    id: nextUid('map'),
    mapId: mapDef.id,
    name: mapDef.name,
    biome: mapDef.biome,
    tier: mapDef.tier,
    rarity,
    mods: [],
    iiq: mapDef.tier * 8,
    iir: mapDef.tier * 12,
    packSize: mapDef.tier * 4,
  };
  if (rarity === 'magic') return rollWaystoneWithOrb(ws, 'transmute');
  if (rarity === 'rare') return rollWaystoneWithOrb(ws, 'alchemy');
  return ws;
}

export function generateWaystone(
  tier: number,
  rarity: WaystoneItem['rarity'] = 'normal',
  preferredMapIds?: string[]
): WaystoneItem {
  const clampedTier = Math.max(1, Math.min(16, tier));
  let candidates = ATLAS_MAPS.filter((m) => Math.abs(m.tier - clampedTier) <= 1);
  if (preferredMapIds && preferredMapIds.length > 0) {
    const preferred = ATLAS_MAPS.filter((m) => preferredMapIds.includes(m.id));
    if (preferred.length > 0 && Math.random() < 0.7) {
      candidates = preferred;
    }
  }
  if (candidates.length === 0) candidates = [ATLAS_MAPS[0]];
  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  return generateMapItemForDef(picked, rarity);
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
    const extraMods = ws.mods.length >= 4 ? takeMods(Math.min(6, ws.mods.length + 2)) : takeMods(5);
    const upgradeTier = Math.random() < 0.35;
    let nextMapId = ws.mapId;
    let nextName = ws.name;
    let nextTier = ws.tier;
    if (upgradeTier && ws.tier < 16) {
      const higher = ATLAS_MAPS.find((m) => m.tier > ws.tier);
      if (higher) {
        nextMapId = higher.id;
        nextName = higher.name;
        nextTier = higher.tier;
      }
    }
    return recalcWaystoneBonuses({
      ...ws,
      mapId: nextMapId,
      name: nextName,
      tier: nextTier,
      rarity: 'corrupted',
      corrupted: true,
      mods: extraMods,
    });
  }
  return ws;
}

export function buildCampaignRun(zone: CampaignZoneDef): ActiveRunTarget {
  const idx = CAMPAIGN_ZONES.findIndex((z) => z.id === zone.id);
  const nextZone = idx >= 0 && idx < CAMPAIGN_ZONES.length - 1 ? CAMPAIGN_ZONES[idx + 1] : null;

  return {
    mode: 'campaign',
    zoneId: zone.id,
    nextZoneId: nextZone?.id,
    nextZoneLabel: nextZone ? `Act ${nextZone.act}-${nextZone.zoneNumber}: ${nextZone.name}` : undefined,
    areaLevel: zone.areaLevel,
    name: `Act ${zone.act}-${zone.zoneNumber}: ${zone.name}`,
    biome: zone.biome,
    bossName: zone.bossName,
    bossTitle: zone.bossTitle,
    bossVariant: zone.bossVariant,
    killsToBoss: zone.killsToBoss,
    iiq: (zone.act - 1) * 10 + (zone.zoneNumber - 1) * 2,
    iir: (zone.act - 1) * 15 + (zone.zoneNumber - 1) * 3,
    packSize: (zone.act - 1) * 6,
    monsterLifeMult: 1,
    monsterDamageMult: 1,
    monsterSpeedMult: 1,
    extraMonsterProj: 0,
    twinBoss: false,
  };
}

export function buildWaystoneRun(ws: WaystoneItem, atlasBonusPack = 0): ActiveRunTarget {
  const mapDef = ATLAS_MAPS.find((m) => m.id === ws.mapId) || ATLAS_MAPS.find((m) => m.tier === ws.tier) || ATLAS_MAPS[0];
  const mLife = 1 + ws.mods.reduce((s, m) => s + (m.monsterLifePct || 0), 0) / 100;
  const mDmg = 1 + ws.mods.reduce((s, m) => s + (m.monsterDamagePct || 0), 0) / 100;
  const mSpd = 1 + ws.mods.reduce((s, m) => s + (m.monsterSpeedPct || 0), 0) / 100;
  const mProj = ws.mods.reduce((s, m) => s + (m.extraMonsterProj || 0), 0);
  const twinBoss = ws.mods.some((m) => m.twinBoss);

  return {
    mode: 'atlas',
    waystone: ws,
    portalsRemaining: 6, // Authentic PoE 6-Portal Map Device!
    areaLevel: 44 + ws.tier * 2,
    name: `T${ws.tier} ${ws.name} Map`,
    biome: ws.biome,
    bossName: mapDef.bossName,
    killsToBoss: 30 + Math.floor(ws.tier * 1.4),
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
    portalsRemaining: 6,
    areaLevel: 78,
    name: 'Throne of the Ashen Sovereign',
    biome: 'voidspire',
    bossName: 'The Ashen Sovereign',
    bossTitle: 'Undying Monarch of the Reliquary',
    bossVariant: 'pinnacle_sovereign',
    killsToBoss: 12,
    iiq: 280,
    iir: 450,
    packSize: 45,
    monsterLifeMult: 2.5,
    monsterDamageMult: 1.75,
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
