import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Keyboard,
  LogOut,
  MousePointer2,
  Play,
  RotateCcw,
  Settings,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ATLAS_MAPS,
  buildCampaignRun,
  buildHideoutRun,
  buildPinnacleRun,
  buildTownRun,
  buildWaystoneRun,
  CAMPAIGN_ZONES,
  doesMapMeetBonusObjective,
  generateMapItemForDef,
  generateWaystone,
  rollWaystoneWithOrb,
  sumAtlasEffects,
} from './game/data/atlas';
import {
  ARCANIST_VENDOR_OFFERS,
  generateVendorGearStock,
  getVendorBatchSellOffer,
  getVendorSellQuote,
  VendorGearOffer,
} from './game/data/townVendors';
import {
  INVENTORY_COLS,
  INVENTORY_ROWS,
  normalizeStashTabNames,
  tryAddItemToGrid,
} from './game/inventoryGrid';
import {
  applyCurrencyToItem,
  generateBossSignatureUnique,
  generateDivinitySlate,
  generateDroppedItem,
  generatePassiveJewel,
  nextUid,
  performEternitySlam,
} from './game/data/items';
import { canAllocatePassive, canRefundPassive, ORIGINS } from './game/data/passiveWeb';
import { ACTIVE_SKILLS } from './game/data/skills';
import { arpgAudio } from './game/engine/audio';
import { compileBuild } from './game/engine/buildCompiler';
import { ArpgCombatEngine, CombatEvents } from './game/engine/combatEngine';
import {
  createInitialGameState,
  getAvailablePassivePoints,
  loadSavedState,
  persistState,
  normalizeSkillProgress,
  SAVE_STORAGE_KEY,
  skillXpRequired,
  xpRequiredForLevel,
} from './game/state';
import {
  ActiveRunTarget,
  CombatHudSnapshot,
  CrestId,
  CurrencyId,
  DropLogEntry,
  GameState,
  LootFilterConfig,
  MovementMode,
  OriginId,
  SkillId,
  SupportGemId,
} from './game/types';
import type { User } from 'firebase/auth';
import { CoopSocketClient, detectCoopTransport, fetchLiveServerRooms } from './game/coopClient';
import { CoopChatMessage, CoopPartyListing, CoopRoomSnapshot } from './game/coopTypes';
import {
  closeHostedParty,
  fetchPublicParties,
  loadExileFromCloud,
  registerPublicParty,
  saveExileToCloud,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  updateHostedParty,
} from './game/firebase';
import { ArenaCanvas, DrawerPanelId } from './components/ArenaCanvas';
import { AtlasPanel } from './components/AtlasPanel';
import { CoopPanel } from './components/CoopPanel';
import { ForgeSanctumPanel } from './components/ForgeSanctumPanel';
import { GearSlatesPanel, InventoryBundle } from './components/GearSlatesPanel';
import { OriginSelect } from './components/OriginSelect';
import { PassiveWebPanel } from './components/PassiveWebPanel';
import { SkillsPanel } from './components/SkillsPanel';
import { TownModal, TownModalMode } from './components/TownModal';

const CURRENCY_WEIGHTS: { id: CurrencyId; weight: number }[] = [
  { id: 'transmute', weight: 22 },
  { id: 'alteration', weight: 22 },
  { id: 'alchemy', weight: 16 },
  { id: 'chaos', weight: 15 },
  { id: 'upgrade_glyph', weight: 14 },
  { id: 'annul', weight: 7 },
  { id: 'exalted', weight: 6 },
  { id: 'unmaking', weight: 6 },
  { id: 'divine', weight: 4 },
  { id: 'fracture', weight: 4 },
  { id: 'corruption', weight: 5 },
];

function pickWeightedCurrency(): CurrencyId {
  const total = CURRENCY_WEIGHTS.reduce((s, c) => s + c.weight, 0);
  let r = Math.random() * total;
  for (const c of CURRENCY_WEIGHTS) {
    r -= c.weight;
    if (r <= 0) return c.id;
  }
  return 'chaos';
}

