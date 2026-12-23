import {
  AffixRoll,
  BossVariantId,
  CurrencyId,
  DivinitySlate,
  EquipSlot,
  GearItem,
  GemColor,
  PassiveJewel,
  StatBag,
  StatKey,
  UniqueMechanicDef,
} from '../types';

export const EQUIP_SLOTS: { slot: EquipSlot; label: string }[] = [
  { slot: 'weapon', label: 'Weapon' },
  { slot: 'offhand', label: 'Off-Hand' },
  { slot: 'helm', label: 'Helm' },
  { slot: 'body', label: 'Body Armor' },
  { slot: 'belt', label: 'Belt' },
  { slot: 'gloves', label: 'Gloves' },
  { slot: 'boots', label: 'Boots' },
  { slot: 'amulet', label: 'Amulet' },
  { slot: 'ring', label: 'Ring' },
];

export interface CurrencyDef {
  id: CurrencyId;
  name: string;
  short: string;
  color: string;
  fpCost: number;
  description: string;
}

export const CURRENCIES: Record<CurrencyId, CurrencyDef> = {
  transmute: {
    id: 'transmute',
    name: 'Orb of Transmutation',
    short: 'Transmute',
    color: '#60A5FA',
    fpCost: 2,
    description: 'Upgrades a Normal item into a Magic item with 1–2 affixes.',
  },
  alteration: {
    id: 'alteration',
    name: 'Orb of Alteration',
    short: 'Alteration',
    color: '#93C5FD',
    fpCost: 2,
    description: 'Rerolls all affixes on a Magic item (preserves Fractured mods).',
  },
  alchemy: {
    id: 'alchemy',
    name: 'Orb of Alchemy',
    short: 'Alchemy',
    color: '#EAB308',
    fpCost: 4,
    description: 'Upgrades a Normal item or Waystone into a Rare with 4 affixes.',
  },
  chaos: {
    id: 'chaos',
    name: 'Chaos Orb',
    short: 'Chaos',
    color: '#D4A853',
    fpCost: 5,
    description: 'Rerolls all non-fractured affixes on a Rare/Exalted item or Waystone.',
  },
  exalted: {
    id: 'exalted',
    name: 'Exalted Orb',
    short: 'Exalt',
    color: '#F59E0B',
    fpCost: 7,
    description: 'Adds a new affix to a Rare/Exalted item with an open Prefix or Suffix slot.',
  },
  annul: {
    id: 'annul',
    name: 'Orb of Annulment',
    short: 'Annul',
    color: '#CBD5E1',
    fpCost: 6,
    description: 'Removes one random non-fractured affix to open room for targeted crafting.',
  },
  upgrade_glyph: {
    id: 'upgrade_glyph',
    name: 'Glyph of Ascension',
    short: 'Tier Up',
    color: '#C084FC',
    fpCost: 6,
    description: 'Last Epoch Forge Glyph: Upgrades one affix up a tier (up to T5; 10% Critical Forge costs 0 FP).',
  },
  fracture: {
    id: 'fracture',
    name: 'Fracturing Orb',
    short: 'Fracture',
    color: '#34D399',
    fpCost: 10,
    description: 'Permanently locks one random affix so it survives Chaos & Annulment rerolls.',
  },
  divine: {
    id: 'divine',
    name: 'Divine Orb',
    short: 'Divine',
    color: '#FDE68A',
    fpCost: 5,
    description: 'Rerolls the numeric rolls of all affixes within their current tier range.',
  },
  corruption: {
    id: 'corruption',
    name: 'Blood Corruption Orb',
    short: 'Corrupt',
    color: '#EF4444',
    fpCost: 0,
    description: 'Corrupts an item unpredictably: can grant a powerful Corrupted Implicit, boost an affix to T6/T7, or brick.',
  },
  unmaking: {
    id: 'unmaking',
    name: 'Orb of Unmaking',
    short: 'Unmake',
    color: '#A78BFA',
    fpCost: 0,
    description: 'Refunds allocated nodes on the Passive Web or Atlas Tree.',
  },
};

export const CURRENCY_LIST: CurrencyDef[] = Object.values(CURRENCIES);

interface BaseItemDef {
  baseName: string;
  slot: EquipSlot;
  implicit: { label: string; stat: StatKey; value: number };
}

const ITEM_BASES: BaseItemDef[] = [
  { baseName: 'Obsidian Greatsword', slot: 'weapon', implicit: { label: '+12% Area of Effect', stat: 'aoeRadius', value: 12 } },
  { baseName: 'Gilded Runedagger', slot: 'weapon', implicit: { label: '+28% Crit Chance', stat: 'critChance', value: 28 } },
  { baseName: 'Astrolabe Sceptre', slot: 'weapon', implicit: { label: '+22% Elemental & Spell Damage', stat: 'incSpell', value: 22 } },
  { baseName: 'Runed Wand', slot: 'weapon', implicit: { label: '+14% Cast Speed', stat: 'castSpeed', value: 14 } },
  { baseName: 'Bonehorn Recurve', slot: 'weapon', implicit: { label: '+1 Additional Projectile', stat: 'extraProjectiles', value: 1 } },
  { baseName: 'Censer Focus', slot: 'offhand', implicit: { label: '+35 Maximum Energy Shield', stat: 'maxWard', value: 35 } },
  { baseName: 'Spined Quiver', slot: 'offhand', implicit: { label: '+1 Pierce', stat: 'pierceCount', value: 1 } },
  { baseName: 'Crucible Buckler', slot: 'offhand', implicit: { label: '+55 Armor', stat: 'armor', value: 55 } },
  { baseName: 'Ashen Crown', slot: 'helm', implicit: { label: '+25 Maximum Life', stat: 'maxLife', value: 25 } },
  { baseName: 'Archon Tiara', slot: 'helm', implicit: { label: '+40 Maximum Energy Shield', stat: 'maxWard', value: 40 } },
  { baseName: 'Cathedral Visage', slot: 'helm', implicit: { label: '+10% Area of Effect', stat: 'aoeRadius', value: 10 } },
  { baseName: 'Obsidian Brigandine', slot: 'body', implicit: { label: '+85 Armor', stat: 'armor', value: 85 } },
  { baseName: 'Velvet Shroud', slot: 'body', implicit: { label: '+55 Maximum Energy Shield', stat: 'maxWard', value: 55 } },
  { baseName: 'Leather Sash', slot: 'belt', implicit: { label: '+35 Maximum Life', stat: 'maxLife', value: 35 } },
  { baseName: 'Gilded Cincture', slot: 'belt', implicit: { label: '+14% Global Damage', stat: 'incDamage', value: 14 } },
  { baseName: 'Stygian Vise', slot: 'belt', implicit: { label: '+45 Maximum Energy Shield', stat: 'maxWard', value: 45 } },
  { baseName: 'Sanguine Gauntlets', slot: 'gloves', implicit: { label: '+8% Attack & Cast Speed', stat: 'attackCastSpeed', value: 8 } },
  { baseName: 'Spiked Gloves', slot: 'gloves', implicit: { label: '+10% Attack Speed', stat: 'attackSpeed', value: 10 } },
  { baseName: 'Wraith Greaves', slot: 'boots', implicit: { label: '+12% Movement Speed', stat: 'moveSpeed', value: 12 } },
  { baseName: 'Reliquary Talisman', slot: 'amulet', implicit: { label: '+18% Critical Multiplier', stat: 'critMulti', value: 18 } },
  { baseName: 'Lapis Amulet', slot: 'amulet', implicit: { label: '+28% Mana Regeneration', stat: 'incManaRegen', value: 28 } },
  { baseName: 'Signet of Embers', slot: 'ring', implicit: { label: '+12% Fire Resistance', stat: 'fireRes', value: 12 } },
  { baseName: 'Sapphire Ring', slot: 'ring', implicit: { label: '+32 Maximum Mana', stat: 'maxMana', value: 32 } },
  { baseName: 'Onyx Band', slot: 'ring', implicit: { label: '+16% Damage', stat: 'incDamage', value: 16 } },
];

