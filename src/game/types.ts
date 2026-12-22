export type OriginId = 'vanguard' | 'shadow' | 'occultist';

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos';

export type SkillId =
  | 'cinder_cleave'
  | 'tempest_lance'
  | 'rift_nova'
  | 'sanguine_blades'
  | 'solar_judgement'
  | 'gale_barrage';

export type SkillTag = 'melee' | 'spell' | 'projectile' | 'aoe' | 'fire' | 'cold' | 'lightning' | 'physical' | 'chaos' | 'strike' | 'bow';

export type GemColor = 'crimson' | 'viridian' | 'sapphire';

export type SupportGemId =
  | 'gmp'
  | 'chain'
  | 'fork'
  | 'pierce'
  | 'inc_aoe'
  | 'conc_effect'
  | 'multistrike'
  | 'spell_echo'
  | 'cast_on_crit'
  | 'combustion'
  | 'hypothermia'
  | 'shocking_strikes'
  | 'brutality'
  | 'elemental_focus'
  | 'herald_of_ash'
  | 'critical_damage'
  | 'life_leech'
  | 'swift_affliction';

export type EquipSlot =
  | 'weapon'
  | 'offhand'
  | 'helm'
  | 'body'
  | 'gloves'
  | 'boots'
  | 'amulet'
  | 'ring';

export type ItemRarity = 'normal' | 'magic' | 'rare' | 'exalted' | 'unique' | 'legendary';

export type CurrencyId =
  | 'transmute'
  | 'alteration'
  | 'alchemy'
  | 'chaos'
  | 'exalted'
  | 'annul'
  | 'upgrade_glyph'
  | 'fracture'
  | 'divine'
  | 'corruption'
  | 'unmaking';

export type CrestId = 'crest_ember' | 'crest_rime' | 'crest_tempest' | 'crest_void';

export type StatKey =
  | 'flatPhys'
  | 'flatFire'
  | 'flatCold'
  | 'flatLightning'
  | 'flatChaos'
  | 'incDamage'
  | 'incPhys'
  | 'incFire'
  | 'incCold'
  | 'incLightning'
  | 'incChaos'
  | 'incMelee'
  | 'incSpell'
  | 'incProjectile'
  | 'incAoeDamage'
  | 'moreDamage'
  | 'attackCastSpeed'
  | 'moreAttackCastSpeed'
  | 'critChance'
  | 'flatCritChance'
  | 'critMulti'
  | 'aoeRadius'
  | 'moreAoeRadius'
  | 'extraProjectiles'
  | 'pierceCount'
  | 'chainCount'
  | 'forkCount'
  | 'explodeOnDeathPct'
  | 'explodeDamageType'
  | 'igniteChance'
  | 'shockChance'
  | 'chillChance'
  | 'bleedChance'
  | 'ailmentEffect'
  | 'maxLife'
  | 'incLife'
  | 'maxWard'
  | 'armor'
  | 'evasion'
  | 'fireRes'
  | 'coldRes'
  | 'lightningRes'
  | 'chaosRes'
  | 'lifeLeechPct'
  | 'lifeRegen'
  | 'moveSpeed'
  | 'itemQuantity'
  | 'itemRarity'
  | 'skillLevelAll'
  | 'physToFirePct'
  | 'physToColdPct'
  | 'physToLightningPct'
  | 'fireToChaosPct'
  | 'projectileReturn'
  | 'castOnCritEnabled'
  | 'doubleCastChance'
  | 'novaRingCast'
  | 'crimsonShatter';

export type StatBag = Partial<Record<StatKey, number>>;

export interface SkillSpecNode {
  id: string;
  name: string;
  description: string;
  x: number; // 0..100 normalized coordinates for clean SVG tree
  y: number;
  maxRank: number;
  connections: string[];
  isStart?: boolean;
  isNotable?: boolean;
  isKeystone?: boolean;
  statsPerRank: StatBag;
  specialTag?: string;
}

export interface ActiveSkillDef {
  id: SkillId;
  name: string;
  subtitle: string;
  description: string;
  tags: SkillTag[];
  baseDamageType: DamageType;
  baseDamageMin: number;
  baseDamageMax: number;
  baseCooldown: number; // seconds between casts/attacks at 1.0x speed
  baseCritChance: number; // %
  baseAoeRadius: number; // canvas px
  baseProjectiles: number;
  range: number; // px targeting range
  color: string;
  secondaryColor: string;
  tree: SkillSpecNode[];
}

