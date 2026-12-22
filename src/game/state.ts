import { ACTIVE_SKILL_LIST, SUPPORT_GEM_LIST } from './data/skills';
import { ORIGINS } from './data/passiveWeb';
import {
  generateDivinitySlate,
  generateDroppedItem,
  generatePassiveJewel,
  nextUid,
} from './data/items';
import { buildCampaignRun, CAMPAIGN_ZONES, generateWaystone } from './data/atlas';
import { CurrencyId, GameState, OriginId, SkillId, SkillProgress } from './types';

export const SAVE_STORAGE_KEY = 'ashen_reliquary_save_v1';

export function xpRequiredForLevel(level: number): number {
  return Math.round(140 * Math.pow(1.28, level - 1));
}

export function skillXpRequired(level: number): number {
  return Math.round(110 * Math.pow(1.32, level - 1));
}

export function createInitialGameState(origin: OriginId = 'vanguard', started = false): GameState {
  const originDef = ORIGINS[origin];

  const skillProgress = {} as Record<SkillId, SkillProgress>;
  for (const sk of ACTIVE_SKILL_LIST) {
    const rootNode = sk.tree.find((n) => n.isStart) || sk.tree[0];
    const isStarterPrimary = sk.id === originDef.starterPrimary;
    skillProgress[sk.id] = {
      level: isStarterPrimary ? 3 : 1,
      xp: 0,
      allocatedNodes: { [rootNode.id]: 1 },
      supports: isStarterPrimary
        ? [originDef.starterSupport, 'herald_of_ash', null, null, null]
        : ['inc_aoe', null, null, null, null],
    };
  }

  // Starter Weapon & Body Armor so the exile feels solid immediately and can craft right away
  const starterWeapon = generateDroppedItem(3, 60);
  starterWeapon.slot = 'weapon';
  starterWeapon.rarity = 'rare';
  starterWeapon.name =
    origin === 'vanguard'
      ? 'Pyrebound Cleaver'
      : origin === 'shadow'
      ? 'Gilded Nightfang'
      : 'Astrolabe Rod';
  starterWeapon.baseName =
    origin === 'vanguard'
      ? 'Obsidian Greatsword'
      : origin === 'shadow'
      ? 'Gilded Runedagger'
      : 'Astrolabe Sceptre';
  starterWeapon.forgingPotential = 34;
  starterWeapon.maxForgingPotential = 34;

  const starterBody = generateDroppedItem(2, 40);
  starterBody.slot = 'body';
  starterBody.rarity = 'magic';
  starterBody.name = 'Weathered Reliquary Coat';
  starterBody.baseName = origin === 'occultist' ? 'Velvet Shroud' : 'Obsidian Brigandine';
  starterBody.forgingPotential = 28;
  starterBody.maxForgingPotential = 28;

  const starterBoots = generateDroppedItem(2, 30);
  starterBoots.slot = 'boots';
  starterBoots.rarity = 'magic';
  starterBoots.name = 'Pilgrim Greaves';
  starterBoots.baseName = 'Wraith Greaves';

  const starterSlate = generateDivinitySlate(5);
  const starterJewel = generatePassiveJewel(4);

  const currencies: Record<CurrencyId, number> = {
    transmute: 5,
    alteration: 5,
    alchemy: 4,
    chaos: 3,
    exalted: 2,
    annul: 2,
    upgrade_glyph: 4,
    fracture: 1,
    divine: 1,
    corruption: 1,
    unmaking: 4,
  };

  return {
    started,
    origin,
    exileName: originDef.name,
    level: 1,
    xp: 0,
    xpToNext: xpRequiredForLevel(1),
    passivePointsSpent: 1, // Origin hub node
    allocatedPassives: [originDef.startNodeId],
    socketedJewels: {},
    jewelStash: [starterJewel],

    primarySkillId: originDef.starterPrimary,
    secondarySkillId: originDef.starterSecondary,
    skillProgress,
    unlockedSupports: SUPPORT_GEM_LIST.map((g) => g.id),

    equipment: {
      weapon: starterWeapon,
      body: starterBody,
      boots: starterBoots,
    },
    inventory: [generateDroppedItem(4, 120)],
    equippedSlates: [null, null, null, null],
    slateStash: [starterSlate],

    currencies,
    crests: {
      crest_ember: 0,
      crest_rime: 0,
      crest_tempest: 0,
      crest_void: 0,
    },
    gold: 250,
    salvageDust: 0,

    unlockedCampaignIndex: 0,
    highestAtlasTier: 0,
    atlasPointsTotal: 1,
    allocatedAtlasNodes: [],
    waystones: [generateWaystone(1, 'normal')],
    activeRun: buildCampaignRun(CAMPAIGN_ZONES[0]),
    pinnacleKills: 0,
    totalKills: 0,

    lootFilter: {
      autoSalvageNormal: true,
      autoSalvageMagic: false,
      autoSalvageLowRare: false,
      alwaysKeepExalted: true,
      alwaysKeepUniques: true,
      soundOnRareDrop: true,
    },
    recentDrops: [
      {
        id: nextUid('drp'),
        timestamp: Date.now(),
        text: `Entered ${CAMPAIGN_ZONES[0].name}`,
        rarity: 'waystone',
      },
    ],

    speedMultiplier: 1,
    paused: false,
    muted: false,
  };
}

export function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.origin || !parsed.skillProgress) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistState(state: GameState) {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function getAvailablePassivePoints(state: GameState): number {
  // Start with 2 free passive points at Lv 1 + 1 point per level up + 1 per Act unlocked!
  const totalEarned = 3 + (state.level - 1) + state.unlockedCampaignIndex;
  return Math.max(0, totalEarned - state.allocatedPassives.length);
}