interface AffixDef {
  id: string;
  name: string;
  kind: 'prefix' | 'suffix';
  stat: StatKey;
  slots: EquipSlot[];
  tiers: [number, number][]; // Index 0 = T1, ..., Index 4 = T5, Index 5 = T6 Exalted, Index 6 = T7 Exalted
}

export const AFFIX_POOL: AffixDef[] = [
  // Prefixes
  { id: 'flat_phys', name: 'Added Physical Damage', kind: 'prefix', stat: 'flatPhys', slots: ['weapon', 'offhand', 'gloves', 'ring', 'amulet'], tiers: [[3, 6], [7, 12], [13, 20], [21, 30], [31, 44], [52, 72], [78, 108]] },
  { id: 'flat_fire', name: 'Added Fire Damage', kind: 'prefix', stat: 'flatFire', slots: ['weapon', 'offhand', 'gloves', 'ring', 'amulet'], tiers: [[4, 8], [9, 15], [16, 24], [25, 36], [38, 52], [62, 85], [90, 124]] },
  { id: 'flat_cold', name: 'Added Cold Damage', kind: 'prefix', stat: 'flatCold', slots: ['weapon', 'offhand', 'gloves', 'ring', 'amulet'], tiers: [[4, 8], [9, 15], [16, 24], [25, 36], [38, 52], [62, 85], [90, 124]] },
  { id: 'flat_lit', name: 'Added Lightning Damage', kind: 'prefix', stat: 'flatLightning', slots: ['weapon', 'offhand', 'gloves', 'ring', 'amulet'], tiers: [[4, 9], [10, 17], [18, 27], [28, 40], [42, 58], [68, 92], [98, 134]] },
  { id: 'inc_dmg', name: 'Increased Global Damage', kind: 'prefix', stat: 'incDamage', slots: ['weapon', 'offhand', 'amulet', 'ring', 'belt'], tiers: [[10, 16], [17, 25], [26, 36], [37, 50], [52, 68], [80, 105], [112, 145]] },
  { id: 'inc_spell', name: 'Increased Spell Damage', kind: 'prefix', stat: 'incSpell', slots: ['weapon', 'offhand', 'amulet'], tiers: [[14, 22], [23, 34], [35, 48], [49, 64], [66, 86], [102, 132], [140, 180]] },
  { id: 'inc_melee', name: 'Increased Melee Damage', kind: 'prefix', stat: 'incMelee', slots: ['weapon', 'gloves', 'amulet'], tiers: [[14, 22], [23, 34], [35, 48], [49, 64], [66, 86], [102, 132], [140, 180]] },
  { id: 'inc_proj', name: 'Increased Projectile Damage', kind: 'prefix', stat: 'incProjectile', slots: ['weapon', 'offhand', 'gloves', 'amulet'], tiers: [[14, 22], [23, 34], [35, 48], [49, 64], [66, 86], [102, 132], [140, 180]] },
  { id: 'max_life', name: 'Maximum Life', kind: 'prefix', stat: 'maxLife', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'amulet', 'ring', 'offhand'], tiers: [[18, 28], [30, 44], [46, 65], [68, 92], [95, 128], [150, 195], [210, 275]] },
  { id: 'max_ward', name: 'Maximum Energy Shield', kind: 'prefix', stat: 'maxWard', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'offhand', 'amulet'], tiers: [[16, 26], [28, 42], [44, 64], [66, 92], [96, 130], [155, 200], [215, 280]] },
  { id: 'inc_es', name: 'Increased Energy Shield', kind: 'prefix', stat: 'incEnergyShield', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'offhand'], tiers: [[10, 16], [17, 25], [26, 36], [38, 50], [52, 68], [76, 98], [104, 135]] },
  { id: 'max_mana', name: 'Maximum Mana', kind: 'prefix', stat: 'maxMana', slots: ['helm', 'body', 'gloves', 'boots', 'amulet', 'ring', 'offhand'], tiers: [[16, 26], [28, 42], [44, 62], [65, 88], [92, 124], [142, 188], [198, 260]] },
  { id: 'armor', name: 'Armor', kind: 'prefix', stat: 'armor', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'offhand'], tiers: [[25, 45], [48, 78], [80, 120], [125, 175], [180, 240], [280, 360], [380, 490]] },
  { id: 'move_spd', name: 'Movement Speed', kind: 'prefix', stat: 'moveSpeed', slots: ['boots'], tiers: [[6, 10], [11, 15], [16, 20], [21, 26], [27, 32], [36, 44], [46, 56]] },
  { id: 'skill_lvl', name: 'Level of All Active Skills', kind: 'prefix', stat: 'skillLevelAll', slots: ['weapon', 'amulet', 'body'], tiers: [[1, 1], [1, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 4]] },

  // Suffixes
  { id: 'attack_speed', name: 'Increased Attack Speed', kind: 'suffix', stat: 'attackSpeed', slots: ['weapon', 'gloves', 'amulet', 'ring'], tiers: [[6, 9], [10, 14], [15, 20], [21, 27], [28, 35], [40, 52], [55, 70]] },
  { id: 'cast_speed', name: 'Increased Cast Speed', kind: 'suffix', stat: 'castSpeed', slots: ['weapon', 'offhand', 'gloves', 'amulet', 'ring'], tiers: [[6, 9], [10, 14], [15, 20], [21, 27], [28, 35], [40, 52], [55, 70]] },
  { id: 'mana_regen', name: 'Mana Regeneration / sec', kind: 'suffix', stat: 'manaRegen', slots: ['helm', 'body', 'belt', 'amulet', 'ring', 'offhand'], tiers: [[2, 4], [5, 7], [8, 11], [12, 16], [17, 23], [27, 36], [39, 52]] },
  { id: 'inc_mana_regen', name: 'Increased Mana Regeneration', kind: 'suffix', stat: 'incManaRegen', slots: ['weapon', 'offhand', 'amulet', 'ring', 'belt'], tiers: [[14, 22], [24, 34], [36, 48], [50, 65], [68, 88], [98, 128], [135, 175]] },
  { id: 'mana_leech', name: 'Mana Leech on Hit', kind: 'suffix', stat: 'manaLeechPct', slots: ['weapon', 'gloves', 'ring', 'amulet'], tiers: [[1, 1], [1, 2], [2, 2], [2, 3], [3, 4], [4, 5], [6, 8]] },
  { id: 'reduced_mana_cost', name: 'Reduced Mana Cost of Skills', kind: 'suffix', stat: 'reducedManaCost', slots: ['helm', 'amulet', 'ring', 'belt'], tiers: [[4, 7], [8, 11], [12, 15], [16, 20], [21, 26], [30, 36], [38, 46]] },
  { id: 'crit_ch', name: 'Critical Strike Chance', kind: 'suffix', stat: 'critChance', slots: ['weapon', 'offhand', 'helm', 'gloves', 'amulet', 'ring'], tiers: [[12, 20], [22, 32], [34, 46], [48, 64], [66, 86], [105, 138], [148, 192]] },
  { id: 'crit_mult', name: 'Critical Strike Multiplier', kind: 'suffix', stat: 'critMulti', slots: ['weapon', 'offhand', 'gloves', 'amulet', 'ring'], tiers: [[12, 18], [20, 28], [30, 40], [42, 54], [56, 72], [88, 112], [120, 155]] },
  { id: 'aoe_rad', name: 'Area of Effect Radius', kind: 'suffix', stat: 'aoeRadius', slots: ['weapon', 'helm', 'gloves', 'amulet'], tiers: [[6, 10], [11, 16], [17, 22], [23, 30], [31, 40], [48, 62], [68, 86]] },
  { id: 'extra_proj', name: 'Additional Projectiles', kind: 'suffix', stat: 'extraProjectiles', slots: ['weapon', 'offhand'], tiers: [[1, 1], [1, 1], [1, 1], [1, 1], [1, 2], [2, 2], [2, 3]] },
  { id: 'chain_cnt', name: 'Additional Chains', kind: 'suffix', stat: 'chainCount', slots: ['weapon', 'offhand', 'amulet'], tiers: [[1, 1], [1, 1], [1, 1], [1, 1], [1, 2], [2, 2], [2, 3]] },
  { id: 'fire_res', name: 'Fire Resistance', kind: 'suffix', stat: 'fireRes', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'ring', 'amulet', 'offhand'], tiers: [[8, 14], [15, 22], [23, 30], [31, 38], [39, 48], [56, 68], [72, 85]] },
  { id: 'cold_res', name: 'Cold Resistance', kind: 'suffix', stat: 'coldRes', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'ring', 'amulet', 'offhand'], tiers: [[8, 14], [15, 22], [23, 30], [31, 38], [39, 48], [56, 68], [72, 85]] },
  { id: 'lit_res', name: 'Lightning Resistance', kind: 'suffix', stat: 'lightningRes', slots: ['helm', 'body', 'belt', 'gloves', 'boots', 'ring', 'amulet', 'offhand'], tiers: [[8, 14], [15, 22], [23, 30], [31, 38], [39, 48], [56, 68], [72, 85]] },
  { id: 'leech', name: 'Life Leech on Hit', kind: 'suffix', stat: 'lifeLeechPct', slots: ['weapon', 'gloves', 'ring', 'amulet', 'belt'], tiers: [[1, 1], [1, 2], [2, 2], [2, 3], [3, 4], [5, 6], [7, 9]] },
  { id: 'iir_qty', name: 'Item Rarity Found', kind: 'suffix', stat: 'itemRarity', slots: ['helm', 'boots', 'ring', 'amulet', 'belt'], tiers: [[10, 18], [19, 28], [29, 40], [41, 55], [56, 75], [90, 120], [130, 175]] },
];

