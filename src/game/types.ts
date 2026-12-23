export type OriginId = 'vanguard' | 'shadow' | 'occultist';

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos';

export type SkillId =
  | 'cinder_cleave'
  | 'tempest_lance'
  | 'rift_nova'
  | 'sanguine_blades'
  | 'solar_judgement'
  | 'gale_barrage'
  | 'righteous_fire'
  | 'kinetic_blast'
  | 'venom_lash'
  | 'toxic_rain'
  | 'cyclone_whirl'
  | 'shield_throw';

export type SkillTag =
  | 'melee'
  | 'spell'
  | 'projectile'
  | 'aoe'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'physical'
  | 'chaos'
  | 'strike'
  | 'bow'
  | 'wand'
  | 'shield'
  | 'aura'
  | 'burn';

export type WeaponClass = 'sword' | 'dagger' | 'sceptre' | 'wand' | 'bow' | 'unarmed';
export type OffhandClass = 'shield' | 'quiver' | 'focus' | 'none';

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
  | 'belt'
  | 'gloves'
  | 'boots'
  | 'amulet'
  | 'ring';

export type EquipSlotKey = EquipSlot | 'ring2';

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

export type BossVariantId =
  | 'act1_prelate'
  | 'act2_archlich'
  | 'act3_forgetitan'
  | 'act4_herald'
  | 'pinnacle_sovereign';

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
  | 'attackSpeed'
  | 'castSpeed'
  | 'moreAttackSpeed'
  | 'moreCastSpeed'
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
  | 'incEnergyShield'
  | 'maxMana'
  | 'incMana'
  | 'manaRegen'
  | 'incManaRegen'
  | 'manaLeechPct'
  | 'reducedManaCost'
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
  | 'randomProjectileDirections'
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
  /** Path of Exile weapon class restriction. If omitted, usable with any weapon (or unarmed). */
  allowedWeapons?: Exclude<WeaponClass, 'unarmed'>[];
  /** Path of Exile off-hand restriction (e.g. 'shield' for Spectral Shield Throw). */
  requiredOffhand?: Exclude<OffhandClass, 'none'>;
  /** True for toggleable aura/burn skills like Righteous Fire. */
  isToggleAura?: boolean;
  /** Base % of Max Life + ES burned per second (before Fire Resistance) for Righteous Fire. */
  selfBurnLifePct?: number;
  /** Authentic PoE Righteous Fire % More Spell Damage buff while active. */
  spellDamageBuffPct?: number;
  baseDamageType: DamageType;
  baseDamageMin: number;
  baseDamageMax: number;
  baseCooldown: number; // Base Attack Time / Base Cast Time in seconds at 1.0x speed
  baseManaCost: number; // Base Mana cost before support gem multipliers & cost reduction
  skillCooldown?: number; // Optional true cooldown (attacks & core spells have none)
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
  actBossVariant?: BossVariantId;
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
  gridX?: number;
  gridY?: number;
  stashTab?: number;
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
  mapId: string; // references AtlasMapDef.id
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

export interface AtlasMapDef {
  id: string;
  name: string;
  tier: number; // 1..16
  tierBand: 'white' | 'yellow' | 'red';
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  bossName: string;
  x: number; // 0..100 normalized Atlas SVG layout
  y: number;
  connectedTo: string[];
  bonusRequirement: string;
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
  act: 1 | 2 | 3 | 4;
  zoneNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  areaLevel: number;
  bossName: string;
  bossTitle?: string;
  bossVariant?: BossVariantId;
  killsToBoss: number;
  isActBoss?: boolean;
  description: string;
}

export type TownStationKind =
  | 'town_waypoint'
  | 'town_stash'
  | 'town_vendor_gear'
  | 'town_vendor_gems'
  | 'town_forge'
  | 'town_noticeboard'
  | 'town_map_device';

export interface ActTownDef {
  id: string;
  act: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  gearVendorName: string;
  gearVendorTitle: string;
  gemVendorName: string;
  gemVendorTitle: string;
  areaLevel: number;
  accentColor: string;
  greeting: string;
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
  isSpell: boolean;
  damageType: DamageType;
  avgHit: number;
  minHit: number;
  maxHit: number;
  dps: number;
  castsPerSec: number;
  manaCost: number;
  hasCooldown: boolean;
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
  randomProjectileDirections: boolean;
  castOnCritEnabled: boolean;
  crimsonShatter: boolean;
  color: string;
  secondaryColor: string;
  range: number;
  tags: SkillTag[];
  usable: boolean;
  unusableReason?: string;
  requirementLabel: string;
  isToggleAura?: boolean;
  rfBurnDps?: number;
  rfSelfBurnPerSec?: number;
  rfSpellDamageBonusPct?: number;
}