export default function App() {
  const [state, setState] = useState<GameState>(() => loadSavedState() || createInitialGameState('vanguard', false));
  const [activeDrawer, setActiveDrawer] = useState<DrawerPanelId>(null);
  const [escapeMenuOpen, setEscapeMenuOpen] = useState(false);
  const [escapeView, setEscapeView] = useState<'main' | 'settings'>('main');
  const [focusedForgeItemId, setFocusedForgeItemId] = useState<string | null>(null);
  const [lastCraftMessage, setLastCraftMessage] = useState<string>('');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveNotice, setSaveNotice] = useState('');
  const [townReturnRun, setTownReturnRun] = useState<ActiveRunTarget | null>(null);
  const townReturnRunRef = useRef<ActiveRunTarget | null>(null);
  townReturnRunRef.current = townReturnRun;
  const [activeTownModal, setActiveTownModal] = useState<TownModalMode | null>(null);
  const [atlasInitialTab, setAtlasInitialTab] = useState<'campaign' | 'atlas'>('campaign');
  const [vendorStockByAct, setVendorStockByAct] = useState<
    Record<number, { level: number; offers: VendorGearOffer[] }>
  >({});

  // Firebase Auth, Cloud Save & Real-Time Online Co-op State
  const [user, setUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<string>('');
  const [coopConnection, setCoopConnection] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [coopRoom, setCoopRoom] = useState<CoopRoomSnapshot | null>(null);
  const [localClientId, setLocalClientId] = useState<string | null>(null);
  const [coopError, setCoopError] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<CoopChatMessage[]>([]);
  const [publicParties, setPublicParties] = useState<CoopPartyListing[]>([]);
  const [loadingParties, setLoadingParties] = useState(false);

  const engineRef = useRef<ArpgCombatEngine | null>(null);
  const coopClientRef = useRef<CoopSocketClient | null>(null);
  const coopRoomRef = useRef<CoopRoomSnapshot | null>(null);
  coopRoomRef.current = coopRoom;
  const localClientIdRef = useRef<string | null>(null);
  localClientIdRef.current = localClientId;
  const userRef = useRef<User | null>(null);
  userRef.current = user;
  const hostedPartyDocIdRef = useRef<string | null>(null);
  const lastPartySyncKeyRef = useRef<string>('');
  const pendingInviteCodeRef = useRef<string | null>(
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('party')?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || null
      : null
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  const build = useMemo(() => compileBuild(state), [state]);
  const buildRef = useRef(build);
  buildRef.current = build;

  const [hud, setHud] = useState<CombatHudSnapshot>(() => ({
    hp: build.maxLife,
    maxHp: build.maxLife,
    ward: build.maxWard,
    maxWard: build.maxWard,
    mana: build.maxMana,
    maxMana: build.maxMana,
    killsInZone: 0,
    killsToBoss: state.activeRun.killsToBoss,
    bossActive: false,
    bossName: state.activeRun.bossName,
    bossHp: 0,
    bossMaxHp: 1,
    bossPhase: 1,
    activeMonsters: 0,
    liveDps: 0,
    zoneClears: 0,
    deaths: 0,
    exileAction: 'WASD to Move · Left-Click to Attack or Loot',
    dashCdRemaining: 0,
    dashMaxCd: 2.4,
    primaryCdRatio: 0,
    secondaryCdRatio: 0,
    flasks: [
      { id: 'life', key: '1', name: 'Crimson Life Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.0, color: '#DC2626' },
      { id: 'mana', key: '2', name: 'Sapphire Mana Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.5, color: '#2563EB' },
      { id: 'quicksilver', key: '3', name: 'Quicksilver Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#34D399' },
      { id: 'diamond', key: '4', name: 'Diamond Sulphur Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#F59E0B' },
      { id: 'granite', key: '5', name: 'Granite Bastion Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 4.5, color: '#7DD3FC' },
    ],
    groundLootCount: 0,
    autoPilot: false,
    movementMode: state.movementMode || 'wasd',
    portalsRemaining: state.activeRun.portalsRemaining ?? null,
    isTown: Boolean(state.activeRun.isTown),
    isHideout: Boolean(state.activeRun.isHideout),
  }));

  useEffect(() => {
    if (!state.started) return;
    const id = window.setInterval(() => {
      persistState(stateRef.current);
    }, 3000);
    return () => window.clearInterval(id);
  }, [state.started]);

  const availablePassivePoints = useMemo(() => getAvailablePassivePoints(state), [state]);

  const availableSkillPointsTotal = useMemo(() => {
    const primaryProg = state.skillProgress[state.primarySkillId];
    const spent = Object.values(primaryProg.allocatedNodes).reduce((s, r) => s + r, 0);
    const primaryDef = ACTIVE_SKILLS[state.primarySkillId];
    const maxTreePts = primaryDef.tree.reduce((s, n) => s + n.maxRank, 0);
    return Math.max(0, Math.min(maxTreePts, 1 + primaryProg.level) - spent);
  }, [state.skillProgress, state.primarySkillId]);

  const combatEvents = useMemo<CombatEvents>(
    () => ({
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMonsterKilled: ({ isRare, isMagic, isBoss, xp, x, y }) => {
        setState((prev) => {
          const atlasFx = sumAtlasEffects(prev.allocatedAtlasNodes);
          const partyLootBonus = coopRoomRef.current?.partyLootBonusPct || 0;
          const iiqTotal = prev.activeRun.iiq + buildRef.current.itemQuantity + partyLootBonus;
          const iirTotal = prev.activeRun.iir + buildRef.current.itemRarity + partyLootBonus;
          const iiqMult = 1 + iiqTotal / 100;

          let level = prev.level;
          let curXp = prev.xp + Math.round(xp * (1 + atlasFx.xpBonusPct / 100));
          let xpToNext = prev.xpToNext;
          let leveledUp = false;
          while (curXp >= xpToNext) {
            curXp -= xpToNext;
            level += 1;
            xpToNext = xpRequiredForLevel(level);
            leveledUp = true;
          }
          if (leveledUp) arpgAudio.playLevelUp();

          const nextSkillProgress = { ...prev.skillProgress };
          for (const sid of [prev.primarySkillId, prev.secondarySkillId] as SkillId[]) {
            const sp = { ...nextSkillProgress[sid] };
            sp.xp += Math.round(xp * (sid === prev.primarySkillId ? 0.95 : 0.65));
            while (sp.xp >= skillXpRequired(sp.level)) {
              sp.xp -= skillXpRequired(sp.level);
              sp.level += 1;
            }
            nextSkillProgress[sid] = sp;
          }

          let gold = prev.gold + Math.round((isBoss ? 85 : isRare ? 24 : isMagic ? 10 : 4) * iiqMult);
          const currencies = { ...prev.currencies };
          const crests = { ...prev.crests };
          let inventory = [...prev.inventory];
          const slateStash = [...prev.slateStash];
          const jewelStash = [...prev.jewelStash];
          const waystones = [...prev.waystones];
          const newDrops: DropLogEntry[] = [];

          const pushDrop = (text: string, rarity: DropLogEntry['rarity']) => {
            newDrops.unshift({ id: nextUid('dl'), timestamp: Date.now(), text, rarity });
          };

          const currChance = Math.min(
            0.95,
            (isBoss ? 1.0 : isRare ? 0.58 : isMagic ? 0.22 : 0.085) *
              (1 + atlasFx.currencyDropPct / 100) *
              Math.min(2.4, iiqMult)
          );
          if (Math.random() < currChance) {
            const count = isBoss ? (Math.random() * 100 < atlasFx.bossDoubleDropPct ? 4 : 2) : 1;
            for (let c = 0; c < count; c++) {
              const cid = pickWeightedCurrency();
              currencies[cid] = (currencies[cid] || 0) + 1;
              if (c === 0) {
                engineRef.current?.spawnLootVisual(x, y, `${cid.toUpperCase()} ORB`, 'currency');
                if (isBoss || isRare) pushDrop(`${cid} Orb`, 'currency');
              }
            }
          }

          const itemChance = isBoss ? 1.0 : isRare ? 0.65 : isMagic ? 0.2 : 0.065;
          if (Math.random() < itemChance) {
            // Act Boss Signature Unique Drop (guaranteed first clear of that Act Boss, 65% on repeat farms!)
            if (isBoss && prev.activeRun.bossVariant && prev.activeRun.bossVariant !== 'pinnacle_sovereign') {
              const actZone = CAMPAIGN_ZONES.find((z) => z.id === prev.activeRun.zoneId);
              const isFirstActClear = actZone ? !prev.completedActBosses.includes(actZone.act) : false;
              if (isFirstActClear || Math.random() < 0.65) {
                const sigUnique = generateBossSignatureUnique(
                  prev.activeRun.bossVariant,
                  prev.activeRun.areaLevel,
                  atlasFx.uniqueLpChancePct + 55
                );
                if (sigUnique) {
                  const placedSig = tryAddItemToGrid(inventory, sigUnique, INVENTORY_COLS, INVENTORY_ROWS);
                  if (placedSig) {
                    inventory = placedSig;
                    engineRef.current?.spawnLootVisual(
                      x,
                      y,
                      `${sigUnique.name} (${sigUnique.legendaryPotential ?? 1} LP)`,
                      'unique'
                    );
                    pushDrop(`Act Boss Unique: ${sigUnique.name} (${sigUnique.legendaryPotential ?? 1} LP)`, 'unique');
                  } else {
                    gold += 95;
                    pushDrop(`Inventory Full — Converted ${sigUnique.name} to 95g`, 'unique');
                  }
                }
              }
            }

            const dropCount =
              isBoss && (prev.activeRun.mode === 'pinnacle' || Math.random() * 100 < atlasFx.bossDoubleDropPct)
                ? 2
                : 1;
            for (let d = 0; d < dropCount; d++) {
              const dropped = generateDroppedItem(
                prev.activeRun.areaLevel,
                iirTotal + (isBoss ? 180 : isRare ? 70 : 0),
                atlasFx.exaltedChancePct + (isBoss ? 40 : 0),
                atlasFx.uniqueLpChancePct + (isBoss ? 45 : 0),
                isBoss && prev.activeRun.mode === 'pinnacle' && d === 0
              );

              const maxAffixTier = dropped.affixes.reduce((mx, a) => Math.max(mx, a.tier), 0);
              const autoSalvage =
                (dropped.rarity === 'normal' && prev.lootFilter.autoSalvageNormal) ||
                (dropped.rarity === 'magic' && prev.lootFilter.autoSalvageMagic) ||
                (dropped.rarity === 'rare' && prev.lootFilter.autoSalvageLowRare && maxAffixTier <= 2);

              if (autoSalvage) {
                gold += dropped.rarity === 'rare' ? 18 : dropped.rarity === 'magic' ? 9 : 4;
              } else {
                const placed = tryAddItemToGrid(inventory, dropped, INVENTORY_COLS, INVENTORY_ROWS);
                if (placed) {
                  inventory = placed;
                  if (dropped.rarity === 'unique') {
                    engineRef.current?.spawnLootVisual(
                      x,
                      y,
                      `${dropped.name} (${dropped.legendaryPotential ?? 0} LP)`,
                      'unique'
                    );
                    pushDrop(`${dropped.name} (${dropped.legendaryPotential ?? 0} LP)`, 'unique');
                  } else if (dropped.rarity === 'exalted') {
                    engineRef.current?.spawnLootVisual(x, y, `EXALTED ${dropped.baseName}`, 'exalted');
                    pushDrop(`Exalted ${dropped.name}`, 'exalted');
                  } else if (dropped.rarity === 'rare') {
                    engineRef.current?.spawnLootVisual(x, y, dropped.name, 'rare');
                    if (isBoss || isRare) pushDrop(dropped.name, 'rare');
                  }
                } else {
                  gold += 14;
                }
              }
            }
          }

          const slateChance = (isBoss ? 0.42 : isRare ? 0.14 : 0.012) * (1 + atlasFx.slateDropPct / 100);
          if (Math.random() < slateChance && slateStash.length < 24) {
            const sl = generateDivinitySlate(prev.activeRun.areaLevel);
            slateStash.unshift(sl);
            engineRef.current?.spawnLootVisual(x, y, `SLATE: ${sl.talentName}`, 'exalted');
            pushDrop(`Divinity Slate: ${sl.talentName}`, 'slate');
          }
          if ((isBoss || (isRare && Math.random() < 0.18)) && jewelStash.length < 20) {
            const jw = generatePassiveJewel(prev.activeRun.areaLevel);
            jewelStash.unshift(jw);
            pushDrop(`Passive Jewel: ${jw.name}`, 'rare');
          }

          // Path of Exile Map Drops (unlocked only after Campaign completion or inside Atlas Maps)
          const canDropMaps = prev.campaignCompleted || prev.activeRun.mode === 'atlas';
          if (canDropMaps && waystones.length < 28) {
            const baseMapChance = isBoss
              ? 1.0
              : prev.activeRun.mode === 'atlas'
                ? isRare
                  ? 0.16
                  : isMagic
                    ? 0.045
                    : 0.012
                : 0;
            const mapChance = Math.min(1.0, baseMapChance * (1 + atlasFx.waystoneSustainPct / 150));
            if (mapChance > 0 && Math.random() < mapChance) {
              const curTier = prev.activeRun.waystone?.tier || 1;
              const atlasTierBonusPct = prev.bonusCompletedAtlasMaps.length * 6 + atlasFx.waystoneSustainPct;
              const guaranteedUp = Math.floor(atlasTierBonusPct / 100);
              const rollUp = Math.random() * 100 < atlasTierBonusPct % 100 ? 1 : 0;
              const maxAllowedTier = isBoss ? curTier + 2 : isRare || isMagic ? curTier + 1 : curTier;
              const dropTier = Math.max(1, Math.min(16, Math.min(maxAllowedTier, curTier + guaranteedUp + rollUp)));

              // PoE Connected Map Drop Pool: favor maps connected to current Atlas node + already completed maps
              let preferredIds: string[] = [];
              if (prev.activeRun.waystone?.mapId) {
                const curDef = ATLAS_MAPS.find((m) => m.id === prev.activeRun.waystone?.mapId);
                if (curDef) {
                  preferredIds = [...curDef.connectedTo, ...prev.completedAtlasMaps];
                }
              } else {
                preferredIds = [ATLAS_MAPS[0].id, ...prev.completedAtlasMaps];
              }

              const mapRarity =
                isBoss && Math.random() < 0.3 ? 'rare' : Math.random() < 0.25 ? 'magic' : 'normal';
              const ws = generateWaystone(dropTier, mapRarity, preferredIds);
              waystones.unshift(ws);
              engineRef.current?.spawnLootVisual(x, y, `T${ws.tier} ${ws.name.toUpperCase()} MAP`, 'rare');
              pushDrop(`T${ws.tier} ${ws.name} Map`, 'waystone');
            }
          }

          // Pinnacle Crest Fragments drop from Red Map Bosses (T11-T16)
          if (isBoss && prev.activeRun.mode === 'atlas' && (prev.activeRun.waystone?.tier || 0) >= 11) {
            const crestChance = Math.min(0.95, 0.42 * (1 + atlasFx.crestDropPct / 100));
            if (Math.random() < crestChance) {
              const crestIds: CrestId[] = ['crest_ember', 'crest_rime', 'crest_tempest', 'crest_void'];
              const picked = crestIds[Math.floor(Math.random() * crestIds.length)];
              crests[picked] += 1;
              engineRef.current?.spawnLootVisual(x, y, 'PINNACLE CREST', 'unique');
              pushDrop(`Dropped ${picked.replace('crest_', '').toUpperCase()} Crest`, 'boss');
            }
          }

          return {
            ...prev,
            level,
            xp: curXp,
            xpToNext,
            skillProgress: nextSkillProgress,
            gold,
            currencies,
            crests,
            inventory,
            slateStash,
            jewelStash,
            waystones,
            totalKills: prev.totalKills + 1,
            recentDrops: [...newDrops, ...prev.recentDrops].slice(0, 12),
          };
        });
      },
      onZoneCleared: (run: ActiveRunTarget) => {
        setState((prev) => {
          let unlockedCampaignIndex = prev.unlockedCampaignIndex;
          let campaignCompleted = prev.campaignCompleted;
          const completedActBosses = [...prev.completedActBosses];
          const completedAtlasMaps = [...prev.completedAtlasMaps];
          const bonusCompletedAtlasMaps = [...prev.bonusCompletedAtlasMaps];
          let highestAtlasTier = prev.highestAtlasTier;
          let atlasPointsTotal = prev.atlasPointsTotal;
          let pinnacleKills = prev.pinnacleKills;
          const waystones = [...prev.waystones];
          const recentDrops = [...prev.recentDrops];

          if (run.mode === 'campaign') {
            const idx = CAMPAIGN_ZONES.findIndex((z) => z.id === run.zoneId);
            const clearedZone = idx >= 0 ? CAMPAIGN_ZONES[idx] : null;

            if (clearedZone?.isActBoss && !completedActBosses.includes(clearedZone.act)) {
              completedActBosses.push(clearedZone.act);
              recentDrops.unshift({
                id: nextUid('actb'),
                timestamp: Date.now(),
                text: `Act ${clearedZone.act} Boss Defeated: ${clearedZone.bossName}! (+1 Passive Point)`,
                rarity: 'boss',
              });
            }

            if (idx >= unlockedCampaignIndex && unlockedCampaignIndex < CAMPAIGN_ZONES.length - 1) {
              unlockedCampaignIndex = idx + 1;
              const nextZ = CAMPAIGN_ZONES[unlockedCampaignIndex];
              recentDrops.unshift({
                id: nextUid('clr'),
                timestamp: Date.now(),
                text: `Unlocked Act ${nextZ.act}-${nextZ.zoneNumber}: ${nextZ.name} — Step into Portal!`,
                rarity: 'boss',
              });
            }

            if (idx === CAMPAIGN_ZONES.length - 1 && !campaignCompleted) {
              campaignCompleted = true;
              highestAtlasTier = Math.max(1, highestAtlasTier);
              waystones.unshift(
                generateMapItemForDef(ATLAS_MAPS[0], 'magic'),
                generateMapItemForDef(ATLAS_MAPS[0], 'normal'),
                generateMapItemForDef(ATLAS_MAPS[0], 'normal')
              );
              recentDrops.unshift({
                id: nextUid('atl'),
                timestamp: Date.now(),
                text: 'CAMPAIGN COMPLETE! Unlocked PoE Atlas of Worlds, Map Device & 3 Starter T1 Maps!',
                rarity: 'unique',
              });
            }
          } else if (run.mode === 'atlas' && run.waystone) {
            const mapId = run.waystone.mapId;
            if (!completedAtlasMaps.includes(mapId)) {
              completedAtlasMaps.push(mapId);
            }
            if (run.waystone.tier > highestAtlasTier) {
              highestAtlasTier = run.waystone.tier;
            }
            if (doesMapMeetBonusObjective(run.waystone) && !bonusCompletedAtlasMaps.includes(mapId)) {
              bonusCompletedAtlasMaps.push(mapId);
              atlasPointsTotal += 1;
              recentDrops.unshift({
                id: nextUid('atb'),
                timestamp: Date.now(),
                text: `Atlas Bonus Objective Complete: T${run.waystone.tier} ${run.waystone.name} (+1 Atlas Point & +6% +1 Tier Map Drops)!`,
                rarity: 'unique',
              });
            } else {
              recentDrops.unshift({
                id: nextUid('atc'),
                timestamp: Date.now(),
                text: `Map Boss Defeated: T${run.waystone.tier} ${run.waystone.name}`,
                rarity: 'waystone',
              });
            }
          } else if (run.mode === 'pinnacle') {
            pinnacleKills += 1;
            atlasPointsTotal += 2;
            recentDrops.unshift({
              id: nextUid('pin'),
              timestamp: Date.now(),
              text: 'THE ASHEN SOVEREIGN HAS FALLEN! (+2 Atlas Passive Points)',
              rarity: 'legendary',
            });
          }

          return {
            ...prev,
            unlockedCampaignIndex,
            campaignCompleted,
            completedActBosses,
            completedAtlasMaps,
            bonusCompletedAtlasMaps,
            highestAtlasTier,
            atlasPointsTotal,
            pinnacleKills,
            waystones,
            recentDrops: recentDrops.slice(0, 12),
          };
        });
      },
      onInteractableOpened: ({ kind, label, x, y }) => {
        if (kind === 'town_waypoint') {
          setActiveTownModal(null);
          setAtlasInitialTab('campaign');
          setActiveDrawer('atlas');
          return;
        }
        if (kind === 'town_map_device') {
          setActiveTownModal(null);
          setAtlasInitialTab('atlas');
          setActiveDrawer('atlas');
          return;
        }
        if (kind === 'town_stash') {
          if (stateRef.current.activeRun.isTown) {
            setActiveDrawer(null);
            setActiveTownModal('stash');
          }
          return;
        }
        if (kind === 'town_vendor_gear') {
          if (stateRef.current.activeRun.isTown) {
            setActiveDrawer(null);
            setActiveTownModal('vendor_gear');
          }
          return;
        }
        if (kind === 'town_vendor_gems') {
          if (stateRef.current.activeRun.isTown) {
            setActiveDrawer(null);
            setActiveTownModal('vendor_gems');
          }
          return;
        }
        if (kind === 'town_forge') {
          if (stateRef.current.activeRun.isTown) {
            setActiveTownModal(null);
            setActiveDrawer('forge');
          }
          return;
        }
        if (kind === 'town_noticeboard') {
          setActiveTownModal(null);
          setActiveDrawer('coop');
          return;
        }

        setState((prev) => {
          const currencies = { ...prev.currencies };
          let inventory = [...prev.inventory];
          const recentDrops = [...prev.recentDrops];
          let gold = prev.gold;

          if (kind === 'chest') {
            gold += 95;
            for (let c = 0; c < 2; c++) {
              const cid = pickWeightedCurrency();
              currencies[cid] = (currencies[cid] || 0) + 1;
              if (c === 0) engineRef.current?.spawnLootVisual(x, y, `${cid.toUpperCase()} ORB`, 'currency');
            }
            const dropped = generateDroppedItem(
              prev.activeRun.areaLevel + 1,
              prev.activeRun.iir + buildRef.current.itemRarity + 140,
              30,
              25,
              false
            );
            const placed = tryAddItemToGrid(inventory, dropped, INVENTORY_COLS, INVENTORY_ROWS);
            if (placed) {
              inventory = placed;
              const tier = dropped.rarity === 'unique' ? 'unique' : dropped.rarity === 'exalted' ? 'exalted' : 'rare';
              engineRef.current?.spawnLootVisual(x, y, dropped.name, tier);
              recentDrops.unshift({
                id: nextUid('ch'),
                timestamp: Date.now(),
                text: `${label}: ${dropped.name}`,
                rarity: tier,
              });
            } else {
              gold += 35;
              recentDrops.unshift({
                id: nextUid('chf'),
                timestamp: Date.now(),
                text: `${label}: Inventory full (+35g)`,
                rarity: 'rare',
              });
            }
          } else {
            recentDrops.unshift({
              id: nextUid('shr'),
              timestamp: Date.now(),
              text: `Activated ${label}`,
              rarity: 'waystone',
            });
          }

          return {
            ...prev,
            gold,
            currencies,
            inventory,
            recentDrops: recentDrops.slice(0, 12),
          };
        });
      },
      onEnterPortal: (run: ActiveRunTarget) => {
        arpgAudio.playLevelUp();
        const activeCoop = coopRoomRef.current;
        const isCoopHost = !activeCoop || activeCoop.hostClientId === localClientIdRef.current;

        // Return Portal inside an Act Town or Exile Hideout
        if (run.isTown && townReturnRunRef.current) {
          if (!isCoopHost) return;
          const backRun = townReturnRunRef.current;
          setTownReturnRun(null);
          setActiveTownModal(null);
          setActiveDrawer(null);
          if (activeCoop) {
            coopClientRef.current?.changeZone(backRun);
          } else {
            setState((prev) => ({ ...prev, activeRun: backRun }));
          }
          return;
        }

        if (run.mode === 'campaign' && run.nextZoneId) {
          const nextZone = CAMPAIGN_ZONES.find((z) => z.id === run.nextZoneId);
          if (nextZone) {
            if (!isCoopHost) return; // Wait for Party Leader to transition the party
            setTownReturnRun(null);
            setActiveTownModal(null);
            const nextRun = buildCampaignRun(nextZone);
            if (activeCoop) {
              coopClientRef.current?.changeZone(nextRun);
            } else {
              setState((prev) => ({ ...prev, activeRun: nextRun }));
            }
            return;
          }
        }
        // Campaign Finale or completed Atlas/Pinnacle map portal -> return safely to Ashen Hideout & open Map Device
        const hideoutRun = buildHideoutRun();
        setTownReturnRun(null);
        setActiveTownModal(null);
        if (activeCoop && isCoopHost) {
          coopClientRef.current?.changeZone(hideoutRun);
        } else if (!activeCoop) {
          setState((prev) => ({ ...prev, activeRun: hideoutRun }));
        }
        setAtlasInitialTab('atlas');
        setActiveDrawer('atlas');
      },
      onMapPortalsExhausted: (run: ActiveRunTarget) => {
        const hideoutRun = buildHideoutRun();
        setTownReturnRun(null);
        setActiveTownModal(null);
        setState((prev) => ({
          ...prev,
          activeRun: hideoutRun,
          recentDrops: [
            {
              id: nextUid('fail'),
              timestamp: Date.now(),
              text: `Map Failed (0/6 Portals): ${run.name} — Returned to Ashen Hideout`,
              rarity: 'boss' as const,
            },
            ...prev.recentDrops,
          ].slice(0, 12),
        }));
        setAtlasInitialTab('atlas');
        setActiveDrawer('atlas');
      },
    }),
    []
  );

  const handleToggleDrawer = useCallback((panel: Exclude<DrawerPanelId, null>) => {
    if (panel === 'forge' && !stateRef.current.activeRun.isTown) return;
    setActiveTownModal(null);
    setActiveDrawer((cur) => (cur === panel ? null : panel));
  }, []);

  const handleCloseDrawer = useCallback(() => setActiveDrawer(null), []);

  const handleEscapeKey = useCallback(() => {
    if (saveModalOpen) {
      setSaveModalOpen(false);
      return;
    }
    if (activeTownModal) {
      setActiveTownModal(null);
      return;
    }
    if (escapeMenuOpen) {
      if (escapeView === 'settings') {
        setEscapeView('main');
      } else {
        setEscapeMenuOpen(false);
      }
      return;
    }
    if (activeDrawer) {
      setActiveDrawer(null);
      return;
    }
    setEscapeView('main');
    setEscapeMenuOpen(true);
  }, [activeDrawer, activeTownModal, escapeMenuOpen, escapeView, saveModalOpen]);

  const handleOpenEscapeMenu = useCallback(() => {
    setActiveTownModal(null);
    setActiveDrawer(null);
    setEscapeView('main');
    setEscapeMenuOpen(true);
  }, []);

  const handleSetMovementMode = useCallback((mode: MovementMode) => {
    setState((prev) => {
      const next = { ...prev, movementMode: mode };
      persistState(next);
      return next;
    });
  }, []);

  const handleCloseGame = useCallback(() => {
    persistState(stateRef.current);
    setEscapeMenuOpen(false);
    setEscapeView('main');
    setActiveDrawer(null);
    setActiveTownModal(null);
    setSaveModalOpen(false);
    setState((prev) => ({ ...prev, started: false, paused: false }));
  }, []);

  const handleContinueSaved = useCallback(() => {
    const saved = loadSavedState();
    if (saved) {
      setState({ ...saved, started: true, paused: false });
    } else {
      setState((prev) => ({ ...prev, started: true, paused: false }));
    }
  }, []);

  const handleBeginExile = useCallback((origin: OriginId) => {
    const fresh = createInitialGameState(origin, true);
    persistState(fresh);
    setState(fresh);
  }, []);

  const handleSelectPrimary = useCallback((id: SkillId) => {
    setState((prev) => ({
      ...prev,
      primarySkillId: id,
      secondarySkillId: prev.secondarySkillId === id ? prev.primarySkillId : prev.secondarySkillId,
    }));
  }, []);

  const handleSelectSecondary = useCallback((id: SkillId) => {
    setState((prev) => ({
      ...prev,
      secondarySkillId: id,
      primarySkillId: prev.primarySkillId === id ? prev.secondarySkillId : prev.primarySkillId,
    }));
  }, []);

  const handleAllocateSkillNode = useCallback((skillId: SkillId, nodeId: string) => {
    setState((prev) => {
      const def = ACTIVE_SKILLS[skillId];
      const node = def.tree.find((n) => n.id === nodeId);
      if (!node) return prev;
      const prog = prev.skillProgress[skillId];
      const spent = Object.values(prog.allocatedNodes).reduce((s, r) => s + r, 0);
      const maxTreePts = def.tree.reduce((s, n) => s + n.maxRank, 0);
      const maxPts = Math.min(maxTreePts, 1 + prog.level);
      const curRank = prog.allocatedNodes[nodeId] || 0;
      if (spent >= maxPts || curRank >= node.maxRank) return prev;
      if (!node.isStart && !node.connections.some((c) => (prog.allocatedNodes[c] || 0) > 0)) return prev;

      arpgAudio.playForge(node.isKeystone);
      return {
        ...prev,
        skillProgress: {
          ...prev.skillProgress,
          [skillId]: {
            ...prog,
            allocatedNodes: { ...prog.allocatedNodes, [nodeId]: curRank + 1 },
          },
        },
      };
    });
  }, []);

  const handleResetSkillTree = useCallback((skillId: SkillId) => {
    setState((prev) => {
      const def = ACTIVE_SKILLS[skillId];
      const root = def.tree.find((n) => n.isStart) || def.tree[0];
      return {
        ...prev,
        skillProgress: {
          ...prev.skillProgress,
          [skillId]: {
            ...prev.skillProgress[skillId],
            allocatedNodes: { [root.id]: 1 },
          },
        },
      };
    });
  }, []);

  const handleSetSupportGem = useCallback((skillId: SkillId, slotIndex: number, gemId: SupportGemId | null) => {
    setState((prev) => {
      const prog = prev.skillProgress[skillId];
      const nextSupports = [...prog.supports];
      nextSupports[slotIndex] = gemId;
      arpgAudio.playForge(false);
      return {
        ...prev,
        skillProgress: {
          ...prev.skillProgress,
          [skillId]: { ...prog, supports: nextSupports },
        },
      };
    });
  }, []);

  const handleAllocatePassive = useCallback((nodeId: string) => {
    setState((prev) => {
      if (getAvailablePassivePoints(prev) <= 0) return prev;
      if (!canAllocatePassive(nodeId, prev.allocatedPassives)) return prev;
      arpgAudio.playForge(false);
      return {
        ...prev,
        allocatedPassives: [...prev.allocatedPassives, nodeId],
      };
    });
  }, []);

  const handleRefundPassive = useCallback((nodeId: string) => {
    setState((prev) => {
      const startId = ORIGINS[prev.origin].startNodeId;
      if (!canRefundPassive(nodeId, prev.allocatedPassives, startId)) return prev;
      const useOrb = prev.currencies.unmaking > 0;
      if (!useOrb && prev.gold < 50) return prev;

      const nextJewels = { ...prev.socketedJewels };
      const nextStash = [...prev.jewelStash];
      if (nextJewels[nodeId]) {
        nextStash.unshift(nextJewels[nodeId]);
        delete nextJewels[nodeId];
      }

      return {
        ...prev,
        allocatedPassives: prev.allocatedPassives.filter((id) => id !== nodeId),
        socketedJewels: nextJewels,
        jewelStash: nextStash,
        currencies: useOrb ? { ...prev.currencies, unmaking: prev.currencies.unmaking - 1 } : prev.currencies,
        gold: useOrb ? prev.gold : prev.gold - 50,
      };
    });
  }, []);

  const handleSocketJewel = useCallback((nodeId: string, jewelId: string | null) => {
    setState((prev) => {
      const nextSocketed = { ...prev.socketedJewels };
      let nextStash = [...prev.jewelStash];

      if (nextSocketed[nodeId]) {
        nextStash.unshift(nextSocketed[nodeId]);
        delete nextSocketed[nodeId];
      }
      if (jewelId) {
        const picked = nextStash.find((j) => j.id === jewelId);
        if (picked) {
          nextSocketed[nodeId] = picked;
          nextStash = nextStash.filter((j) => j.id !== jewelId);
        }
      }
      arpgAudio.playForge(false);
      return { ...prev, socketedJewels: nextSocketed, jewelStash: nextStash };
    });
  }, []);

  const handleRenameStashTab = useCallback((tabIndex: number, rawName: string) => {
    setState((prev) => {
      const nextNames = normalizeStashTabNames(prev.stashTabNames);
      if (tabIndex < 0 || tabIndex >= nextNames.length) return prev;
      const trimmed = rawName.trim().slice(0, 20);
      nextNames[tabIndex] = trimmed.length > 0 ? trimmed : String(tabIndex + 1);
      return { ...prev, stashTabNames: nextNames };
    });
  }, []);

  const handleUpdateGearBundle = useCallback(
    (updater: (cur: InventoryBundle) => InventoryBundle) => {
      setState((prev) => {
        const next = updater({
          equipment: prev.equipment,
          inventory: prev.inventory,
          stash: prev.stash,
        });
        return {
          ...prev,
          equipment: next.equipment,
          inventory: next.inventory,
          stash: next.stash,
        };
      });
    },
    []
  );

  const handleSalvageItem = useCallback((itemId: string) => {
    setState((prev) => {
      const item = prev.inventory.find((i) => i.id === itemId);
      if (!item) return prev;
      const goldGain = item.rarity === 'unique' ? 85 : item.rarity === 'exalted' ? 55 : item.rarity === 'rare' ? 24 : 10;
      const nextCurrencies = { ...prev.currencies };
      if (item.rarity === 'rare' || item.rarity === 'exalted') nextCurrencies.chaos += 1;
      else if (item.rarity === 'magic') nextCurrencies.alteration += 1;
      return {
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        gold: prev.gold + goldGain,
        currencies: nextCurrencies,
      };
    });
  }, []);

  const handleSalvageFiltered = useCallback(() => {
    setState((prev) => {
      const kept = [];
      let goldGain = 0;
      let chaosGain = 0;
      let altGain = 0;
      for (const it of prev.inventory) {
        if (it.rarity === 'unique' || it.rarity === 'legendary' || it.rarity === 'exalted') {
          kept.push(it);
        } else {
          goldGain += it.rarity === 'rare' ? 22 : 9;
          if (it.rarity === 'rare') chaosGain += 1;
          else altGain += 1;
        }
      }
      return {
        ...prev,
        inventory: kept,
        gold: prev.gold + goldGain,
        currencies: {
          ...prev.currencies,
          chaos: prev.currencies.chaos + chaosGain,
          alteration: prev.currencies.alteration + altGain,
        },
      };
    });
  }, []);

  const handleEquipSlate = useCallback((slotIndex: number, slateId: string | null) => {
    setState((prev) => {
      const nextEquipped = [...prev.equippedSlates];
      let nextStash = [...prev.slateStash];
      const existing = nextEquipped[slotIndex];
      if (existing) {
        nextStash.unshift(existing);
        nextEquipped[slotIndex] = null;
      }
      if (slateId) {
        const picked = nextStash.find((s) => s.id === slateId);
        if (picked) {
          nextEquipped[slotIndex] = picked;
          nextStash = nextStash.filter((s) => s.id !== slateId);
        }
      }
      arpgAudio.playForge(true);
      return { ...prev, equippedSlates: nextEquipped, slateStash: nextStash };
    });
  }, []);

  const handleSalvageSlate = useCallback((slateId: string) => {
    setState((prev) => ({
      ...prev,
      slateStash: prev.slateStash.filter((s) => s.id !== slateId),
      gold: prev.gold + 45,
      currencies: { ...prev.currencies, upgrade_glyph: prev.currencies.upgrade_glyph + 1 },
    }));
  }, []);

  const handleUpdateLootFilter = useCallback((patch: Partial<LootFilterConfig>) => {
    setState((prev) => ({ ...prev, lootFilter: { ...prev.lootFilter, ...patch } }));
  }, []);

  const handleApplyCurrency = useCallback((itemId: string, currency: CurrencyId) => {
    setState((prev) => {
      if ((prev.currencies[currency] || 0) <= 0) {
        setLastCraftMessage(`Not enough ${currency} orbs.`);
        return prev;
      }

      let eqSlot: keyof GameState['equipment'] | null = null;
      for (const [sl, it] of Object.entries(prev.equipment)) {
        if (it?.id === itemId) eqSlot = sl as keyof GameState['equipment'];
      }
      const targetItem = eqSlot ? prev.equipment[eqSlot] : prev.inventory.find((i) => i.id === itemId);
      if (!targetItem) return prev;

      const res = applyCurrencyToItem(targetItem, currency);
      setLastCraftMessage(res.message);
      if (!res.ok || !res.item) return prev;

      arpgAudio.playForge(Boolean(res.criticalForge || currency === 'corruption' || currency === 'fracture'));

      const nextCurrencies = { ...prev.currencies, [currency]: prev.currencies[currency] - 1 };
      if (eqSlot) {
        return {
          ...prev,
          currencies: nextCurrencies,
          equipment: { ...prev.equipment, [eqSlot]: res.item },
        };
      }
      return {
        ...prev,
        currencies: nextCurrencies,
        inventory: prev.inventory.map((i) => (i.id === itemId ? res.item! : i)),
      };
    });
  }, []);

  const handleEternitySlam = useCallback((uniqueId: string, donorId: string) => {
    setState((prev) => {
      let eqSlot: keyof GameState['equipment'] | null = null;
      for (const [sl, it] of Object.entries(prev.equipment)) {
        if (it?.id === uniqueId) eqSlot = sl as keyof GameState['equipment'];
      }
      const uItem = eqSlot ? prev.equipment[eqSlot] : prev.inventory.find((i) => i.id === uniqueId);
      const dItem = prev.inventory.find((i) => i.id === donorId);
      if (!uItem || !dItem) return prev;

      const res = performEternitySlam(uItem, dItem);
      setLastCraftMessage(res.message);
      if (!res.ok || !res.item) return prev;

      arpgAudio.playLevelUp();

      const nextInv = prev.inventory.filter((i) => i.id !== donorId);
      const slamLog: DropLogEntry = {
        id: nextUid('slm'),
        timestamp: Date.now(),
        text: `Forged Legendary ${res.item.name}!`,
        rarity: 'legendary',
      };
      if (eqSlot) {
        return {
          ...prev,
          equipment: { ...prev.equipment, [eqSlot]: res.item },
          inventory: nextInv,
          recentDrops: [slamLog, ...prev.recentDrops].slice(0, 12),
        };
      }
      return {
        ...prev,
        inventory: nextInv.map((i) => (i.id === uniqueId ? res.item! : i)),
        recentDrops: [slamLog, ...prev.recentDrops].slice(0, 12),
      };
    });
  }, []);

  const combatEventsRef = useRef(combatEvents);
  combatEventsRef.current = combatEvents;

  const getPlayerCoopIdentity = useCallback(() => {
    const s = stateRef.current;
    const b = buildRef.current;
    const u = userRef.current;
    return {
      uid: u?.uid || null,
      name: (u?.displayName?.split(' ')[0] || s.exileName || ORIGINS[s.origin].name).slice(0, 24),
      origin: s.origin,
      level: s.level,
      maxHp: b.maxLife,
      maxWard: b.maxWard,
      primarySkillId: s.primarySkillId,
    };
  }, []);

  const attachCoopBridgeToEngine = useCallback(() => {
    const eng = engineRef.current;
    const client = coopClientRef.current;
    if (!eng || !client) return;
    eng.setCoopBridge({
      onLocalState: (st) => {
        client.sendPlayerState({
          ...st,
          level: stateRef.current.level,
        });
      },
      onLocalCast: (cast) => client.sendCast(cast),
      onLocalHit: (hit) => client.sendCombatHit(hit),
      onLocalDied: () => client.sendPlayerDied(),
    });
  }, []);

  const ensureCoopClient = useCallback(() => {
    if (coopClientRef.current) return coopClientRef.current;
    const client = new CoopSocketClient({
      onConnectionChange: (st) => setCoopConnection(st),
      onWelcome: (cid) => {
        localClientIdRef.current = cid;
        setLocalClientId(cid);
      },
      onRoomJoined: (snapshot, history) => {
        setCoopError('');
        setCoopRoom(snapshot);
        setChatMessages(history);
        setState((prev) => ({ ...prev, activeRun: snapshot.run }));
        window.setTimeout(() => {
          attachCoopBridgeToEngine();
          engineRef.current?.applyCoopRoomTick(snapshot, localClientIdRef.current);
        }, 60);

        // Publish public/private party record in Firestore if host & signed in
        const u = userRef.current;
        if (u && u.emailVerified && snapshot.hostClientId === localClientIdRef.current) {
          void registerPublicParty(u, {
            roomCode: snapshot.roomCode,
            name: snapshot.partyName,
            hostName: getPlayerCoopIdentity().name,
            hostOrigin: stateRef.current.origin,
            hostLevel: stateRef.current.level,
            zoneName: snapshot.run.name,
            areaLevel: snapshot.run.areaLevel,
            mode: snapshot.run.mode,
            visibility: snapshot.visibility,
          }).then((docId) => {
            if (docId) hostedPartyDocIdRef.current = docId;
          });
        }
      },
      onRoomError: (msg) => {
        setCoopError(msg);
        if (msg.toLowerCase().includes('closed')) {
          engineRef.current?.setCoopBridge(null);
          setCoopRoom(null);
          setChatMessages([]);
        }
      },
      onRoomTick: (tick) => {
        setCoopRoom((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            members: tick.members,
            monsters: tick.monsters,
            killsInZone: tick.killsInZone,
            killsToBoss: tick.killsToBoss,
            bossActive: tick.bossActive,
            bossHp: tick.bossHp,
            bossMaxHp: tick.bossMaxHp,
            bossPhase: tick.bossPhase,
            exitPortalOpen: tick.exitPortalOpen,
            portalsRemaining: tick.portalsRemaining,
            partyLifeMult: tick.partyLifeMult,
            partyLootBonusPct: tick.partyLootBonusPct,
            hostClientId: tick.hostClientId,
          };
        });
        engineRef.current?.applyCoopRoomTick(tick, localClientIdRef.current);

        // Keep Firestore party member count / zone synced cleanly when changed (host only)
        const u = userRef.current;
        const docId = hostedPartyDocIdRef.current;
        const curRoom = coopRoomRef.current;
        if (u && docId && curRoom && tick.hostClientId === localClientIdRef.current) {
          const syncKey = `${curRoom.run.name}|${tick.members.length}|${stateRef.current.level}`;
          if (syncKey !== lastPartySyncKeyRef.current) {
            lastPartySyncKeyRef.current = syncKey;
            void updateHostedParty(u, docId, {
              zoneName: curRoom.run.name,
              areaLevel: curRoom.run.areaLevel,
              mode: curRoom.run.mode,
              hostLevel: stateRef.current.level,
              memberCount: tick.members.length,
            });
          }
        }
      },
      onZoneChanged: (snapshot) => {
        setCoopRoom(snapshot);
        setState((prev) => ({ ...prev, activeRun: snapshot.run }));
        window.setTimeout(() => {
          attachCoopBridgeToEngine();
          engineRef.current?.applyCoopRoomTick(snapshot, localClientIdRef.current);
        }, 80);
      },
      onRemoteCast: (cast) => {
        engineRef.current?.applyRemoteCast(cast);
      },
      onCombatDamage: (hit) => {
        engineRef.current?.applyCoopDamage(hit, localClientIdRef.current);
      },
      onMonsterKilled: (kill) => {
        engineRef.current?.applyCoopMonsterKilled(kill);
        combatEventsRef.current.onMonsterKilled({
          isRare: kill.isRare,
          isMagic: kill.isMagic,
          isBoss: kill.isBoss,
          xp: kill.xp,
          x: kill.x,
          y: kill.y,
        });
      },
      onZoneCleared: (run) => {
        combatEventsRef.current.onZoneCleared(run);
      },
      onPortalsExhausted: (run) => {
        combatEventsRef.current.onMapPortalsExhausted?.(run);
      },
      onChatMessage: (msg) => {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg].slice(-40);
        });
      },
    });
    coopClientRef.current = client;
    return client;
  }, [attachCoopBridgeToEngine, getPlayerCoopIdentity]);

  // Subscribe to Firebase Auth & debounced periodic cloud exile backup
  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      if (u) {
        setCloudStatus('Connected to Firebase Cloud');
      } else {
        setCloudStatus('');
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!state.started || !user) return;
    const id = window.setInterval(() => {
      void saveExileToCloud(user, stateRef.current).then(() => {
        setCloudStatus(`Auto-synced at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      }).catch(() => {
        // Logged via handleFirestoreError
      });
    }, 45000);
    return () => window.clearInterval(id);
  }, [state.started, user]);

  const [prefillJoinCode, setPrefillJoinCode] = useState<string>('');

  // Auto-join ?party=CODE invite link once exile is started
  useEffect(() => {
    if (!state.started || !pendingInviteCodeRef.current || coopRoom) return;
    const code = pendingInviteCodeRef.current;
    pendingInviteCodeRef.current = null;
    void detectCoopTransport().then((mode) => {
      if (mode === 'firestore' && !userRef.current?.emailVerified) {
        setPrefillJoinCode(code);
        setCoopError(`Party invite ${code} ready — click Join Co-op Instance to sign in with Google and enter.`);
        setActiveDrawer('coop');
        return;
      }
      const client = ensureCoopClient();
      client.joinRoom({ roomCode: code, player: getPlayerCoopIdentity() });
    });
  }, [state.started, coopRoom, ensureCoopClient, getPlayerCoopIdentity]);

  // Clean up WebSocket & hosted Firestore party doc on unmount
  useEffect(() => {
    return () => {
      const u = userRef.current;
      const docId = hostedPartyDocIdRef.current;
      if (u && docId) void closeHostedParty(u, docId);
      coopClientRef.current?.disconnect();
    };
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    try {
      setCloudStatus('Signing in...');
      const u = await signInWithGoogle();
      if (u) {
        setCloudStatus(`Signed in as ${u.displayName || u.email}`);
      }
    } catch (err) {
      setCloudStatus(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    if (userRef.current && hostedPartyDocIdRef.current) {
      await closeHostedParty(userRef.current, hostedPartyDocIdRef.current);
      hostedPartyDocIdRef.current = null;
    }
    await signOutUser();
    setCloudStatus('Signed out');
  }, []);

  const handleSaveCloud = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    try {
      setCloudStatus('Saving exile to Firebase Cloud...');
      await saveExileToCloud(u, stateRef.current);
      setCloudStatus(`Saved Lv ${stateRef.current.level} Exile to Cloud`);
    } catch {
      setCloudStatus('Cloud save failed — check connection.');
    }
  }, []);

  const handleLoadCloud = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    try {
      setCloudStatus('Loading cloud exile...');
      const loaded = await loadExileFromCloud(u);
      if (loaded) {
        const normalized = {
          ...loaded,
          skillProgress: normalizeSkillProgress(loaded.skillProgress),
          started: true,
          paused: false,
        };
        persistState(normalized);
        setState(normalized);
        setCloudStatus(`Loaded Lv ${normalized.level} Exile from Cloud`);
      } else {
        setCloudStatus('No cloud exile found yet — click Save Cloud first.');
      }
    } catch {
      setCloudStatus('Cloud load failed — check connection.');
    }
  }, []);

  const handleRefreshParties = useCallback(async () => {
    setLoadingParties(true);
    try {
      const [liveRooms, firestoreRooms] = await Promise.all([
        fetchLiveServerRooms(),
        fetchPublicParties(userRef.current).catch(() => []),
      ]);
      const byCode = new Map<string, CoopPartyListing>();
      for (const r of firestoreRooms) {
        if (r.roomCode) byCode.set(r.roomCode, r);
      }
      // Prefer live WebSocket server telemetry when both exist
      for (const r of liveRooms) {
        if (r.roomCode) byCode.set(r.roomCode, r);
      }
      setPublicParties(Array.from(byCode.values()));
    } finally {
      setLoadingParties(false);
    }
  }, []);

  const handleCreateParty = useCallback(
    async (partyName: string, visibility: 'public' | 'private') => {
      setCoopError('');
      const mode = await detectCoopTransport();
      if (mode === 'firestore' && !userRef.current?.emailVerified) {
        try {
          setCloudStatus('Signing in for online co-op...');
          const signedIn = await signInWithGoogle();
          if (!signedIn || !signedIn.emailVerified) {
            setCoopError('Google sign-in is required to host online co-op on GitHub Pages.');
            return;
          }
          userRef.current = signedIn;
          setUser(signedIn);
        } catch {
          setCoopError('Sign-in cancelled. Sign in with Google to host online co-op.');
          return;
        }
      }
      const client = ensureCoopClient();
      client.createRoom({
        partyName,
        visibility,
        player: getPlayerCoopIdentity(),
        run: stateRef.current.activeRun,
      });
    },
    [ensureCoopClient, getPlayerCoopIdentity]
  );

  const handleJoinParty = useCallback(
    async (roomCode: string) => {
      setCoopError('');
      const mode = await detectCoopTransport();
      if (mode === 'firestore' && !userRef.current?.emailVerified) {
        try {
          setCloudStatus('Signing in for online co-op...');
          const signedIn = await signInWithGoogle();
          if (!signedIn || !signedIn.emailVerified) {
            setCoopError('Google sign-in is required to join online co-op on GitHub Pages.');
            return;
          }
          userRef.current = signedIn;
          setUser(signedIn);
        } catch {
          setCoopError('Sign-in cancelled. Sign in with Google to join online co-op.');
          return;
        }
      }
      const client = ensureCoopClient();
      client.joinRoom({
        roomCode,
        player: getPlayerCoopIdentity(),
      });
    },
    [ensureCoopClient, getPlayerCoopIdentity]
  );

  const handleLeaveParty = useCallback(() => {
    const u = userRef.current;
    const docId = hostedPartyDocIdRef.current;
    if (u && docId) {
      void closeHostedParty(u, docId);
      hostedPartyDocIdRef.current = null;
    }
    coopClientRef.current?.leaveRoom();
    engineRef.current?.setCoopBridge(null);
    setCoopRoom(null);
    setChatMessages([]);
    setCoopError('');
  }, []);

  const handleSendChat = useCallback((text: string) => {
    coopClientRef.current?.sendChat(text);
  }, []);

  const handleEnterCampaignZone = useCallback((zoneIndex: number) => {
    const zone = CAMPAIGN_ZONES[zoneIndex];
    if (!zone) return;
    const nextRun = buildCampaignRun(zone);
    const activeCoop = coopRoomRef.current;
    if (activeCoop) {
      if (activeCoop.hostClientId !== localClientIdRef.current) {
        setCoopError('Only the Party Leader can change zones in Online Co-op.');
        setActiveDrawer('coop');
        return;
      }
      coopClientRef.current?.changeZone(nextRun);
    } else {
      setState((prev) => ({ ...prev, activeRun: nextRun }));
    }
    setTownReturnRun(null);
    setActiveTownModal(null);
    setActiveDrawer(null);
  }, []);

  const handleEnterTown = useCallback((act: 1 | 2 | 3 | 4, rememberReturn = false) => {
    const curRun = stateRef.current.activeRun;
    const returnTarget = rememberReturn && !curRun.isTown ? curRun : null;
    const townRun = buildTownRun(act, returnTarget);
    const activeCoop = coopRoomRef.current;
    if (activeCoop) {
      if (activeCoop.hostClientId !== localClientIdRef.current) {
        setCoopError('Only the Party Leader can travel to Town in Online Co-op.');
        setActiveDrawer('coop');
        return;
      }
      coopClientRef.current?.changeZone(townRun);
    } else {
      setState((prev) => ({ ...prev, activeRun: townRun }));
    }
    setTownReturnRun(returnTarget);
    setActiveTownModal(null);
    setActiveDrawer(null);
    arpgAudio.playLevelUp();
  }, []);

  const handleEnterHideout = useCallback((rememberReturn = false) => {
    const curRun = stateRef.current.activeRun;
    const returnTarget = rememberReturn && !curRun.isTown ? curRun : null;
    const hideoutRun = buildHideoutRun(returnTarget);
    const activeCoop = coopRoomRef.current;
    if (activeCoop) {
      if (activeCoop.hostClientId !== localClientIdRef.current) {
        setCoopError('Only the Party Leader can travel to the Hideout in Online Co-op.');
        setActiveDrawer('coop');
        return;
      }
      coopClientRef.current?.changeZone(hideoutRun);
    } else {
      setState((prev) => ({ ...prev, activeRun: hideoutRun }));
    }
    setTownReturnRun(returnTarget);
    setActiveTownModal(null);
    setActiveDrawer(null);
    arpgAudio.playLevelUp();
  }, []);

  const handleReturnFromTown = useCallback(() => {
    const backRun = townReturnRunRef.current;
    if (!backRun) return;
    const activeCoop = coopRoomRef.current;
    if (activeCoop) {
      if (activeCoop.hostClientId !== localClientIdRef.current) {
        setCoopError('Only the Party Leader can take the Return Portal in Online Co-op.');
        setActiveDrawer('coop');
        return;
      }
      coopClientRef.current?.changeZone(backRun);
    } else {
      setState((prev) => ({ ...prev, activeRun: backRun }));
    }
    setTownReturnRun(null);
    setActiveTownModal(null);
    setActiveDrawer(null);
    arpgAudio.playLevelUp();
  }, []);

  const handleTownPortal = useCallback(() => {
    const curRun = stateRef.current.activeRun;
    if (curRun.isTown) {
      if (townReturnRunRef.current) {
        handleReturnFromTown();
      } else {
        setAtlasInitialTab(curRun.isHideout ? 'atlas' : 'campaign');
        setActiveDrawer('atlas');
      }
      return;
    }
    if (curRun.mode === 'atlas' || curRun.mode === 'pinnacle') {
      handleEnterHideout(true);
      return;
    }
    const z = CAMPAIGN_ZONES.find((cz) => cz.id === curRun.zoneId);
    const act = (z?.act ?? Math.min(4, Math.floor(stateRef.current.unlockedCampaignIndex / 5) + 1)) as 1 | 2 | 3 | 4;
    handleEnterTown(act, true);
  }, [handleEnterHideout, handleEnterTown, handleReturnFromTown]);

  const activeTownAct = (
    state.activeRun.townAct ??
    (state.activeRun.isHideout
      ? 4
      : CAMPAIGN_ZONES.find((z) => z.id === state.activeRun.zoneId)?.act ??
        Math.min(4, Math.floor(state.unlockedCampaignIndex / 5) + 1))
  ) as 1 | 2 | 3 | 4;

  // Lazily stock Act Armorer vendor when entering town or leveling up
  useEffect(() => {
    if (!state.started || !state.activeRun.isTown) return;
    setVendorStockByAct((prev) => {
      const existing = prev[activeTownAct];
      if (existing && existing.level === state.level && existing.offers.length > 0) return prev;
      return {
        ...prev,
        [activeTownAct]: {
          level: state.level,
          offers: generateVendorGearStock(activeTownAct, state.level),
        },
      };
    });
  }, [state.started, state.activeRun.isTown, activeTownAct, state.level]);

  // Safety guard: never keep Town Stash, Vendors, or Forge open outside a Town or Hideout
  useEffect(() => {
    if (!state.activeRun.isTown) {
      if (activeTownModal) setActiveTownModal(null);
      if (activeDrawer === 'forge') setActiveDrawer(null);
    }
  }, [state.activeRun.isTown, activeTownModal, activeDrawer]);

  const handleBuyVendorGear = useCallback(
    (offerId: string) => {
      const stockEntry = vendorStockByAct[activeTownAct];
      const offer = stockEntry?.offers.find((o) => o.id === offerId);
      if (!offer) return;
      if (stateRef.current.gold < offer.goldCost) return;

      const placed = tryAddItemToGrid(
        stateRef.current.inventory,
        offer.item,
        INVENTORY_COLS,
        INVENTORY_ROWS
      );
      if (!placed) {
        setState((prev) => ({
          ...prev,
          recentDrops: [
            {
              id: nextUid('invf'),
              timestamp: Date.now(),
              text: `12×5 Inventory grid is full — stash or sell items first.`,
              rarity: 'boss' as const,
            },
            ...prev.recentDrops,
          ].slice(0, 12),
        }));
        return;
      }

      arpgAudio.playForge(false);
      const dropRarity: DropLogEntry['rarity'] =
        offer.item.rarity === 'exalted' ? 'exalted' : 'rare';
      setState((prev) => ({
        ...prev,
        gold: prev.gold - offer.goldCost,
        inventory: placed,
        recentDrops: [
          {
            id: nextUid('buyg'),
            timestamp: Date.now(),
            text: `Purchased ${offer.item.name} (-${offer.goldCost}g)`,
            rarity: dropRarity,
          },
          ...prev.recentDrops,
        ].slice(0, 12),
      }));
      setVendorStockByAct((prev) => ({
        ...prev,
        [activeTownAct]: {
          level: stateRef.current.level,
          offers: (prev[activeTownAct]?.offers || []).filter((o) => o.id !== offerId),
        },
      }));
    },
    [activeTownAct, vendorStockByAct]
  );

  const handleRefreshVendorGear = useCallback(() => {
    if (stateRef.current.gold < 40) return;
    arpgAudio.playForge(false);
    setState((prev) => ({ ...prev, gold: prev.gold - 40 }));
    setVendorStockByAct((prev) => ({
      ...prev,
      [activeTownAct]: {
        level: stateRef.current.level,
        offers: generateVendorGearStock(activeTownAct, stateRef.current.level),
      },
    }));
  }, [activeTownAct]);

  const handleSellItemToVendor = useCallback((itemId: string) => {
    setState((prev) => {
      const item = prev.inventory.find((i) => i.id === itemId);
      if (!item) return prev;
      const quote = getVendorSellQuote(item);
      const nextCurrencies = { ...prev.currencies };
      if (quote.currency) {
        nextCurrencies[quote.currency.id] =
          (nextCurrencies[quote.currency.id] || 0) + quote.currency.amount;
      }
      arpgAudio.playForge(false);
      return {
        ...prev,
        gold: prev.gold + quote.gold,
        currencies: nextCurrencies,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
      };
    });
  }, []);

  const handleSellAllLowToVendor = useCallback(() => {
    setState((prev) => {
      const kept = [];
      let goldGain = 0;
      const nextCurrencies = { ...prev.currencies };
      for (const it of prev.inventory) {
        if (it.rarity === 'normal' || it.rarity === 'magic') {
          const q = getVendorSellQuote(it);
          goldGain += q.gold;
          if (q.currency) {
            nextCurrencies[q.currency.id] =
              (nextCurrencies[q.currency.id] || 0) + q.currency.amount;
          }
        } else {
          kept.push(it);
        }
      }
      if (goldGain === 0) return prev;
      arpgAudio.playForge(false);
      return {
        ...prev,
        gold: prev.gold + goldGain,
        currencies: nextCurrencies,
        inventory: kept,
      };
    });
  }, []);

  const handleSellItemsToVendor = useCallback((itemIds: string[]) => {
    if (itemIds.length === 0) return;
    const idSet = new Set(itemIds);
    setState((prev) => {
      const soldItems = prev.inventory.filter((i) => idSet.has(i.id));
      if (soldItems.length === 0) return prev;
      const offer = getVendorBatchSellOffer(soldItems);
      const nextCurrencies = { ...prev.currencies };
      for (const [cid, amt] of Object.entries(offer.currencies)) {
        if (!amt) continue;
        const key = cid as CurrencyId;
        nextCurrencies[key] = (nextCurrencies[key] || 0) + amt;
      }
      arpgAudio.playForge(soldItems.length >= 3);
      const summaryParts = [
        offer.totalGold > 0 ? `+${offer.totalGold.toLocaleString()}g` : null,
        ...offer.stacks
          .filter((s) => s.kind === 'currency')
          .map((s) => `${s.amount}× ${s.shortLabel}`),
      ].filter(Boolean);
      return {
        ...prev,
        gold: prev.gold + offer.totalGold,
        currencies: nextCurrencies,
        inventory: prev.inventory.filter((i) => !idSet.has(i.id)),
        recentDrops: [
          {
            id: nextUid('sell'),
            timestamp: Date.now(),
            text: `Sold ${soldItems.length} item${soldItems.length === 1 ? '' : 's'} (${summaryParts.join(', ')})`,
            rarity: 'currency' as const,
          },
          ...prev.recentDrops,
        ].slice(0, 12),
      };
    });
  }, []);

  const handleBuyArcanistOffer = useCallback((offerId: string) => {
    const offer = ARCANIST_VENDOR_OFFERS.find((o) => o.id === offerId);
    if (!offer) return;
    setState((prev) => {
      if (prev.gold < offer.goldCost) return prev;
      arpgAudio.playForge(offer.kind === 'slate' || offer.kind === 'map');

      if (offer.kind === 'currency' && offer.currencyId) {
        return {
          ...prev,
          gold: prev.gold - offer.goldCost,
          currencies: {
            ...prev.currencies,
            [offer.currencyId]: (prev.currencies[offer.currencyId] || 0) + offer.amount,
          },
        };
      }
      if (offer.kind === 'jewel') {
        const jw = generatePassiveJewel(Math.max(prev.level, 10));
        return {
          ...prev,
          gold: prev.gold - offer.goldCost,
          jewelStash: [jw, ...prev.jewelStash].slice(0, 24),
          recentDrops: [
            { id: nextUid('bjw'), timestamp: Date.now(), text: `Purchased Jewel: ${jw.name}`, rarity: 'rare' as const },
            ...prev.recentDrops,
          ].slice(0, 12),
        };
      }
      if (offer.kind === 'slate') {
        const sl = generateDivinitySlate(Math.max(prev.level, 12));
        return {
          ...prev,
          gold: prev.gold - offer.goldCost,
          slateStash: [sl, ...prev.slateStash].slice(0, 24),
          recentDrops: [
            { id: nextUid('bsl'), timestamp: Date.now(), text: `Purchased Slate: ${sl.talentName}`, rarity: 'slate' as const },
            ...prev.recentDrops,
          ].slice(0, 12),
        };
      }
      if (offer.kind === 'map') {
        const mapTier = Math.floor(Math.random() * 3) + 1;
        const ws = generateWaystone(mapTier, 'normal');
        return {
          ...prev,
          gold: prev.gold - offer.goldCost,
          waystones: [ws, ...prev.waystones].slice(0, 32),
          recentDrops: [
            { id: nextUid('bmp'), timestamp: Date.now(), text: `Purchased T${ws.tier} ${ws.name} Map`, rarity: 'waystone' as const },
            ...prev.recentDrops,
          ].slice(0, 12),
        };
      }
      return prev;
    });
  }, []);

  const handleRollWaystone = useCallback((wsId: string, orb: 'transmute' | 'alchemy' | 'chaos' | 'corruption') => {
    setState((prev) => {
      if ((prev.currencies[orb] || 0) <= 0) return prev;
      const ws = prev.waystones.find((w) => w.id === wsId);
      if (!ws || ws.corrupted) return prev;
      const rolled = rollWaystoneWithOrb(ws, orb);
      arpgAudio.playForge(orb === 'corruption');
      return {
        ...prev,
        currencies: { ...prev.currencies, [orb]: prev.currencies[orb] - 1 },
        waystones: prev.waystones.map((w) => (w.id === wsId ? rolled : w)),
      };
    });
  }, []);

  const handleOpenWaystonePortal = useCallback((wsId: string) => {
    const activeCoop = coopRoomRef.current;
    if (activeCoop && activeCoop.hostClientId !== localClientIdRef.current) {
      setCoopError('Only the Party Leader can open Atlas Maps in Online Co-op.');
      setActiveDrawer('coop');
      return;
    }
    const cur = stateRef.current;
    const ws = cur.waystones.find((w) => w.id === wsId);
    if (!ws) return;
    const atlasFx = sumAtlasEffects(cur.allocatedAtlasNodes);
    const launchedRun = buildWaystoneRun(ws, atlasFx.packSizePct);
    arpgAudio.playLevelUp();

    setState((prev) => ({
      ...prev,
      waystones: prev.waystones.filter((w) => w.id !== wsId),
      activeRun: activeCoop ? prev.activeRun : launchedRun,
    }));
    if (activeCoop) {
      coopClientRef.current?.changeZone(launchedRun);
    }
    setTownReturnRun(null);
    setActiveTownModal(null);
    setActiveDrawer(null);
  }, []);

  const handleBuyStarterMap = useCallback(() => {
    setState((prev) => {
      if (!prev.campaignCompleted || prev.gold < 80) return prev;
      const ws = generateMapItemForDef(ATLAS_MAPS[0], 'normal');
      arpgAudio.playForge(false);
      return { ...prev, gold: prev.gold - 80, waystones: [ws, ...prev.waystones] };
    });
  }, []);

  const handleAllocateAtlasNode = useCallback((nodeId: string) => {
    setState((prev) => {
      if (prev.allocatedAtlasNodes.includes(nodeId)) return prev;
      arpgAudio.playForge(true);
      return { ...prev, allocatedAtlasNodes: [...prev.allocatedAtlasNodes, nodeId] };
    });
  }, []);

  const handleLaunchPinnacle = useCallback(() => {
    const activeCoop = coopRoomRef.current;
    if (activeCoop && activeCoop.hostClientId !== localClientIdRef.current) {
      setCoopError('Only the Party Leader can open Pinnacle encounters in Online Co-op.');
      setActiveDrawer('coop');
      return;
    }
    const cur = stateRef.current;
    if (
      cur.crests.crest_ember <= 0 ||
      cur.crests.crest_rime <= 0 ||
      cur.crests.crest_tempest <= 0 ||
      cur.crests.crest_void <= 0
    ) {
      return;
    }
    const pinRun = buildPinnacleRun();
    arpgAudio.playLevelUp();
    setState((prev) => ({
      ...prev,
      crests: {
        crest_ember: prev.crests.crest_ember - 1,
        crest_rime: prev.crests.crest_rime - 1,
        crest_tempest: prev.crests.crest_tempest - 1,
        crest_void: prev.crests.crest_void - 1,
      },
      activeRun: activeCoop ? prev.activeRun : pinRun,
    }));
    if (activeCoop) {
      coopClientRef.current?.changeZone(pinRun);
    }
    setTownReturnRun(null);
    setActiveTownModal(null);
    setActiveDrawer(null);
  }, []);

  if (!state.started) {
    const saved = loadSavedState();
    return (
      <OriginSelect
        savedExile={saved}
        onContinueSaved={saved ? handleContinueSaved : undefined}
        onBeginExile={handleBeginExile}
      />
    );
  }

  const originMeta = ORIGINS[state.origin];

  const drawerTitle: Record<Exclude<DrawerPanelId, null>, string> = {
    skills: 'Skills, Support Gems & Specialization Trees [K]',
    passives: 'Shared Passive Web & Abyssal Jewels [P]',
    gear: 'Equipment, Inventory Grid & Divinity Slates [I]',
    forge: 'Forge & Eternity Sanctum',
    atlas: 'Campaign World Map (Acts 1–4) & Atlas Map Device [M]',
    coop: 'Online Co-op Party, Live Lobby & Cloud Saves [O]',
  };

  return (
    <div className="relative w-screen h-screen bg-[#0B0A0D] text-[#EDE7DA] overflow-hidden">
      {/* 100% FULL-SCREEN ISOMETRIC 3D PATH OF EXILE GAME WORLD & HUD */}
      <ArenaCanvas
        build={build}
        activeRun={state.activeRun}
        hud={hud}
        recentDrops={state.recentDrops}
        level={state.level}
        xp={state.xp}
        xpToNext={state.xpToNext}
        gold={state.gold}
        originPortrait={originMeta.portrait}
        originName={originMeta.name}
        paused={state.paused}
        speedMultiplier={state.speedMultiplier}
        muted={state.muted}
        movementMode={state.movementMode}
        activeDrawer={activeDrawer}
        escapeMenuOpen={escapeMenuOpen}
        availableSkillPoints={availableSkillPointsTotal}
        availablePassivePoints={availablePassivePoints}
        onToggleDrawer={handleToggleDrawer}
        onEscapeKey={handleEscapeKey}
        onOpenEscapeMenu={handleOpenEscapeMenu}
        onTogglePause={() => setState((p) => ({ ...p, paused: !p.paused }))}
        onToggleSpeed={() => setState((p) => ({ ...p, speedMultiplier: p.speedMultiplier === 1 ? 2 : 1 }))}
        onToggleMute={() => setState((p) => ({ ...p, muted: !p.muted }))}
        onEngineReady={(eng) => {
          engineRef.current = eng;
          if (coopRoomRef.current) {
            attachCoopBridgeToEngine();
          }
        }}
        combatEvents={combatEvents}
        coopRoom={coopRoom}
        localClientId={localClientId}
        chatMessages={chatMessages}
        onSendChat={handleSendChat}
        onTownPortal={handleTownPortal}
        onReturnFromTown={handleReturnFromTown}
        canReturnFromTown={Boolean(townReturnRun)}
      />

      {/* POEXILE-STYLE GOTHIC OVERLAY PANELS (Press P / K / I / C / M or click HUD dock) */}
      {activeDrawer && !escapeMenuOpen && (
        <div
          className={`fixed z-30 top-3 bottom-[112px] bg-[#110F17]/96 border border-[#3B334D] rounded-lg shadow-2xl flex flex-col overflow-hidden ${
            activeDrawer === 'passives'
              ? 'left-4 right-4'
              : activeDrawer === 'gear'
              ? 'right-4 w-[min(600px,94vw)]'
              : 'right-4 w-[min(780px,92vw)]'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#16131F] border-b border-[#2F293D] shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-sm font-bold text-[#F5E6C8]">
                {drawerTitle[activeDrawer]}
              </h2>
              <span className="text-xs font-mono text-[#9E9589]">
                Sheet DPS {build.totalEstimatedDps.toLocaleString()}
              </span>
            </div>
            <button
              onClick={handleCloseDrawer}
              className="px-2.5 py-1 text-xs rounded bg-[#211C2C] border border-[#3B334E] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close [Esc]</span>
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeDrawer === 'skills' && (
              <SkillsPanel
                state={state}
                build={build}
                onSelectPrimary={handleSelectPrimary}
                onSelectSecondary={handleSelectSecondary}
                onAllocateSkillNode={handleAllocateSkillNode}
                onResetSkillTree={handleResetSkillTree}
                onSetSupportGem={handleSetSupportGem}
              />
            )}

            {activeDrawer === 'passives' && (
              <PassiveWebPanel
                state={state}
                availablePassivePoints={availablePassivePoints}
                onAllocatePassive={handleAllocatePassive}
                onRefundPassive={handleRefundPassive}
                onSocketJewel={handleSocketJewel}
              />
            )}

            {activeDrawer === 'gear' && (
              <GearSlatesPanel
                state={state}
                build={build}
                flasks={hud.flasks}
                onUpdateGearBundle={handleUpdateGearBundle}
                onSalvageItem={handleSalvageItem}
                onSalvageFiltered={handleSalvageFiltered}
                onEquipSlate={handleEquipSlate}
                onSalvageSlate={handleSalvageSlate}
                onUpdateLootFilter={handleUpdateLootFilter}
              />
            )}

            {activeDrawer === 'forge' && state.activeRun.isTown && (
              <ForgeSanctumPanel
                state={state}
                focusedItemId={focusedForgeItemId}
                lastCraftMessage={lastCraftMessage}
                onSelectFocusItem={setFocusedForgeItemId}
                onApplyCurrency={handleApplyCurrency}
                onEternitySlam={handleEternitySlam}
              />
            )}

            {activeDrawer === 'atlas' && (
              <AtlasPanel
                state={state}
                initialTab={atlasInitialTab}
                onEnterCampaignZone={handleEnterCampaignZone}
                onEnterTown={(act) => handleEnterTown(act, false)}
                onEnterHideout={() => handleEnterHideout(false)}
                onRollWaystone={handleRollWaystone}
                onOpenWaystonePortal={handleOpenWaystonePortal}
                onBuyStarterMap={handleBuyStarterMap}
                onAllocateAtlasNode={handleAllocateAtlasNode}
                onLaunchPinnacle={handleLaunchPinnacle}
              />
            )}

            {activeDrawer === 'coop' && (
              <CoopPanel
                state={state}
                user={user}
                cloudStatus={cloudStatus}
                coopConnection={coopConnection}
                coopRoom={coopRoom}
                localClientId={localClientId}
                coopError={coopError}
                chatMessages={chatMessages}
                publicParties={publicParties}
                loadingParties={loadingParties}
                initialJoinCode={prefillJoinCode}
                onSignInGoogle={handleSignInGoogle}
                onSignOut={handleSignOut}
                onSaveCloud={handleSaveCloud}
                onLoadCloud={handleLoadCloud}
                onCreateParty={handleCreateParty}
                onJoinParty={handleJoinParty}
                onLeaveParty={handleLeaveParty}
                onRefreshParties={handleRefreshParties}
                onSendChat={handleSendChat}
              />
            )}
          </div>
        </div>
      )}

      {/* TOWN & HIDEOUT MODAL: 4-TAB SPATIAL STASH + ACT ARMORER & ARCANIST VENDORS */}
      {activeTownModal && state.activeRun.isTown && !escapeMenuOpen && (
        <TownModal
          mode={activeTownModal}
          state={state}
          flasks={hud.flasks}
          townAct={activeTownAct}
          isHideout={Boolean(state.activeRun.isHideout)}
          gearOffers={vendorStockByAct[activeTownAct]?.offers || []}
          onClose={() => setActiveTownModal(null)}
          onUpdateGearBundle={handleUpdateGearBundle}
          onRenameStashTab={handleRenameStashTab}
          onBuyVendorGear={handleBuyVendorGear}
          onRefreshVendorGear={handleRefreshVendorGear}
          onSellItemToVendor={handleSellItemToVendor}
          onSellAllLowToVendor={handleSellAllLowToVendor}
          onSellItemsToVendor={handleSellItemsToVendor}
          onBuyArcanistOffer={handleBuyArcanistOffer}
        />
      )}

      {/* ESCAPE PAUSE MENU: Resume, Settings (WASD / Mouse Toggle), Close Game */}
      {escapeMenuOpen && !saveModalOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13101B] border border-[#443957] rounded-lg shadow-2xl overflow-hidden">
            {escapeView === 'main' ? (
              <div className="p-6 space-y-5">
                <div className="text-center border-b border-[#2A2438] pb-4">
                  <div className="text-[11px] font-mono text-[#D4A853] tracking-wider">GAME PAUSED</div>
                  <h2 className="font-display text-2xl font-bold text-[#F5E6C8] mt-1">Ashen Reliquary</h2>
                  <p className="text-xs text-[#9E9589] mt-1">
                    {originMeta.name} · Level {state.level} · {state.activeRun.name}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    onClick={() => setEscapeMenuOpen(false)}
                    className="w-full py-3 px-4 rounded-md bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>Resume</span>
                  </button>

                  <button
                    onClick={() => setEscapeView('settings')}
                    className="w-full py-3 px-4 rounded-md bg-[#1D1829] border border-[#3B324E] text-[#F5E6C8] hover:border-[#D4A853] font-medium text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <Settings className="w-4 h-4 text-[#D4A853]" />
                    <span>Settings</span>
                  </button>

                  <button
                    onClick={handleCloseGame}
                    className="w-full py-3 px-4 rounded-md bg-[#231419] border border-[#7F1D1D] text-[#FCA5A5] hover:bg-[#341A22] font-medium text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Close Game</span>
                  </button>
                </div>

                <div className="text-center text-[11px] font-mono text-[#8E859A] pt-1">
                  Press Esc to Resume
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#2A2438] pb-3.5">
                  <button
                    onClick={() => setEscapeView('main')}
                    className="px-2.5 py-1 text-xs rounded bg-[#1D1829] border border-[#3B324E] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <h2 className="font-display text-lg font-bold text-[#F5E6C8]">Settings</h2>
                  <div className="w-14" />
                </div>

                {/* Movement Control Mode: WASD vs Mouse */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#F5E6C8]">Movement Controls</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => handleSetMovementMode('wasd')}
                      className={`p-3 rounded-md border text-left transition-colors space-y-1.5 ${
                        state.movementMode === 'wasd'
                          ? 'bg-[#211B2E] border-[#D4A853] ring-1 ring-[#D4A853]/40'
                          : 'bg-[#171320] border-[#2E273D] hover:border-[#4D4263]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5E6C8]">
                        <Keyboard className="w-4 h-4 text-[#D4A853]" />
                        <span>WASD Movement</span>
                      </div>
                      <p className="text-[11px] text-[#9E9589] leading-snug">
                        Move with WASD. Left-click attacks at cursor and only walks to loot or interactables.
                      </p>
                    </button>

                    <button
                      onClick={() => handleSetMovementMode('mouse')}
                      className={`p-3 rounded-md border text-left transition-colors space-y-1.5 ${
                        state.movementMode === 'mouse'
                          ? 'bg-[#211B2E] border-[#D4A853] ring-1 ring-[#D4A853]/40'
                          : 'bg-[#171320] border-[#2E273D] hover:border-[#4D4263]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5E6C8]">
                        <MousePointer2 className="w-4 h-4 text-[#D4A853]" />
                        <span>Mouse Movement</span>
                      </div>
                      <p className="text-[11px] text-[#9E9589] leading-snug">
                        Classic ARPG click-to-move on ground. Click enemy, Shift+LMB, or Q to attack.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Audio & Save Backup Row */}
                <div className="space-y-2.5 pt-3 border-t border-[#2A2438]">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-[#EDE7DA]">Combat Audio</div>
                      <div className="text-[11px] text-[#8E859A]">Synthesized hits, chains, loot beams & forge</div>
                    </div>
                    <button
                      onClick={() => setState((p) => ({ ...p, muted: !p.muted }))}
                      className="px-3 py-1.5 text-xs rounded bg-[#1D1829] border border-[#3B324E] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {state.muted ? <VolumeX className="w-3.5 h-3.5 text-[#8E859A]" /> : <Volume2 className="w-3.5 h-3.5 text-[#D4A853]" />}
                      <span>{state.muted ? 'Muted' : 'Enabled'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <div className="text-xs font-medium text-[#EDE7DA]">Reliquary Save Backup</div>
                      <div className="text-[11px] text-[#8E859A]">Export or import your local exile JSON</div>
                    </div>
                    <button
                      onClick={() => {
                        persistState(state);
                        setSaveNotice('');
                        setSaveModalOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs rounded bg-[#1D1829] border border-[#3B324E] text-[#D4A853] hover:border-[#D4A853] whitespace-nowrap"
                    >
                      Manage Save
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => setEscapeMenuOpen(false)}
                  className="w-full py-2.5 px-4 rounded-md bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] font-semibold text-sm transition-colors"
                >
                  Apply & Resume
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Save, Export, Import & New Exile Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#15131C] border border-[#352E44] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#F5E6C8]">Save & Reliquary Backup</h3>
              <button
                onClick={() => setSaveModalOpen(false)}
                className="p-1 text-[#9E9589] hover:text-white"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#9E9589]">
              Your exile auto-saves locally every 3 seconds. Export your JSON save to back up your build or import a saved exile below.
            </p>

            {saveNotice && (
              <div className="text-xs text-[#D4A853] bg-[#1F1A2B] border border-[#D4A853]/40 rounded px-3 py-2">
                {saveNotice}
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  persistState(state);
                  navigator.clipboard?.writeText(JSON.stringify(state)).catch(() => {});
                  setSaveNotice('Saved locally and copied JSON backup to clipboard.');
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save & Copy JSON</span>
              </button>

              <button
                onClick={() => {
                  localStorage.removeItem(SAVE_STORAGE_KEY);
                  setState(createInitialGameState('vanguard', false));
                  setActiveDrawer(null);
                  setSaveModalOpen(false);
                }}
                className="px-3.5 py-2 text-xs font-medium rounded bg-[#24161B] border border-[#7F1D1D] text-[#FCA5A5] hover:bg-[#361D25] flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start New Exile</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#262133]">
              <label className="text-xs text-[#C8C0B4] block">Import Save JSON</label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={3}
                placeholder="Paste exported JSON save string here..."
                className="w-full p-2.5 text-xs font-mono bg-[#0E0C13] border border-[#2C2738] rounded text-[#EDE7DA] focus:outline-none focus:border-[#D4A853]"
              />
              <button
                onClick={() => {
                  try {
                    const parsed = JSON.parse(importText) as GameState;
                    if (!parsed.origin || !parsed.skillProgress) throw new Error('Invalid save');
                    parsed.skillProgress = normalizeSkillProgress(parsed.skillProgress);
                    persistState(parsed);
                    setState(parsed);
                    setSaveNotice('Exile save imported successfully.');
                    setImportText('');
                  } catch {
                    setSaveNotice('Invalid JSON save string.');
                  }
                }}
                className="px-3.5 py-1.5 text-xs font-medium rounded bg-[#1E1A2A] border border-[#3E3652] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Save</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