export const UNIQUE_ITEMS: UniqueMechanicDef[] = [
  {
    id: 'u_inpulsa',
    name: "Inpulsa's Broken Vestment",
    slot: 'body',
    baseName: 'Velvet Shroud',
    flavor: '“Every heartbeat of the storm echoes through the next corpse.”',
    minLevel: 8,
    implicit: { label: '+55 Maximum Energy Shield', stat: 'maxWard', value: 55 },
    fixedStats: { maxLife: 95, maxMana: 40, incLightning: 45, shockChance: 35 },
    uniqueEffectLabel: 'Shocked enemies explode on death for 18% of Max Life; +20% Area Radius.',
    uniqueEffectStats: { explodeOnDeathPct: 18, aoeRadius: 20 },
  },
  {
    id: 'u_dying_sun',
    name: 'Censer of the Dying Sun',
    slot: 'offhand',
    baseName: 'Censer Focus',
    flavor: '“Drink the last ember of a collapsing star and watch the sky fracture.”',
    minLevel: 10,
    implicit: { label: '+35 Maximum Energy Shield', stat: 'maxWard', value: 35 },
    fixedStats: { fireRes: 35, maxMana: 50, incManaRegen: 25, incFire: 38, incAoeDamage: 30 },
    uniqueEffectLabel: '+2 Additional Projectiles and +32% Area of Effect Radius.',
    uniqueEffectStats: { extraProjectiles: 2, aoeRadius: 32 },
  },
  {
    id: 'u_cospri',
    name: "Malice of the Pale Choir",
    slot: 'weapon',
    baseName: 'Gilded Runedagger',
    flavor: '“Each precise cut invites a second chorus from the rift.”',
    minLevel: 12,
    implicit: { label: '+28% Crit Chance', stat: 'critChance', value: 28 },
    fixedStats: { flatCold: 42, flatCritChance: 2.8, attackSpeed: 24, castSpeed: 20, manaRegen: 8 },
    uniqueEffectLabel: 'Critical Strikes automatically trigger your Secondary Skill; +45% Crit Multi.',
    uniqueEffectStats: { castOnCritEnabled: 1, critMulti: 45 },
  },
  {
    id: 'u_nimis',
    name: 'Ouroboros Signet',
    slot: 'ring',
    baseName: 'Onyx Band',
    flavor: '“What flies outward must return through the ribs of the wicked.”',
    minLevel: 14,
    implicit: { label: '+16% Damage', stat: 'incDamage', value: 16 },
    fixedStats: { incProjectile: 40, attackSpeed: 16, castSpeed: 16 },
    uniqueEffectLabel: 'Projectiles return back to you and fire +2 extra projectiles.',
    uniqueEffectStats: { projectileReturn: 1, extraProjectiles: 2 },
  },
  {
    id: 'u_gloomfang',
    name: 'Gloomfang Reliquary',
    slot: 'amulet',
    baseName: 'Reliquary Talisman',
    flavor: '“Darkness leaps furthest when fed by chained agony.”',
    minLevel: 10,
    implicit: { label: '+18% Critical Multiplier', stat: 'critMulti', value: 18 },
    fixedStats: { maxLife: 65, flatChaos: 28, lifeLeechPct: 2.5 },
    uniqueEffectLabel: '+2 Additional Chains and 22% More Damage.',
    uniqueEffectStats: { chainCount: 2, moreDamage: 22 },
  },
  {
    id: 'u_ashcaller',
    name: 'Pyrebrand Sovereign Blade',
    slot: 'weapon',
    baseName: 'Obsidian Greatsword',
    flavor: '“Forged from the charred ribs of the First Reliquary.”',
    minLevel: 8,
    implicit: { label: '+12% Area of Effect', stat: 'aoeRadius', value: 12 },
    fixedStats: { flatFire: 54, incFire: 55, igniteChance: 35 },
    uniqueEffectLabel: '+35% Area of Effect Radius & Slain foes detonate for 14% Max Life.',
    uniqueEffectStats: { aoeRadius: 35, explodeOnDeathPct: 14 },
  },
  {
    id: 'u_snakepit',
    name: 'Viperfork Band',
    slot: 'ring',
    baseName: 'Signet of Embers',
    flavor: '“One fang splits into two; two split a legion.”',
    minLevel: 9,
    implicit: { label: '+12% Fire & Cold Res', stat: 'fireRes', value: 12 },
    fixedStats: { incProjectile: 32, critChance: 35 },
    uniqueEffectLabel: 'Projectiles Fork +1 additional time and Pierce +2 targets.',
    uniqueEffectStats: { forkCount: 1, pierceCount: 2 },
  },
  {
    id: 'u_headhunter_belt',
    name: 'Crown of the Devourer',
    slot: 'helm',
    baseName: 'Ashen Crown',
    flavor: '“Every slain tyrant lends their fury to the wearer.”',
    minLevel: 16,
    implicit: { label: '+25 Maximum Life', stat: 'maxLife', value: 25 },
    fixedStats: { maxLife: 110, moveSpeed: 18, attackCastSpeed: 22 },
    uniqueEffectLabel: '20% More Attack & Cast Speed, +15% Item Quantity, and +25% Double-Cast Echo.',
    uniqueEffectStats: { moreAttackCastSpeed: 20, itemQuantity: 15, doubleCastChance: 25 },
  },
  {
    id: 'u_blood_grip',
    name: 'Sanguine Covenant',
    slot: 'gloves',
    baseName: 'Sanguine Gauntlets',
    flavor: '“Spilled blood never dries inside the Crucible.”',
    minLevel: 10,
    implicit: { label: '+8% Attack & Cast Speed', stat: 'attackCastSpeed', value: 8 },
    fixedStats: { flatPhys: 32, critMulti: 48, bleedChance: 40 },
    uniqueEffectLabel: '+4% Life Leech and 24% More Damage with Bleeding & Critical hits.',
    uniqueEffectStats: { lifeLeechPct: 4, moreDamage: 24 },
  },
  {
    id: 'u_tailwind_boots',
    name: 'Seven-League Striders',
    slot: 'boots',
    baseName: 'Wraith Greaves',
    flavor: '“Outrun the ash before it cools.”',
    minLevel: 11,
    implicit: { label: '+12% Movement Speed', stat: 'moveSpeed', value: 12 },
    fixedStats: { moveSpeed: 34, evasion: 140, coldRes: 30, lightningRes: 30 },
    uniqueEffectLabel: '+25% Attack & Cast Speed and +20% Item Rarity.',
    uniqueEffectStats: { attackCastSpeed: 25, itemRarity: 20 },
  },
  // Pinnacle-exclusive Uniques dropped by the Ashen Sovereign!
  {
    id: 'u_sovereign_aegis',
    name: "Ashen Sovereign's Regalia",
    slot: 'body',
    baseName: 'Obsidian Brigandine',
    flavor: '“Worn by the undying monarch of the Reliquary.”',
    minLevel: 20,
    pinnacleOnly: true,
    implicit: { label: '+85 Armor', stat: 'armor', value: 85 },
    fixedStats: { maxLife: 210, maxWard: 160, fireRes: 35, coldRes: 35, lightningRes: 35 },
    uniqueEffectLabel: '+2 to Level of All Active Skills, 25% More Damage, and +16% Explode on Death.',
    uniqueEffectStats: { skillLevelAll: 2, moreDamage: 25, explodeOnDeathPct: 16 },
  },
  {
    id: 'u_sovereign_sceptre',
    name: 'Sceptre of Eternal Cinders',
    slot: 'weapon',
    baseName: 'Astrolabe Sceptre',
    flavor: '“Command the furnace of stars; leave only gilded dust.”',
    minLevel: 20,
    pinnacleOnly: true,
    implicit: { label: '+22% Elemental & Spell Damage', stat: 'incSpell', value: 22 },
    fixedStats: { flatFire: 82, flatLightning: 82, flatCritChance: 3.5, critMulti: 85 },
    uniqueEffectLabel: '+2 Projectiles, +2 Chains, +30% Area Radius, and +35% Echo Cast Chance.',
    uniqueEffectStats: { extraProjectiles: 2, chainCount: 2, aoeRadius: 30, doubleCastChance: 35 },
  },
  // Signature Act Boss Uniques (Acts 1–4 Finales)
  {
    id: 'u_malakor_mitre',
    name: "Malakor's Blazing Mitre",
    slot: 'helm',
    baseName: 'Cathedral Visage',
    flavor: '“Ash and incense crowned the last prelate of the nave.”',
    minLevel: 8,
    actBossVariant: 'act1_prelate',
    implicit: { label: '+10% Area of Effect', stat: 'aoeRadius', value: 10 },
    fixedStats: { maxLife: 68, incFire: 38, fireRes: 28 },
    uniqueEffectLabel: '+28% Area Radius, +25% Ignite Chance, and slain foes detonate for 14% Max Life.',
    uniqueEffectStats: { aoeRadius: 28, igniteChance: 25, explodeOnDeathPct: 14 },
  },
  {
    id: 'u_vespera_phylactery',
    name: "Vespera's Rime Phylactery",
    slot: 'offhand',
    baseName: 'Censer Focus',
    flavor: '“Cold preserves the oath long after the bone turns to dust.”',
    minLevel: 18,
    actBossVariant: 'act2_archlich',
    implicit: { label: '+35 Maximum Energy Shield', stat: 'maxWard', value: 35 },
    fixedStats: { maxWard: 85, maxMana: 65, castSpeed: 22, incCold: 45, coldRes: 32, chillChance: 25 },
    uniqueEffectLabel: 'Chilled foes shatter on death (+16% Max Life) and +2 Additional Chains.',
    uniqueEffectStats: { crimsonShatter: 1, explodeOnDeathPct: 16, chainCount: 2 },
  },
  {
    id: 'u_ignis_gauntlets',
    name: 'Crucible-Breaker Gauntlets',
    slot: 'gloves',
    baseName: 'Sanguine Gauntlets',
    flavor: '“Tempered in the slag of a thousand shattered blades.”',
    minLevel: 28,
    actBossVariant: 'act3_forgetitan',
    implicit: { label: '+8% Attack & Cast Speed', stat: 'attackCastSpeed', value: 8 },
    fixedStats: { flatFire: 48, armor: 140, attackSpeed: 24, manaLeechPct: 2, fireRes: 35 },
    uniqueEffectLabel: '20% More Damage, +24% Area of Effect Radius, and +30% Critical Multiplier.',
    uniqueEffectStats: { moreDamage: 20, aoeRadius: 24, critMulti: 30 },
  },
  {
    id: 'u_herald_signet',
    name: 'Signet of the Shattered Eclipse',
    slot: 'ring',
    baseName: 'Onyx Band',
    flavor: '“He who breaks the Herald inherits the Atlas beyond.”',
    minLevel: 40,
    actBossVariant: 'act4_herald',
    implicit: { label: '+16% Damage', stat: 'incDamage', value: 16 },
    fixedStats: { maxLife: 95, maxWard: 75, maxMana: 60, incManaRegen: 30, incDamage: 38, chaosRes: 22 },
    uniqueEffectLabel: '+1 to Level of All Active Skills, +25% Double-Cast Echo, and +1 Additional Projectile.',
    uniqueEffectStats: { skillLevelAll: 1, doubleCastChance: 25, extraProjectiles: 1 },
  },
];

