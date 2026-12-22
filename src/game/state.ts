import { ACTIVE_SKILL_LIST, SUPPORT_GEM_LIST } from './data/skills';
import { ORIGINS } from './data/passiveWeb';
import {
  generateDivinitySlate,
  generateDroppedItem,
  generatePassiveJewel,
  nextUid,
} from './data/items';
import { buildCampaignRun, buildHideoutRun, buildTownRun, CAMPAIGN_TOWNS, CAMPAIGN_ZONES } from './data/atlas';
import {
  INVENTORY_COLS,
  INVENTORY_ROWS,
  normalizeGridItems,
  STASH_COLS,
  STASH_ROWS,
} from './inventoryGrid';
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
    inventory: normalizeGridItems([generateDroppedItem(4, 120)], INVENTORY_COLS, INVENTORY_ROWS, false),
    stash: [],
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
    campaignCompleted: false,
    completedActBosses: [],
    completedAtlasMaps: [],
    bonusCompletedAtlasMaps: [],
    highestAtlasTier: 0,
    atlasPointsTotal: 0,
    allocatedAtlasNodes: [],
    waystones: [],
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
        text: `Entered Act 1-1: ${CAMPAIGN_ZONES[0].name}`,
        rarity: 'waystone',
      },
    ],

    movementMode: 'wasd',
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
    if (!parsed.movementMode) parsed.movementMode = 'wasd';
    if (typeof parsed.campaignCompleted !== 'boolean') parsed.campaignCompleted = false;
    if (!Array.isArray(parsed.completedActBosses)) parsed.completedActBosses = [];
    if (!Array.isArray(parsed.completedAtlasMaps)) parsed.completedAtlasMaps = [];
    if (!Array.isArray(parsed.bonusCompletedAtlasMaps)) parsed.bonusCompletedAtlasMaps = [];
    if (!Array.isArray(parsed.stash)) parsed.stash = [];
    parsed.inventory = normalizeGridItems(parsed.inventory || [], INVENTORY_COLS, INVENTORY_ROWS, false);
    parsed.stash = normalizeGridItems(parsed.stash || [], STASH_COLS, STASH_ROWS, true);
    if (parsed.unlockedCampaignIndex >= CAMPAIGN_ZONES.length) {
      parsed.unlockedCampaignIndex = CAMPAIGN_ZONES.length - 1;
    }
    if (parsed.activeRun?.isHideout) {
      parsed.activeRun = buildHideoutRun();
    } else if (parsed.activeRun?.isTown) {
      const townDef = CAMPAIGN_TOWNS.find((t) => t.id === parsed.activeRun.zoneId || t.act === parsed.activeRun.townAct);
      parsed.activeRun = buildTownRun(townDef ? townDef.act : 1);
    } else if (parsed.activeRun?.mode === 'campaign') {
      const zoneDef = CAMPAIGN_ZONES.find((z) => z.id === parsed.activeRun.zoneId);
      if (!zoneDef) {
        parsed.activeRun = buildCampaignRun(CAMPAIGN_ZONES[Math.min(parsed.unlockedCampaignIndex, CAMPAIGN_ZONES.length - 1)]);
      } else {
        parsed.activeRun.bossVariant = zoneDef.bossVariant;
        parsed.activeRun.bossTitle = zoneDef.bossTitle;
      }
    } else if (parsed.activeRun?.mode === 'pinnacle') {
      parsed.activeRun.bossVariant = 'pinnacle_sovereign';
      parsed.activeRun.bossTitle = 'Undying Monarch of the Reliquary';
    }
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
  // 2 free points at Lv 1 + 1 point per level up + 1 point per Act Boss slain (+1 bonus for finishing Act 4)
  const actBonus = (state.completedActBosses?.length || 0) + (state.campaignCompleted ? 1 : 0);
  const totalEarned = 3 + (state.level - 1) + actBonus;
  return Math.max(0, totalEarned - state.allocatedPassives.length);
}