export interface SupportGemDef {
  id: SupportGemId;
  name: string;
  color: GemColor;
  shortCode: string;
  description: string;
  compatibleTags?: SkillTag[];
  manaMultiplier: number; // descriptive flavor / cooldown factor
  stats: StatBag;
  visualEffect: string;
}

export interface PassiveNodeDef {
  id: string;
  name: string;
  kind: 'origin' | 'small' | 'notable' | 'keystone' | 'jewel';
  origin?: OriginId;
  cluster?: string;
  x: number; // world coordinates -520..520
  y: number; // world coordinates -420..420
  connections: string[];
  stats: StatBag;
  description: string;
  downside?: string;
}

export interface AffixRoll {
  affixId: string;
  name: string;
  kind: 'prefix' | 'suffix';
  stat: StatKey;
  tier: number; // 1..7 (6 & 7 are Exalted!)
  value: number;
  min: number;
  max: number;
  fractured?: boolean;
  slammed?: boolean; // transferred via Eternity Sanctum LP Slam
}

export interface UniqueMechanicDef {
  id: string;
  name: string;
  slot: EquipSlot;
  baseName: string;
  flavor: string;
  minLevel: number;
  pinnacleOnly?: boolean;
  implicit: { label: string; stat: StatKey; value: number };
  fixedStats: StatBag;
  uniqueEffectLabel: string;
  uniqueEffectStats: StatBag;
}

export interface GearItem {
  id: string;
  name: string;
  baseName: string;
  slot: EquipSlot;
  itemLevel: number;
  rarity: ItemRarity;
  forgingPotential: number;
  maxForgingPotential: number;
  implicit: { label: string; stat: StatKey; value: number };
  affixes: AffixRoll[];
  corrupted?: boolean;
  corruptedImplicit?: { label: string; stat: StatKey; value: number };
  uniqueId?: string;
  uniqueEffectLabel?: string;
  uniqueEffectStats?: StatBag;
  legendaryPotential?: number; // 0..4 on uniques
  slammedFromName?: string;
  socketLinks?: number; // visual/bonus on weapon/body
}

export interface DivinitySlate {
  id: string;
  name: string;
  rarity: 'rare' | 'exalted' | 'unique';
  tier: number;
  accentColor: string;
  talentName: string;
  talentDescription: string;
  stats: StatBag;
  secondaryLabel: string;
}

export interface PassiveJewel {
  id: string;
  name: string;
  rarity: 'magic' | 'rare' | 'unique';
  color: GemColor;
  stats: StatBag;
  lines: string[];
}

export interface WaystoneMod {
  id: string;
  label: string;
  danger: number;
  iiqBonus: number;
  iirBonus: number;
  packSizeBonus: number;
  monsterDamagePct?: number;
  monsterLifePct?: number;
  monsterSpeedPct?: number;
  extraMonsterProj?: number;
  twinBoss?: boolean;
  elementalResPct?: number;
}

export interface WaystoneItem {
  id: string;
  name: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  tier: number; // 1..16
  rarity: 'normal' | 'magic' | 'rare' | 'corrupted';
  mods: WaystoneMod[];
  iiq: number;
  iir: number;
  packSize: number;
  corrupted?: boolean;
}

export interface AtlasPassiveDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  requires?: string;
  effect: {
    currencyDropPct?: number;
    exaltedChancePct?: number;
    uniqueLpChancePct?: number;
    slateDropPct?: number;
    packSizePct?: number;
    bossDoubleDropPct?: number;
    waystoneSustainPct?: number;
    crestDropPct?: number;
    xpBonusPct?: number;
  };
}

export interface CampaignZoneDef {
  id: string;
  act: number;
  name: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  areaLevel: number;
  bossName: string;
  killsToBoss: number;
  description: string;
}

export interface LootFilterConfig {
  autoSalvageNormal: boolean;
  autoSalvageMagic: boolean;
  autoSalvageLowRare: boolean; // salvages rares with max affix tier <= 2
  alwaysKeepExalted: boolean;
  alwaysKeepUniques: boolean;
  soundOnRareDrop: boolean;
}

export interface SkillProgress {
  level: number;
  xp: number;
  allocatedNodes: Record<string, number>; // nodeId -> rank
  supports: (SupportGemId | null)[]; // length 5
}