// Torchlight Infinite-inspired Divinity Slates (socketable into the 4-slot Divinity Pedestal)
interface SlateTemplate {
  name: string;
  talentName: string;
  talentDescription: string;
  accentColor: string;
  stats: StatBag;
  secondaryLabel: string;
}

const SLATE_TEMPLATES: SlateTemplate[] = [
  {
    name: 'Pedigree of Embers',
    talentName: 'Pyroclasm Protocol',
    talentDescription: 'Slain enemies detonate for +15% Max Life; +24% Area Radius.',
    accentColor: '#F59E0B',
    stats: { explodeOnDeathPct: 15, aoeRadius: 24, incFire: 30 },
    secondaryLabel: '+30% Fire Damage',
  },
  {
    name: 'Slate of Twin Thunder',
    talentName: 'Arc Conductor',
    talentDescription: '+2 Additional Chains and +25% Shock Chance.',
    accentColor: '#60A5FA',
    stats: { chainCount: 2, shockChance: 25, incLightning: 32 },
    secondaryLabel: '+32% Lightning Damage',
  },
  {
    name: 'Cornerstone of the Gale',
    talentName: 'Split Horizon',
    talentDescription: '+2 Additional Projectiles and +1 Fork on impact.',
    accentColor: '#34D399',
    stats: { extraProjectiles: 2, forkCount: 1, attackSpeed: 16, manaLeechPct: 1.5 },
    secondaryLabel: '+16% Attack Speed & Mana Leech',
  },
  {
    name: 'Tablet of the Maelstrom',
    talentName: 'Critical Cascade',
    talentDescription: 'Critical hits trigger your Secondary Skill; +2.5% Base Crit Chance.',
    accentColor: '#C084FC',
    stats: { castOnCritEnabled: 1, flatCritChance: 2.5, critMulti: 40 },
    secondaryLabel: '+40% Critical Multiplier',
  },
  {
    name: 'Monolith of Reverberation',
    talentName: 'Echo Chamber',
    talentDescription: '+38% Chance to instantly Double-Cast skills; +18% Cast Speed & +35% Mana Regen.',
    accentColor: '#38BDF8',
    stats: { doubleCastChance: 38, castSpeed: 18, incManaRegen: 35, incSpell: 28 },
    secondaryLabel: '+28% Spell Damage & Mana Regen',
  },
  {
    name: 'Relic of Returning Steel',
    talentName: 'Boomerang Edge',
    talentDescription: 'Projectiles return back to you and Pierce +3 enemies.',
    accentColor: '#EF4444',
    stats: { projectileReturn: 1, pierceCount: 3, incProjectile: 35 },
    secondaryLabel: '+35% Projectile Damage',
  },
  {
    name: 'Slab of the Ascendant',
    talentName: 'Mastery Overdrive',
    talentDescription: '+2 to Level of All Active Skills and 16% More Damage.',
    accentColor: '#D4A853',
    stats: { skillLevelAll: 2, moreDamage: 16, maxLife: 65 },
    secondaryLabel: '+65 Maximum Life',
  },
  {
    name: 'Carving of Glacial Ruin',
    talentName: 'Crystalline Shatter',
    talentDescription: 'Frozen enemies shatter for +14% Life; +30% Chill Chance & +25% Area.',
    accentColor: '#67E8F9',
    stats: { explodeOnDeathPct: 14, chillChance: 30, aoeRadius: 25, crimsonShatter: 1 },
    secondaryLabel: 'Frost Shatter Detonation',
  },
];

