import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import {
  buildCampaignRun,
  buildPinnacleRun,
  buildWaystoneRun,
  CAMPAIGN_ZONES,
  generateWaystone,
  rollWaystoneWithOrb,
  sumAtlasEffects,
} from './game/data/atlas';
import {
  applyCurrencyToItem,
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
  OriginId,
  SkillId,
  SupportGemId,
} from './game/types';
import { ArenaCanvas, DrawerPanelId } from './components/ArenaCanvas';
import { AtlasPanel } from './components/AtlasPanel';
import { ForgeSanctumPanel } from './components/ForgeSanctumPanel';
import { GearSlatesPanel } from './components/GearSlatesPanel';
import { OriginSelect } from './components/OriginSelect';
import { PassiveWebPanel } from './components/PassiveWebPanel';
import { SkillsPanel } from './components/SkillsPanel';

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
  const [focusedForgeItemId, setFocusedForgeItemId] = useState<string | null>(null);
  const [lastCraftMessage, setLastCraftMessage] = useState<string>('');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const engineRef = useRef<ArpgCombatEngine | null>(null);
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
    exileAction: 'WASD or Click to Move',
    dashCdRemaining: 0,
    dashMaxCd: 2.4,
    primaryCdRatio: 0,
    secondaryCdRatio: 0,
    flasks: [
      { id: 'life', key: '1', name: 'Crimson Life Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.0, color: '#DC2626' },
      { id: 'quicksilver', key: '2', name: 'Quicksilver Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#34D399' },
      { id: 'diamond', key: '3', name: 'Diamond Sulphur Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#F59E0B' },
      { id: 'granite', key: '4', name: 'Obsidian Ward Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 4.5, color: '#60A5FA' },
    ],
    groundLootCount: 0,
    autoPilot: false,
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
    return Math.max(0, Math.min(20, 1 + primaryProg.level) - spent);
  }, [state.skillProgress, state.primarySkillId]);

  const combatEvents = useMemo<CombatEvents>(
    () => ({
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMonsterKilled: ({ isRare, isMagic, isBoss, xp, x, y }) => {
        setState((prev) => {
          const atlasFx = sumAtlasEffects(prev.allocatedAtlasNodes);
          const iiqTotal = prev.activeRun.iiq + buildRef.current.itemQuantity;
          const iirTotal = prev.activeRun.iir + buildRef.current.itemRarity;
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
            if (sp.level < 19) {
              sp.xp += Math.round(xp * (sid === prev.primarySkillId ? 0.95 : 0.65));
              while (sp.level < 19 && sp.xp >= skillXpRequired(sp.level)) {
                sp.xp -= skillXpRequired(sp.level);
                sp.level += 1;
              }
            }
            nextSkillProgress[sid] = sp;
          }

          let gold = prev.gold + Math.round((isBoss ? 85 : isRare ? 24 : isMagic ? 10 : 4) * iiqMult);
          const currencies = { ...prev.currencies };
          const crests = { ...prev.crests };
          const inventory = [...prev.inventory];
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
              } else if (inventory.length < 36) {
                inventory.unshift(dropped);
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

          if (isBoss) {
            if (prev.activeRun.mode === 'atlas' || prev.unlockedCampaignIndex >= 4) {
              const curTier = prev.activeRun.waystone?.tier || 1;
              const nextTier = Math.min(16, curTier + (Math.random() < 0.72 + atlasFx.waystoneSustainPct / 200 ? 1 : 0));
              if (waystones.length < 20) {
                const ws = generateWaystone(nextTier, Math.random() < 0.35 ? 'rare' : 'normal');
                waystones.unshift(ws);
                engineRef.current?.spawnLootVisual(x, y, `T${ws.tier} WAYSTONE`, 'rare');
                pushDrop(`T${ws.tier} ${ws.name} Waystone`, 'waystone');
              }
            }
            if (prev.activeRun.mode === 'atlas' && (prev.activeRun.waystone?.tier || 0) >= 4) {
              const crestChance = Math.min(0.9, 0.38 * (1 + atlasFx.crestDropPct / 100));
              if (Math.random() < crestChance) {
                const crestIds: CrestId[] = ['crest_ember', 'crest_rime', 'crest_tempest', 'crest_void'];
                const picked = crestIds[Math.floor(Math.random() * crestIds.length)];
                crests[picked] += 1;
                engineRef.current?.spawnLootVisual(x, y, 'PINNACLE CREST', 'unique');
                pushDrop(`Dropped ${picked.replace('crest_', '').toUpperCase()} Crest`, 'boss');
              }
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
          let highestAtlasTier = prev.highestAtlasTier;
          let atlasPointsTotal = prev.atlasPointsTotal;
          let pinnacleKills = prev.pinnacleKills;
          const waystones = [...prev.waystones];
          const recentDrops = [...prev.recentDrops];

          if (run.mode === 'campaign') {
            const idx = CAMPAIGN_ZONES.findIndex((z) => z.id === run.zoneId);
            if (idx >= unlockedCampaignIndex && unlockedCampaignIndex < CAMPAIGN_ZONES.length - 1) {
              unlockedCampaignIndex = idx + 1;
              recentDrops.unshift({
                id: nextUid('clr'),
                timestamp: Date.now(),
                text: `Unlocked Act ${unlockedCampaignIndex + 1}: ${CAMPAIGN_ZONES[unlockedCampaignIndex].name}`,
                rarity: 'boss',
              });
            } else if (idx === CAMPAIGN_ZONES.length - 1 && highestAtlasTier === 0) {
              highestAtlasTier = 1;
              atlasPointsTotal += 2;
              waystones.unshift(generateWaystone(1, 'rare'));
              recentDrops.unshift({
                id: nextUid('atl'),
                timestamp: Date.now(),
                text: 'Atlas of Embers Unlocked! Received Rare T1 Waystone',
                rarity: 'unique',
              });
            }
          } else if (run.mode === 'atlas' && run.waystone) {
            if (run.waystone.tier > highestAtlasTier) {
              highestAtlasTier = run.waystone.tier;
              atlasPointsTotal += 1;
              recentDrops.unshift({
                id: nextUid('atp'),
                timestamp: Date.now(),
                text: `Conquered T${run.waystone.tier} Map! +1 Atlas Point`,
                rarity: 'waystone',
              });
            }
          } else if (run.mode === 'pinnacle') {
            pinnacleKills += 1;
            atlasPointsTotal += 2;
            recentDrops.unshift({
              id: nextUid('pin'),
              timestamp: Date.now(),
              text: 'THE ASHEN SOVEREIGN HAS FALLEN!',
              rarity: 'legendary',
            });
          }

          return {
            ...prev,
            unlockedCampaignIndex,
            highestAtlasTier,
            atlasPointsTotal,
            pinnacleKills,
            waystones,
            recentDrops: recentDrops.slice(0, 12),
          };
        });
      },
    }),
    []
  );

  const handleToggleDrawer = useCallback((panel: Exclude<DrawerPanelId, null>) => {
    setActiveDrawer((cur) => (cur === panel ? null : panel));
  }, []);

  const handleCloseDrawer = useCallback(() => setActiveDrawer(null), []);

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
      const maxPts = Math.min(20, 1 + prog.level);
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

  const handleEquipItem = useCallback((itemId: string) => {
    setState((prev) => {
      const item = prev.inventory.find((i) => i.id === itemId);
      if (!item) return prev;
      const prevEquipped = prev.equipment[item.slot];
      const nextInv = prev.inventory.filter((i) => i.id !== itemId);
      if (prevEquipped) nextInv.unshift(prevEquipped);
      arpgAudio.playForge(false);
      return {
        ...prev,
        equipment: { ...prev.equipment, [item.slot]: item },
        inventory: nextInv,
      };
    });
  }, []);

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

  const handleSendToForge = useCallback((itemId: string) => {
    setFocusedForgeItemId(itemId);
    setActiveDrawer('forge');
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

  const handleEnterCampaignZone = useCallback((zoneIndex: number) => {
    const zone = CAMPAIGN_ZONES[zoneIndex];
    if (!zone) return;
    setState((prev) => ({ ...prev, activeRun: buildCampaignRun(zone) }));
    setActiveDrawer(null);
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
    setState((prev) => {
      const ws = prev.waystones.find((w) => w.id === wsId);
      if (!ws) return prev;
      const atlasFx = sumAtlasEffects(prev.allocatedAtlasNodes);
      arpgAudio.playLevelUp();
      return {
        ...prev,
        waystones: prev.waystones.filter((w) => w.id !== wsId),
        activeRun: buildWaystoneRun(ws, atlasFx.packSizePct),
      };
    });
    setActiveDrawer(null);
  }, []);

  const handleCraftStarterWaystone = useCallback(() => {
    setState((prev) => {
      if (prev.gold < 120) return prev;
      const tier = Math.max(1, prev.highestAtlasTier);
      const ws = generateWaystone(tier, 'normal');
      arpgAudio.playForge(false);
      return { ...prev, gold: prev.gold - 120, waystones: [ws, ...prev.waystones] };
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
    setState((prev) => {
      if (
        prev.crests.crest_ember <= 0 ||
        prev.crests.crest_rime <= 0 ||
        prev.crests.crest_tempest <= 0 ||
        prev.crests.crest_void <= 0
      ) {
        return prev;
      }
      arpgAudio.playLevelUp();
      return {
        ...prev,
        crests: {
          crest_ember: prev.crests.crest_ember - 1,
          crest_rime: prev.crests.crest_rime - 1,
          crest_tempest: prev.crests.crest_tempest - 1,
          crest_void: prev.crests.crest_void - 1,
        },
        activeRun: buildPinnacleRun(),
      };
    });
    setActiveDrawer(null);
  }, []);

  if (!state.started) {
    return <OriginSelect onBeginExile={handleBeginExile} />;
  }

  const originMeta = ORIGINS[state.origin];

  const drawerTitle: Record<Exclude<DrawerPanelId, null>, string> = {
    skills: 'Skills, Support Gems & Specialization Trees [K]',
    passives: 'Shared Passive Web & Abyssal Jewels [P]',
    gear: 'Equipment, Loot Stash & Divinity Slates [I]',
    forge: 'Reliquary Forge & Eternity Sanctum [C]',
    atlas: 'Campaign Acts & Atlas Map Device [M]',
  };

  return (
    <div className="relative w-screen h-screen bg-[#0B0A0D] text-[#EDE7DA] overflow-hidden">
      {/* 100% FULL-SCREEN LIVE PATH OF EXILE GAME WORLD & HUD */}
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
        activeDrawer={activeDrawer}
        availableSkillPoints={availableSkillPointsTotal}
        availablePassivePoints={availablePassivePoints}
        onToggleDrawer={handleToggleDrawer}
        onCloseDrawer={handleCloseDrawer}
        onTogglePause={() => setState((p) => ({ ...p, paused: !p.paused }))}
        onToggleSpeed={() => setState((p) => ({ ...p, speedMultiplier: p.speedMultiplier === 1 ? 2 : 1 }))}
        onToggleMute={() => setState((p) => ({ ...p, muted: !p.muted }))}
        onOpenSaveModal={() => {
          persistState(state);
          setSaveNotice('');
          setSaveModalOpen(true);
        }}
        onEngineReady={(eng) => {
          engineRef.current = eng;
        }}
        combatEvents={combatEvents}
      />

      {/* POEXILE-STYLE GOTHIC OVERLAY PANELS (Press P / K / I / C / M or click HUD dock) */}
      {activeDrawer && (
        <div
          className={`fixed z-30 top-3 bottom-[112px] bg-[#110F17]/96 border border-[#3B334D] rounded-lg shadow-2xl flex flex-col overflow-hidden backdrop-blur-sm ${
            activeDrawer === 'passives'
              ? 'left-4 right-4'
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
                onEquipItem={handleEquipItem}
                onSalvageItem={handleSalvageItem}
                onSalvageFiltered={handleSalvageFiltered}
                onSendToForge={handleSendToForge}
                onEquipSlate={handleEquipSlate}
                onSalvageSlate={handleSalvageSlate}
                onUpdateLootFilter={handleUpdateLootFilter}
              />
            )}

            {activeDrawer === 'forge' && (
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
                onEnterCampaignZone={handleEnterCampaignZone}
                onRollWaystone={handleRollWaystone}
                onOpenWaystonePortal={handleOpenWaystonePortal}
                onCraftStarterWaystone={handleCraftStarterWaystone}
                onAllocateAtlasNode={handleAllocateAtlasNode}
                onLaunchPinnacle={handleLaunchPinnacle}
              />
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