export interface CompiledSkillStats {
  skillId: SkillId;
  name: string;
  damageType: DamageType;
  avgHit: number;
  minHit: number;
  maxHit: number;
  dps: number;
  castsPerSec: number;
  critChance: number; // 0..100
  critMulti: number; // e.g. 220 (%)
  aoeRadius: number;
  projectiles: number;
  pierce: number;
  chain: number;
  fork: number;
  projectileReturn: boolean;
  explodeOnDeathPct: number;
  explodeColor: string;
  igniteChance: number;
  shockChance: number;
  chillChance: number;
  bleedChance: number;
  ailmentEffect: number;
  lifeLeechPct: number;
  doubleCastChance: number;
  novaRingCast: boolean;
  castOnCritEnabled: boolean;
  crimsonShatter: boolean;
  color: string;
  secondaryColor: string;
  range: number;
  tags: SkillTag[];
}

export interface BuildSnapshot {
  origin: OriginId;
  level: number;
  maxLife: number;
  maxWard: number;
  armor: number;
  evasion: number;
  damageReductionPct: number;
  fireRes: number;
  coldRes: number;
  lightningRes: number;
  chaosRes: number;
  lifeRegen: number;
  lifeLeechPct: number;
  moveSpeed: number;
  itemQuantity: number;
  itemRarity: number;
  keystones: string[];
  primarySkill: CompiledSkillStats;
  secondarySkill: CompiledSkillStats;
  totalEstimatedDps: number;
}

export interface ActiveRunTarget {
  mode: 'campaign' | 'atlas' | 'pinnacle';
  zoneId?: string;
  waystone?: WaystoneItem;
  areaLevel: number;
  name: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  bossName: string;
  killsToBoss: number;
  iiq: number;
  iir: number;
  packSize: number;
  monsterLifeMult: number;
  monsterDamageMult: number;
  monsterSpeedMult: number;
  extraMonsterProj: number;
  twinBoss: boolean;
}

export interface FlaskHudState {
  id: 'life' | 'quicksilver' | 'diamond' | 'granite';
  key: string;
  name: string;
  charges: number;
  maxCharges: number;
  activeRemaining: number;
  duration: number;
  color: string;
}

export interface CombatHudSnapshot {
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  killsInZone: number;
  killsToBoss: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  activeMonsters: number;
  liveDps: number;
  zoneClears: number;
  deaths: number;
  exileAction: string;
  dashCdRemaining: number;
  dashMaxCd: number;
  primaryCdRatio: number;
  secondaryCdRatio: number;
  flasks: FlaskHudState[];
  groundLootCount: number;
  autoPilot: boolean;
}

export interface DropLogEntry {
  id: string;
  timestamp: number;
  text: string;
  rarity: 'currency' | 'rare' | 'exalted' | 'unique' | 'legendary' | 'slate' | 'waystone' | 'boss';
}

export interface GameState {
  started: boolean;
  origin: OriginId;
  exileName: string;
  level: number;
  xp: number;
  xpToNext: number;
  passivePointsSpent: number;
  allocatedPassives: string[];
  socketedJewels: Record<string, PassiveJewel>; // nodeId -> jewel
  jewelStash: PassiveJewel[];

  primarySkillId: SkillId;
  secondarySkillId: SkillId;
  skillProgress: Record<SkillId, SkillProgress>;
  unlockedSupports: SupportGemId[];

  equipment: Partial<Record<EquipSlot, GearItem>>;
  inventory: GearItem[];
  equippedSlates: (DivinitySlate | null)[]; // 4 pedestal slots
  slateStash: DivinitySlate[];

  currencies: Record<CurrencyId, number>;
  crests: Record<CrestId, number>;
  gold: number;
  salvageDust: number;

  unlockedCampaignIndex: number; // 0..4
  highestAtlasTier: number; // 0..16 (0 = not yet in Atlas)
  atlasPointsTotal: number;
  allocatedAtlasNodes: string[];
  waystones: WaystoneItem[];
  activeRun: ActiveRunTarget;
  pinnacleKills: number;
  totalKills: number;

  lootFilter: LootFilterConfig;
  recentDrops: DropLogEntry[];

  speedMultiplier: 1 | 2;
  paused: boolean;
  muted: boolean;
}