const RARE_PREFIX_NAMES = ['Dread', 'Ashen', 'Gilded', 'Crucible', 'Blight', 'Tempest', 'Crimson', 'Oblivion', 'Sovereign', 'Vesper'];
const RARE_SUFFIX_NAMES = ['Bane', 'Choir', 'Oath', 'Spire', 'Wrath', 'Fury', 'Shroud', 'Vow', 'Fang', 'Reckoning'];

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollAffixForSlot(
  slot: EquipSlot,
  itemLevel: number,
  existingIds: string[],
  kind?: 'prefix' | 'suffix',
  forceExalted = false
): AffixRoll | null {
  const candidates = AFFIX_POOL.filter(
    (a) => a.slots.includes(slot) && !existingIds.includes(a.id) && (!kind || a.kind === kind)
  );
  if (candidates.length === 0) return null;
  const def = pick(candidates);

  // Max normal tier scales with itemLevel (T1 at lv1..5, up to T5 at lv20+)
  const maxNormalTier = Math.min(5, Math.max(1, Math.floor(itemLevel / 4) + 1));
  let tier = randInt(Math.max(1, maxNormalTier - 2), maxNormalTier);
  if (forceExalted) {
    tier = Math.random() < 0.35 && itemLevel >= 22 ? 7 : 6;
  }

  const [min, max] = def.tiers[tier - 1];
  const value = randInt(min, max);
  return {
    affixId: def.id,
    name: def.name,
    kind: def.kind,
    stat: def.stat,
    tier,
    value,
    min,
    max,
  };
}

export function formatAffixLine(a: AffixRoll): string {
  const pctStats: StatKey[] = [
    'incDamage', 'incSpell', 'incMelee', 'incProjectile', 'attackCastSpeed',
    'attackSpeed', 'castSpeed', 'critChance', 'critMulti', 'aoeRadius', 'moveSpeed',
    'fireRes', 'coldRes', 'lightningRes', 'lifeLeechPct', 'manaLeechPct',
    'itemRarity', 'itemQuantity', 'incLife', 'incEnergyShield', 'incMana',
    'incManaRegen', 'reducedManaCost',
  ];
  const isPct = pctStats.includes(a.stat);
  return `+${a.value}${isPct ? '%' : ''} ${a.name}`;
}