export interface BuildSnapshot {
  origin: OriginId;
  level: number;
  maxLife: number;
  maxWard: number; // Internal wire/storage key for Energy Shield
  maxEnergyShield: number;
  maxMana: number;
  manaRegen: number;
  manaLeechPct: number;
  attackSpeedInc: number;
  castSpeedInc: number;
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
  equippedWeaponClass: WeaponClass;
  equippedOffhandClass: OffhandClass;
  equippedWeaponName?: string;
  equippedOffhandName?: string;
  primarySkill: CompiledSkillStats;
  secondarySkill: CompiledSkillStats;
  totalEstimatedDps: number;
}

export interface ActiveRunTarget {
  mode: 'campaign' | 'atlas' | 'pinnacle';
  isTown?: boolean;
  isHideout?: boolean;
  townAct?: 1 | 2 | 3 | 4;
  zoneId?: string;
  nextZoneId?: string;
  nextZoneLabel?: string;
  waystone?: WaystoneItem;
  portalsRemaining?: number; // 6 portals for Atlas/Pinnacle maps like PoE
  areaLevel: number;
  name: string;
  biome: 'cathedral' | 'ossuary' | 'foundry' | 'sanctum' | 'voidspire';
  bossName: string;
  bossTitle?: string;
  bossVariant?: BossVariantId;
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
  id: 'life' | 'mana' | 'quicksilver' | 'diamond' | 'granite';
  key: string;
  name: string;
  charges: number;
  maxCharges: number;
  activeRemaining: number;
  duration: number;
  color: string;
}

export type MovementMode = 'wasd' | 'mouse';

export interface CombatHudSnapshot {
  hp: number;
  maxHp: number;
  ward: number; // Energy Shield current value (wire-compatible key)
  maxWard: number; // Energy Shield max value (wire-compatible key)
  mana: number;
  maxMana: number;
  killsInZone: number;
  killsToBoss: number;
  bossActive: boolean;
  bossName: string;
  bossTitle?: string;
  bossVariant?: BossVariantId;
  bossAbilityBanner?: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  activeMonsters: number;
  liveDps: number;
  zoneClears: number;
  deaths: number;
  portalsRemaining: number | null;
  exileAction: string;
  dashCdRemaining: number;
  dashMaxCd: number;
  primaryCdRatio: number;
  secondaryCdRatio: number;
  flasks: FlaskHudState[];
  groundLootCount: number;
  autoPilot: boolean;
  movementMode: MovementMode;
  isTown?: boolean;
  isHideout?: boolean;
  righteousFireActive?: boolean;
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

  equipment: Partial<Record<EquipSlotKey, GearItem>>;
  inventory: GearItem[];
  stash: GearItem[];
  stashTabNames?: string[];
  equippedSlates: (DivinitySlate | null)[]; // 4 pedestal slots
  slateStash: DivinitySlate[];

  currencies: Record<CurrencyId, number>;
  crests: Record<CrestId, number>;
  gold: number;
  salvageDust: number;

  unlockedCampaignIndex: number; // 0..19 (4 Acts x 5 Zones)
  campaignCompleted: boolean; // True after defeating Act 4 Zone 5 Boss -> Unlocks PoE Mapping!
  completedActBosses: number[]; // Act numbers [1, 2, 3, 4] for bonus passive skill points
  completedAtlasMaps: string[]; // AtlasMapDef.id completed (any rarity)
  bonusCompletedAtlasMaps: string[]; // AtlasMapDef.id with PoE Bonus Objective completed (+1 Atlas Pt & +6% higher tier map drop each!)
  highestAtlasTier: number; // 0..16 (0 = not yet completed a map)
  atlasPointsTotal: number;
  allocatedAtlasNodes: string[];
  waystones: WaystoneItem[];
  activeRun: ActiveRunTarget;
  pinnacleKills: number;
  totalKills: number;

  lootFilter: LootFilterConfig;
  recentDrops: DropLogEntry[];

  movementMode: MovementMode;
  speedMultiplier: 1 | 2;
  paused: boolean;
  muted: boolean;
}