export function generateDroppedItem(
  areaLevel: number,
  iirBonusPct: number,
  exaltedBonusPct = 0,
  uniqueLpBonusPct = 0,
  forcePinnacle = false,
  forcedSlot?: EquipSlot
): GearItem {
  const iirMult = 1 + iirBonusPct / 100;
  const roll = Math.random();

  // Unique drop check
  const uniqueChance = forcePinnacle ? 1.0 : Math.min(0.22, 0.032 * iirMult);
  if (roll < uniqueChance) {
    const eligible = UNIQUE_ITEMS.filter(
      (u) =>
        !u.actBossVariant &&
        (!forcedSlot || u.slot === forcedSlot) &&
        (forcePinnacle ? u.pinnacleOnly || u.minLevel <= areaLevel + 8 : !u.pinnacleOnly && u.minLevel <= areaLevel + 5)
    );
    if (eligible.length > 0 || !forcedSlot) {
      const uDef = eligible.length > 0 ? pick(eligible) : UNIQUE_ITEMS[0];

      // Roll Legendary Potential (0..4 LP) — scales with areaLevel and Atlas bonuses!
      const lpRoll = Math.random() * (1 + uniqueLpBonusPct / 100);
      let lp = 0;
      if (areaLevel >= 6) {
        if (lpRoll > 0.96 && areaLevel >= 20) lp = 4;
        else if (lpRoll > 0.85 && areaLevel >= 15) lp = 3;
        else if (lpRoll > 0.62 && areaLevel >= 10) lp = 2;
        else if (lpRoll > 0.28) lp = 1;
      }

      return {
        id: nextUid('unq'),
        name: uDef.name,
        baseName: uDef.baseName,
        slot: uDef.slot,
        itemLevel: areaLevel,
        rarity: 'unique',
        forgingPotential: 0,
        maxForgingPotential: 0,
        implicit: uDef.implicit,
        affixes: [],
        uniqueId: uDef.id,
        uniqueEffectLabel: uDef.uniqueEffectLabel,
        uniqueEffectStats: uDef.uniqueEffectStats,
        legendaryPotential: lp,
      };
    }
  }

  const slotBases = forcedSlot ? ITEM_BASES.filter((b) => b.slot === forcedSlot) : ITEM_BASES;
  const base = pick(slotBases.length > 0 ? slotBases : ITEM_BASES);

  // Exalted drop check (T6/T7 drop-only affix — Last Epoch style!)
  const exaltedChance = areaLevel >= 8 ? Math.min(0.32, (0.065 + exaltedBonusPct / 400) * iirMult) : 0;
  const rareChance = Math.min(0.62, 0.28 * iirMult);
  const magicChance = 0.78;

  let rarity: GearItem['rarity'] = 'normal';
  let affixCount = 0;
  let forceExalted = false;

  if (roll < uniqueChance + exaltedChance) {
    rarity = 'exalted';
    affixCount = 4;
    forceExalted = true;
  } else if (roll < uniqueChance + exaltedChance + rareChance) {
    rarity = 'rare';
    affixCount = randInt(3, 4);
  } else if (roll < magicChance) {
    rarity = 'magic';
    affixCount = randInt(1, 2);
  }

  const affixes: AffixRoll[] = [];
  for (let i = 0; i < affixCount; i++) {
    const prefixes = affixes.filter((a) => a.kind === 'prefix').length;
    const suffixes = affixes.filter((a) => a.kind === 'suffix').length;
    const kind: 'prefix' | 'suffix' =
      prefixes >= 3 ? 'suffix' : suffixes >= 3 ? 'prefix' : i % 2 === 0 ? 'prefix' : 'suffix';
    const rolled = rollAffixForSlot(
      base.slot,
      areaLevel,
      affixes.map((a) => a.affixId),
      kind,
      forceExalted && i === 0
    );
    if (rolled) affixes.push(rolled);
  }

  const fpBase = rarity === 'exalted' ? randInt(34, 54) : rarity === 'rare' ? randInt(26, 44) : randInt(20, 34);
  const name =
    rarity === 'normal'
      ? base.baseName
      : rarity === 'magic'
      ? `${pick(RARE_PREFIX_NAMES)} ${base.baseName}`
      : `${pick(RARE_PREFIX_NAMES)} ${pick(RARE_SUFFIX_NAMES)}`;

  return {
    id: nextUid('itm'),
    name,
    baseName: base.baseName,
    slot: base.slot,
    itemLevel: areaLevel,
    rarity,
    forgingPotential: fpBase,
    maxForgingPotential: fpBase,
    implicit: base.implicit,
    affixes,
  };
}

export function generateBossSignatureUnique(
  bossVariant: BossVariantId,
  areaLevel: number,
  uniqueLpBonusPct = 0
): GearItem | null {
  const uDef = UNIQUE_ITEMS.find((u) => u.actBossVariant === bossVariant);
  if (!uDef) return null;

  // Act Bosses guarantee at least 1 LP and can roll up to 3–4 LP!
  const lpRoll = Math.random() * (1 + uniqueLpBonusPct / 100);
  let lp = 1;
  if (lpRoll > 0.94 && areaLevel >= 30) lp = 4;
  else if (lpRoll > 0.78 && areaLevel >= 20) lp = 3;
  else if (lpRoll > 0.45) lp = 2;

  return {
    id: nextUid('unq'),
    name: uDef.name,
    baseName: uDef.baseName,
    slot: uDef.slot,
    itemLevel: areaLevel,
    rarity: 'unique',
    forgingPotential: 0,
    maxForgingPotential: 0,
    implicit: uDef.implicit,
    affixes: [],
    uniqueId: uDef.id,
    uniqueEffectLabel: uDef.uniqueEffectLabel,
    uniqueEffectStats: uDef.uniqueEffectStats,
    legendaryPotential: lp,
  };
}

export function generateDivinitySlate(areaLevel: number): DivinitySlate {
  const tpl = pick(SLATE_TEMPLATES);
  const tier = Math.min(5, Math.max(1, Math.floor(areaLevel / 6) + 1));
  const rarity: DivinitySlate['rarity'] = tier >= 4 ? 'unique' : tier >= 2 ? 'exalted' : 'rare';
  // Scale numerical bonus mildly with tier while keeping core mechanical hooks crisp
  const scaledStats: StatBag = { ...tpl.stats };
  if (tier >= 3 && scaledStats.incFire) scaledStats.incFire += tier * 6;
  if (tier >= 3 && scaledStats.incLightning) scaledStats.incLightning += tier * 6;
  if (tier >= 3 && scaledStats.incSpell) scaledStats.incSpell += tier * 6;
  if (tier >= 3 && scaledStats.incProjectile) scaledStats.incProjectile += tier * 6;
  if (tier >= 3 && scaledStats.critMulti) scaledStats.critMulti += tier * 8;

  return {
    id: nextUid('slt'),
    name: tpl.name,
    rarity,
    tier,
    accentColor: tpl.accentColor,
    talentName: tpl.talentName,
    talentDescription: tpl.talentDescription,
    stats: scaledStats,
    secondaryLabel: `${tpl.secondaryLabel} · T${tier}`,
  };
}

export function generatePassiveJewel(areaLevel: number): PassiveJewel {
  const colors: GemColor[] = ['crimson', 'viridian', 'sapphire'];
  const color = pick(colors);
  const scale = 1 + Math.floor(areaLevel / 8) * 0.35;
  const presets: Record<GemColor, { name: string; stats: StatBag; lines: string[] }[]> = {
    crimson: [
      { name: 'Crimson Pyre Jewel', stats: { maxLife: Math.round(32 * scale), incFire: Math.round(22 * scale), aoeRadius: 10 }, lines: [`+${Math.round(32 * scale)} Max Life`, `+${Math.round(22 * scale)}% Fire Damage`, '+10% Area Radius'] },
      { name: 'Bloodstone Cleave Jewel', stats: { incMelee: Math.round(24 * scale), attackSpeed: Math.round(10 * scale), lifeLeechPct: 2, manaLeechPct: 1.5 }, lines: [`+${Math.round(24 * scale)}% Melee Damage`, `+${Math.round(10 * scale)}% Attack Speed`, '+2% Life & 1.5% Mana Leech'] },
    ],
    viridian: [
      { name: 'Viridian Gale Jewel', stats: { attackSpeed: Math.round(12 * scale), incProjectile: Math.round(22 * scale), pierceCount: 1 }, lines: [`+${Math.round(12 * scale)}% Attack Speed`, `+${Math.round(22 * scale)}% Projectile Damage`, '+1 Pierce'] },
      { name: 'Deadeye Prism Jewel', stats: { critChance: Math.round(32 * scale), critMulti: Math.round(26 * scale), moveSpeed: 8 }, lines: [`+${Math.round(32 * scale)}% Crit Chance`, `+${Math.round(26 * scale)}% Crit Multi`, '+8% Move Speed'] },
    ],
    sapphire: [
      { name: 'Sapphire Conduit Jewel', stats: { maxWard: Math.round(36 * scale), maxMana: Math.round(34 * scale), castSpeed: Math.round(10 * scale), chainCount: 1 }, lines: [`+${Math.round(36 * scale)} Max Energy Shield`, `+${Math.round(34 * scale)} Max Mana`, `+${Math.round(10 * scale)}% Cast Speed`, '+1 Chain'] },
      { name: 'Astral Wellspring Jewel', stats: { incEnergyShield: Math.round(14 * scale), incManaRegen: Math.round(28 * scale), incSpell: Math.round(22 * scale) }, lines: [`+${Math.round(14 * scale)}% Energy Shield`, `+${Math.round(28 * scale)}% Mana Regen`, `+${Math.round(22 * scale)}% Spell Damage`] },
    ],
  };
  const chosen = pick(presets[color]);
  return {
    id: nextUid('jwl'),
    name: chosen.name,
    rarity: areaLevel >= 14 ? 'rare' : 'magic',
    color,
    stats: chosen.stats,
    lines: chosen.lines,
  };
}

export interface CraftResult {
  ok: boolean;
  message: string;
  item?: GearItem;
  criticalForge?: boolean;
}

export function applyCurrencyToItem(item: GearItem, currency: CurrencyId): CraftResult {
  if (item.corrupted) {
    return { ok: false, message: 'Corrupted items cannot be modified further.' };
  }
  if (item.rarity === 'unique' || item.rarity === 'legendary') {
    if (currency === 'divine') {
      return { ok: true, message: 'Divine Orb harmonized the item aura.', item: { ...item } };
    }
    if (currency === 'corruption') {
      const corruptImplicits = [
        { label: '+1 to Level of All Active Skills', stat: 'skillLevelAll' as StatKey, value: 1 },
        { label: '+1 Additional Chain', stat: 'chainCount' as StatKey, value: 1 },
        { label: '+1 Additional Projectile', stat: 'extraProjectiles' as StatKey, value: 1 },
        { label: '+18% Area of Effect Radius', stat: 'aoeRadius' as StatKey, value: 18 },
        { label: '+10% Explode on Death', stat: 'explodeOnDeathPct' as StatKey, value: 10 },
      ];
      const roll = Math.random();
      if (roll < 0.72) {
        const imp = pick(corruptImplicits);
        return {
          ok: true,
          message: `Blood Corruption succeeded! Granted Corrupted Implicit: ${imp.label}`,
          item: { ...item, corrupted: true, corruptedImplicit: imp },
        };
      }
      return {
        ok: true,
        message: 'Blood Corruption sealed the item with no implicit change.',
        item: { ...item, corrupted: true },
      };
    }
    return { ok: false, message: 'Only Divine or Blood Corruption orbs work on Uniques. Use Eternity Sanctum to slam LP!' };
  }

  const def = CURRENCIES[currency];
  if (def.fpCost > 0 && item.forgingPotential <= 0) {
    return { ok: false, message: '0 Forging Potential remaining. Item can only be Corrupted or used for Eternity Slamming.' };
  }

  const critForge = def.fpCost > 0 && Math.random() < 0.12;
  const nextFp = critForge ? item.forgingPotential : Math.max(0, item.forgingPotential - def.fpCost);
  const copy: GearItem = {
    ...item,
    forgingPotential: nextFp,
    affixes: item.affixes.map((a) => ({ ...a })),
  };

  const refreshRarity = (it: GearItem) => {
    if (it.affixes.some((a) => a.tier >= 6)) it.rarity = 'exalted';
    else if (it.affixes.length >= 3) it.rarity = 'rare';
    else if (it.affixes.length >= 1) it.rarity = 'magic';
    else it.rarity = 'normal';
  };

  switch (currency) {
    case 'transmute': {
      if (item.rarity !== 'normal') return { ok: false, message: 'Orb of Transmutation requires a Normal item.' };
      const a1 = rollAffixForSlot(copy.slot, copy.itemLevel, [], 'prefix');
      const a2 = Math.random() < 0.65 ? rollAffixForSlot(copy.slot, copy.itemLevel, a1 ? [a1.affixId] : [], 'suffix') : null;
      copy.affixes = [a1, a2].filter(Boolean) as AffixRoll[];
      copy.name = `${pick(RARE_PREFIX_NAMES)} ${copy.baseName}`;
      refreshRarity(copy);
      return { ok: true, message: `Transmuted into Magic (${copy.affixes.length} affixes).`, item: copy, criticalForge: critForge };
    }
    case 'alteration': {
      if (item.rarity !== 'magic') return { ok: false, message: 'Orb of Alteration requires a Magic item.' };
      const kept = copy.affixes.filter((a) => a.fractured);
      copy.affixes = [...kept];
      const target = randInt(1, 2);
      while (copy.affixes.length < target) {
        const a = rollAffixForSlot(copy.slot, copy.itemLevel, copy.affixes.map((x) => x.affixId));
        if (!a) break;
        copy.affixes.push(a);
      }
      refreshRarity(copy);
      return { ok: true, message: 'Rerolled Magic affixes.', item: copy, criticalForge: critForge };
    }
    case 'alchemy': {
      if (item.rarity !== 'normal') return { ok: false, message: 'Orb of Alchemy requires a Normal item.' };
      copy.affixes = [];
      for (let i = 0; i < 4; i++) {
        const a = rollAffixForSlot(copy.slot, copy.itemLevel, copy.affixes.map((x) => x.affixId), i % 2 === 0 ? 'prefix' : 'suffix');
        if (a) copy.affixes.push(a);
      }
      copy.name = `${pick(RARE_PREFIX_NAMES)} ${pick(RARE_SUFFIX_NAMES)}`;
      refreshRarity(copy);
      return { ok: true, message: 'Alchemized into a 4-affix Rare item!', item: copy, criticalForge: critForge };
    }
    case 'chaos': {
      if (item.rarity !== 'rare' && item.rarity !== 'exalted') return { ok: false, message: 'Chaos Orb requires a Rare or Exalted item.' };
      const kept = copy.affixes.filter((a) => a.fractured);
      copy.affixes = [...kept];
      const target = randInt(4, 5);
      while (copy.affixes.length < target) {
        const pCount = copy.affixes.filter((a) => a.kind === 'prefix').length;
        const sCount = copy.affixes.filter((a) => a.kind === 'suffix').length;
        const kind = pCount >= 3 ? 'suffix' : sCount >= 3 ? 'prefix' : Math.random() < 0.5 ? 'prefix' : 'suffix';
        const a = rollAffixForSlot(copy.slot, copy.itemLevel, copy.affixes.map((x) => x.affixId), kind);
        if (!a) break;
        copy.affixes.push(a);
      }
      refreshRarity(copy);
      return { ok: true, message: `Chaos rerolled (${kept.length} fractured preserved).`, item: copy, criticalForge: critForge };
    }
    case 'exalted': {
      if (item.rarity !== 'rare' && item.rarity !== 'exalted') return { ok: false, message: 'Exalted Orb requires a Rare or Exalted item.' };
      if (copy.affixes.length >= 6) return { ok: false, message: 'Item already has 6 affixes (3 Prefixes, 3 Suffixes).' };
      const pCount = copy.affixes.filter((a) => a.kind === 'prefix').length;
      const sCount = copy.affixes.filter((a) => a.kind === 'suffix').length;
      const kind = pCount >= 3 ? 'suffix' : sCount >= 3 ? 'prefix' : Math.random() < 0.5 ? 'prefix' : 'suffix';
      const added = rollAffixForSlot(copy.slot, copy.itemLevel, copy.affixes.map((x) => x.affixId), kind);
      if (!added) return { ok: false, message: 'No eligible affixes remaining for this slot.' };
      copy.affixes.push(added);
      refreshRarity(copy);
      return { ok: true, message: `Slammed T${added.tier} ${added.name}!`, item: copy, criticalForge: critForge };
    }
    case 'annul': {
      const removable = copy.affixes.filter((a) => !a.fractured);
      if (removable.length === 0) return { ok: false, message: 'No removable non-fractured affixes.' };
      const victim = pick(removable);
      copy.affixes = copy.affixes.filter((a) => a !== victim);
      refreshRarity(copy);
      return { ok: true, message: `Annulled ${victim.name}.`, item: copy, criticalForge: critForge };
    }
    case 'upgrade_glyph': {
      const upgradable = copy.affixes.filter((a) => a.tier < 5);
      if (upgradable.length === 0) return { ok: false, message: 'All affixes are already T5 or Exalted (T6–T7).' };
      const target = pick(upgradable);
      const defAff = AFFIX_POOL.find((d) => d.id === target.affixId);
      if (!defAff) return { ok: false, message: 'Affix lookup error.' };
      target.tier += 1;
      const [min, max] = defAff.tiers[target.tier - 1];
      target.min = min;
      target.max = max;
      target.value = randInt(min, max);
      return {
        ok: true,
        message: `${critForge ? 'CRITICAL FORGE (0 FP)! ' : ''}Upgraded ${target.name} to Tier ${target.tier} (+${target.value}).`,
        item: copy,
        criticalForge: critForge,
      };
    }
    case 'fracture': {
      if (copy.affixes.some((a) => a.fractured)) return { ok: false, message: 'Item already has a Fractured affix.' };
      if (copy.affixes.length < 2) return { ok: false, message: 'Need at least 2 affixes to Fracture.' };
      const target = pick(copy.affixes);
      target.fractured = true;
      return { ok: true, message: `Fractured T${target.tier} ${target.name}! Locked permanently.`, item: copy, criticalForge: critForge };
    }
    case 'divine': {
      for (const a of copy.affixes) {
        a.value = randInt(a.min, a.max);
      }
      return { ok: true, message: 'Divine Orb rerolled all numeric values within tier ranges.', item: copy, criticalForge: critForge };
    }
    case 'corruption': {
      const roll = Math.random();
      if (roll < 0.45 && copy.affixes.length > 0) {
        // Elevate a random affix to Exalted T6/T7!
        const target = pick(copy.affixes);
        const defAff = AFFIX_POOL.find((d) => d.id === target.affixId);
        if (defAff && target.tier < 7) {
          target.tier = Math.min(7, Math.max(6, target.tier + 1));
          const [min, max] = defAff.tiers[target.tier - 1];
          target.min = min;
          target.max = max;
          target.value = randInt(min, max);
          refreshRarity(copy);
          copy.corrupted = true;
          return { ok: true, message: `BLOOD ELEVATION! Corrupted ${target.name} to Exalted T${target.tier}!`, item: copy };
        }
      }
      if (roll < 0.85) {
        const corruptImplicits = [
          { label: '+1 to Level of All Active Skills', stat: 'skillLevelAll' as StatKey, value: 1 },
          { label: '+1 Additional Chain', stat: 'chainCount' as StatKey, value: 1 },
          { label: '+1 Additional Projectile', stat: 'extraProjectiles' as StatKey, value: 1 },
          { label: '+16% Area of Effect Radius', stat: 'aoeRadius' as StatKey, value: 16 },
          { label: '+8% Explode on Death', stat: 'explodeOnDeathPct' as StatKey, value: 8 },
        ];
        const imp = pick(corruptImplicits);
        copy.corrupted = true;
        copy.corruptedImplicit = imp;
        return { ok: true, message: `Blood Corruption granted Implicit: ${imp.label}`, item: copy };
      }
      copy.corrupted = true;
      return { ok: true, message: 'Blood Corruption sealed the item unchanged.', item: copy };
    }
    default:
      return { ok: false, message: 'This orb cannot be applied directly to gear.' };
  }
}

// Last Epoch Eternity Sanctum: Fuse a 1-4 LP Unique with a matching-slot 4+ affix Exalted/Rare item!
export function performEternitySlam(uniqueItem: GearItem, donorItem: GearItem): CraftResult {
  if (uniqueItem.rarity !== 'unique') {
    return { ok: false, message: 'Primary vessel must be a Unique item with Legendary Potential.' };
  }
  const lp = uniqueItem.legendaryPotential ?? 0;
  if (lp <= 0) {
    return { ok: false, message: 'This Unique has 0 Legendary Potential and cannot absorb affixes.' };
  }
  if (donorItem.rarity !== 'rare' && donorItem.rarity !== 'exalted') {
    return { ok: false, message: 'Donor item must be a Rare or Exalted item.' };
  }
  if (donorItem.slot !== uniqueItem.slot) {
    return { ok: false, message: `Slot mismatch: donor must be a ${uniqueItem.slot} item.` };
  }
  if (donorItem.affixes.length < 4) {
    return { ok: false, message: 'Donor item must have at least 4 affixes to enter the Eternity Sanctum.' };
  }

  // Pick LP unique affixes at random from donor
  const pool = [...donorItem.affixes];
  const slammed: AffixRoll[] = [];
  const count = Math.min(lp, pool.length);
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const [picked] = pool.splice(idx, 1);
    slammed.push({ ...picked, slammed: true });
  }

  const legendary: GearItem = {
    ...uniqueItem,
    rarity: 'legendary',
    legendaryPotential: 0,
    affixes: slammed,
    slammedFromName: donorItem.name,
  };

  return {
    ok: true,
    message: `Eternity Slam complete! Absorbed ${slammed.map((s) => `T${s.tier} ${s.name}`).join(', ')} into ${legendary.name}!`,
    item: legendary,
  };
}
