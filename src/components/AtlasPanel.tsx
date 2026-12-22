import React, { useEffect, useState } from 'react';
import { Check, Compass, Flame, Home, Lock, Map as MapIcon, Skull, Sparkles } from 'lucide-react';
import {
  ACT_BOSS_META,
  ATLAS_MAPS,
  ATLAS_PASSIVES,
  CAMPAIGN_ACTS,
  CAMPAIGN_ZONES,
  CREST_META,
  doesMapMeetBonusObjective,
  EXILE_HIDEOUT,
  getTownForAct,
  sumAtlasEffects,
} from '../game/data/atlas';
import { AtlasMapDef, CrestId, GameState, WaystoneItem } from '../game/types';

interface AtlasPanelProps {
  state: GameState;
  initialTab?: 'campaign' | 'atlas';
  onEnterCampaignZone: (zoneIndex: number) => void;
  onEnterTown: (act: 1 | 2 | 3 | 4) => void;
  onEnterHideout: () => void;
  onRollWaystone: (wsId: string, orb: 'transmute' | 'alchemy' | 'chaos' | 'corruption') => void;
  onOpenWaystonePortal: (wsId: string) => void;
  onBuyStarterMap: () => void;
  onAllocateAtlasNode: (nodeId: string) => void;
  onLaunchPinnacle: () => void;
}

export const AtlasPanel: React.FC<AtlasPanelProps> = ({
  state,
  initialTab,
  onEnterCampaignZone,
  onEnterTown,
  onEnterHideout,
  onRollWaystone,
  onOpenWaystonePortal,
  onBuyStarterMap,
  onAllocateAtlasNode,
  onLaunchPinnacle,
}) => {
  const currentCampaignIdx = CAMPAIGN_ZONES.findIndex((z) => z.id === state.activeRun.zoneId);
  const initialAct = (
    state.activeRun.isTown && state.activeRun.townAct
      ? state.activeRun.townAct
      : currentCampaignIdx >= 0
      ? CAMPAIGN_ZONES[currentCampaignIdx].act
      : Math.min(4, Math.floor(state.unlockedCampaignIndex / 5) + 1)
  ) as 1 | 2 | 3 | 4;

  const [tab, setTab] = useState<'campaign' | 'atlas'>(
    initialTab ?? (state.campaignCompleted ? 'atlas' : 'campaign')
  );
  const [selectedAct, setSelectedAct] = useState<1 | 2 | 3 | 4>(initialAct);
  const [selectedWsId, setSelectedWsId] = useState<string>(state.waystones[0]?.id || '');
  const [inspectedMapId, setInspectedMapId] = useState<string>(ATLAS_MAPS[0].id);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const activeWs: WaystoneItem | null =
    state.waystones.find((w) => w.id === selectedWsId) || state.waystones[0] || null;
  const inspectedMap: AtlasMapDef =
    ATLAS_MAPS.find((m) => m.id === (activeWs?.mapId || inspectedMapId)) || ATLAS_MAPS[0];

  const atlasPointsSpent = state.allocatedAtlasNodes.reduce((sum, id) => {
    const def = ATLAS_PASSIVES.find((p) => p.id === id);
    return sum + (def?.cost || 0);
  }, 0);
  const atlasPointsAvailable = Math.max(0, state.atlasPointsTotal - atlasPointsSpent);
  const atlasTotals = sumAtlasEffects(state.allocatedAtlasNodes);

  const hasAllCrests =
    state.crests.crest_ember > 0 &&
    state.crests.crest_rime > 0 &&
    state.crests.crest_tempest > 0 &&
    state.crests.crest_void > 0;

  const actMeta = CAMPAIGN_ACTS.find((a) => a.act === selectedAct) || CAMPAIGN_ACTS[0];
  const actZones = CAMPAIGN_ZONES.map((z, idx) => ({ z, idx })).filter((item) => item.z.act === selectedAct);

  const bonusCount = state.bonusCompletedAtlasMaps.length;
  const higherTierBonusPct = bonusCount * 6;
  const selectedMeetsBonus = activeWs ? doesMapMeetBonusObjective(activeWs) : false;
  const selectedAlreadyBonus = activeWs ? state.bonusCompletedAtlasMaps.includes(activeWs.mapId) : false;

  const tierBandColor = (band: AtlasMapDef['tierBand']) =>
    band === 'red' ? '#EF4444' : band === 'yellow' ? '#EAB308' : '#E2E8F0';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Mode Switcher: Campaign World Map vs Atlas of Worlds */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#13101B] border-b border-[#2A2535] shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('campaign')}
            className={`px-3.5 py-1.5 rounded border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'campaign'
                ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15]'
                : 'bg-[#191624] border-[#332C44] text-[#EDE7DA] hover:border-[#D4A853]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Campaign (Acts 1–4)</span>
          </button>

          <button
            onClick={() => setTab('atlas')}
            className={`px-3.5 py-1.5 rounded border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'atlas'
                ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15]'
                : state.campaignCompleted
                ? 'bg-[#191624] border-[#332C44] text-[#EDE7DA] hover:border-[#D4A853]'
                : 'bg-[#14111B] border-[#262033] text-[#8E859A] hover:border-[#3B334E]'
            }`}
          >
            {state.campaignCompleted ? <Compass className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Atlas & Map Device</span>
            {state.campaignCompleted && (
              <span className="font-mono text-[10px] opacity-85">({bonusCount}/16)</span>
            )}
          </button>
        </div>

        <div className="text-[11px] font-mono tabular-nums text-[#D4A853]">
          {state.campaignCompleted
            ? `Atlas Bonus: ${bonusCount}/16 (+${higherTierBonusPct}% +1 Tier)`
            : `Campaign: ${Math.min(20, state.unlockedCampaignIndex + 1)}/20 Zones`}
        </div>
      </div>

      {/* TAB 1: 4-ACT, 20-ZONE PATH OF EXILE CAMPAIGN WORLD MAP */}
      {tab === 'campaign' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Act Selector Bar (Acts 1-4) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CAMPAIGN_ACTS.map((a) => {
              const firstZoneIdx = (a.act - 1) * 5;
              const actUnlocked = state.unlockedCampaignIndex >= firstZoneIdx;
              const actCleared = state.completedActBosses.includes(a.act);
              const zonesUnlockedInAct = Math.max(0, Math.min(5, state.unlockedCampaignIndex - firstZoneIdx + 1));
              const isSel = selectedAct === a.act;
              return (
                <button
                  key={a.act}
                  onClick={() => setSelectedAct(a.act)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    isSel
                      ? 'bg-[#221D2E] border-[#D4A853]'
                      : actUnlocked
                      ? 'bg-[#15131C] border-[#2B2538] hover:border-[#5D5275]'
                      : 'bg-[#110F16] border-[#211C2B] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono text-[#D4A853]">ACT {a.act}</span>
                    {actCleared ? (
                      <span className="text-[10px] font-mono text-[#4ADE80] flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Done
                      </span>
                    ) : !actUnlocked ? (
                      <Lock className="w-3 h-3 text-[#6E667A]" />
                    ) : (
                      <span className="text-[10px] font-mono text-[#9E9589]">{zonesUnlockedInAct}/5</span>
                    )}
                  </div>
                  <div className="font-display text-xs font-bold text-[#F5E6C8] mt-1 truncate">
                    {a.title.replace(/^Act \d+: /, '')}
                  </div>
                  <div className="text-[10px] font-mono text-[#8E859A] mt-0.5">{a.levelRange}</div>
                </button>
              );
            })}
          </div>

          {/* Active Act Banner + Town Sanctuary + 5 Interconnected Zone Waypoints */}
          <div className="bg-[#15131B] border border-[#2C263B] rounded-lg p-4 space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap border-b border-[#252031] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F5E6C8]">{actMeta.title}</h3>
                <p className="text-xs text-[#9E9589] mt-0.5">{actMeta.subtitle}</p>
              </div>
              <span className="text-xs font-mono text-[#D4A853]">{actMeta.levelRange}</span>
            </div>

            {/* Act Town Hub Card */}
            {(() => {
              const town = getTownForAct(selectedAct);
              const townUnlocked = state.unlockedCampaignIndex >= (selectedAct - 1) * 5;
              const inThisTown =
                Boolean(state.activeRun.isTown) &&
                !state.activeRun.isHideout &&
                state.activeRun.zoneId === town.id;
              return (
                <div
                  className={`rounded-md border p-3.5 flex items-center justify-between gap-4 transition-colors ${
                    inThisTown
                      ? 'bg-[#261E30] border-[#D4A853]'
                      : townUnlocked
                      ? 'bg-[#1A1622] border-[#6B5432]'
                      : 'bg-[#110F16] border-[#211C2B] opacity-50'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-md border border-[#D4A853]/80 bg-[#241C12] flex items-center justify-center shrink-0">
                      <Home className="w-4 h-4 text-[#D4A853]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-[#FDE68A]">{town.name}</span>
                        <span className="text-[10px] font-mono text-[#D4A853]">
                          ACT {selectedAct} TOWN · SAFE SANCTUARY
                        </span>
                      </div>
                      <p className="text-xs text-[#A8A095] mt-0.5">{town.subtitle}</p>
                      <div className="text-[11px] font-mono text-[#B7AFA2] mt-1">
                        Reliquary Stash · {town.gearVendorName} (Armorer) · {town.gemVendorName} (Arcanist) · Forge · Noticeboard
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!townUnlocked}
                    onClick={() => onEnterTown(selectedAct)}
                    className={`px-3.5 py-2 rounded text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                      inThisTown
                        ? 'bg-[#2E263D] border border-[#D4A853] text-[#D4A853]'
                        : townUnlocked
                        ? 'bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66]'
                        : 'bg-[#16131D] border border-[#262033] text-[#6E667A] cursor-not-allowed'
                    }`}
                  >
                    {inThisTown ? 'In Town' : townUnlocked ? 'Travel to Town' : 'Locked'}
                  </button>
                </div>
              );
            })()}

            {/* Connected 5-Zone Progression Chain */}
            <div className="space-y-2.5">
              {actZones.map(({ z, idx }) => {
                const unlocked = idx <= state.unlockedCampaignIndex;
                const cleared = idx < state.unlockedCampaignIndex || (idx === CAMPAIGN_ZONES.length - 1 && state.campaignCompleted);
                const active = state.activeRun.mode === 'campaign' && state.activeRun.zoneId === z.id;
                const actBossMeta = z.bossVariant ? ACT_BOSS_META[z.bossVariant] : null;
                return (
                  <div
                    key={z.id}
                    className={`rounded-md border p-3 flex items-center justify-between gap-4 transition-colors ${
                      active
                        ? 'bg-[#241E32] border-[#D4A853]'
                        : z.isActBoss && unlocked
                        ? 'bg-[#1A1320] border-[#6E2A3A]'
                        : unlocked
                        ? 'bg-[#171420] border-[#2F2840]'
                        : 'bg-[#110F16] border-[#211C2B] opacity-50'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-md border flex flex-col items-center justify-center shrink-0 font-mono text-[11px] font-bold ${
                          z.isActBoss
                            ? 'bg-[#2A1318] border-[#C82828] text-[#FCA5A5]'
                            : cleared
                            ? 'bg-[#16261E] border-[#34D399]/70 text-[#4ADE80]'
                            : unlocked
                            ? 'bg-[#1F1A2C] border-[#D4A853]/70 text-[#F5E6C8]'
                            : 'bg-[#14111A] border-[#282234] text-[#6E667A]'
                        }`}
                        style={
                          actBossMeta
                            ? { borderColor: actBossMeta.borderColor, color: actBossMeta.accentColor }
                            : undefined
                        }
                      >
                        {z.act}-{z.zoneNumber}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-sm font-bold text-[#F5E6C8]">{z.name}</span>
                          <span className="text-[11px] font-mono text-[#D4A853]">Area Lv {z.areaLevel}</span>
                          {z.isActBoss && (
                            <span
                              className="text-[10px] font-mono font-semibold"
                              style={{ color: actBossMeta?.accentColor || '#F87171' }}
                            >
                              ACT {z.act} UNIQUE BOSS ({actBossMeta?.phases || 2} PHASES)
                            </span>
                          )}
                          {cleared && (
                            <span className="text-[10px] font-mono text-[#4ADE80]">Cleared</span>
                          )}
                        </div>
                        <p className="text-xs text-[#9E9589] mt-0.5">{z.description}</p>
                        <div className="text-[11px] font-mono text-[#B7AFA2] mt-1">
                          {z.isActBoss ? 'Act Boss:' : 'Zone Boss:'}{' '}
                          <span className="text-[#F5E6C8] font-semibold">{z.bossName}</span>
                          {actBossMeta && <span className="text-[#9E9589]"> — {actBossMeta.title}</span>} · {z.killsToBoss} Kills to Boss
                        </div>
                        {actBossMeta && (
                          <div className="mt-1.5 space-y-0.5 text-[10px] font-mono">
                            <div style={{ color: actBossMeta.accentColor }}>
                              Mechanics: {actBossMeta.mechanicsSummary}
                            </div>
                            <div className="text-[#F59E0B]">
                              Signature Unique Drop: {actBossMeta.signatureUniqueName} (1–4 LP)
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      disabled={!unlocked}
                      onClick={() => onEnterCampaignZone(idx)}
                      className={`px-3.5 py-2 rounded text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#2E263D] border border-[#D4A853] text-[#D4A853]'
                          : unlocked
                          ? 'bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66]'
                          : 'bg-[#16131D] border border-[#262033] text-[#6E667A] cursor-not-allowed'
                      }`}
                    >
                      {active ? 'Current Zone' : unlocked ? 'Travel' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PATH OF EXILE ATLAS OF WORLDS & 6-PORTAL MAP DEVICE */}
      {tab === 'atlas' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Personal Exile Hideout Sanctuary Card (Where You Access Stash & Map Device) */}
          {(() => {
            const inHideout = Boolean(state.activeRun.isHideout);
            return (
              <div
                className={`rounded-lg border p-3.5 flex items-center justify-between gap-4 flex-wrap ${
                  inHideout
                    ? 'bg-[#231D2F] border-[#D4A853]'
                    : 'bg-[#161320] border-[#5D4930]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-md border border-[#D4A853]/80 bg-[#231B12] flex items-center justify-center shrink-0">
                    <Home className="w-5 h-5 text-[#D4A853]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display text-sm font-bold text-[#FDE68A]">{EXILE_HIDEOUT.name}</span>
                      <span className="text-[10px] font-mono text-[#38BDF8]">
                        PERSONAL HIDEOUT · MAP DEVICE &amp; STASH
                      </span>
                    </div>
                    <p className="text-xs text-[#A8A095] mt-0.5">
                      Your private mapping sanctuary with central 3D Map Device, 4-Tab Reliquary Stash, Kirac &amp; Helena Vendors, and Reliquary Forge.
                    </p>
                  </div>
                </div>
                <button
                  onClick={onEnterHideout}
                  className={`px-3.5 py-2 rounded text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                    inHideout
                      ? 'bg-[#2E263D] border border-[#D4A853] text-[#D4A853]'
                      : 'bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66]'
                  }`}
                >
                  {inHideout ? 'In Hideout' : 'Travel to Hideout'}
                </button>
              </div>
            );
          })()}

          {!state.campaignCompleted ? (
            <div className="bg-[#15131B] border border-[#3B2A35] rounded-lg p-8 text-center space-y-4 max-w-xl mx-auto my-4">
              <div className="w-12 h-12 rounded-full bg-[#24161D] border border-[#C82828]/70 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6 text-[#F87171]" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#F5E6C8]">
                Atlas of Worlds Locked
              </h3>
              <p className="text-xs text-[#C8C0B4] leading-relaxed">
                Complete all 4 Acts of the Campaign (20 zones total) and defeat <span className="text-[#F5E6C8] font-semibold">Herald of the Ashen Crown</span> in Act 4-5 (<span className="text-[#D4A853]">Throne of the Eclipse</span>) to unlock the Path of Exile Map Device, Tier 1–16 White/Yellow/Red Maps, Map Bonus Objectives, Atlas Passive Tree, and the Pinnacle Ashen Sovereign.
              </p>
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#D4A853] mb-1.5">
                  <span>Campaign Progress</span>
                  <span>{Math.min(20, state.unlockedCampaignIndex + 1)} / 20 Zones Unlocked</span>
                </div>
                <div className="h-2 bg-[#231D2D] rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-[#D4A853]"
                    style={{ width: `${((state.unlockedCampaignIndex + 1) / 20) * 100}%` }}
                  />
                </div>
              </div>
              <button
                onClick={() => setTab('campaign')}
                className="px-4 py-2 rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] text-xs font-semibold"
              >
                Return to Campaign World Map
              </button>
            </div>
          ) : (
            <>
              {/* Section 1: Interactive Path of Exile Atlas of Worlds Graph */}
              <div className="bg-[#15131B] border border-[#2C263B] rounded-lg p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#F5E6C8]">
                      Atlas of Worlds (White T1–5 · Yellow T6–10 · Red T11–16)
                    </h3>
                    <p className="text-[11px] text-[#9E9589]">
                      Complete each map&apos;s Bonus Objective (Magic for White, Rare for Yellow, Corrupted Rare for Red) for +1 Atlas Passive Point and +6% chance for dropped maps to be +1 Tier higher.
                    </p>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums">
                    <div className="text-[#D4A853] font-semibold">Bonus: {bonusCount} / {ATLAS_MAPS.length}</div>
                    <div className="text-[10px] text-[#9E9589]">+{higherTierBonusPct}% Higher-Tier Map Drops</div>
                  </div>
                </div>

                {/* SVG Connected Atlas Map Graph */}
                <div className="relative w-full h-56 bg-[#0D0B13] border border-[#262034] rounded-md overflow-hidden">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                    {/* Atlas Connections */}
                    {ATLAS_MAPS.map((m) =>
                      m.connectedTo.map((targetId) => {
                        if (m.id > targetId) return null;
                        const t = ATLAS_MAPS.find((x) => x.id === targetId);
                        if (!t) return null;
                        const bothDone =
                          state.completedAtlasMaps.includes(m.id) &&
                          state.completedAtlasMaps.includes(t.id);
                        return (
                          <line
                            key={`${m.id}-${t.id}`}
                            x1={m.x}
                            y1={m.y}
                            x2={t.x}
                            y2={t.y}
                            stroke={bothDone ? '#D4A853' : '#352D48'}
                            strokeWidth={bothDone ? '0.65' : '0.45'}
                            strokeDasharray={bothDone ? undefined : '1.4 1'}
                          />
                        );
                      })
                    )}
                  </svg>

                  {/* Interactive Map Nodes */}
                  {ATLAS_MAPS.map((m) => {
                    const isCompleted = state.completedAtlasMaps.includes(m.id);
                    const isBonus = state.bonusCompletedAtlasMaps.includes(m.id);
                    const isInspected = inspectedMap.id === m.id;
                    const countInStash = state.waystones.filter((w) => w.mapId === m.id).length;
                    const bandCol = tierBandColor(m.tierBand);
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          setInspectedMapId(m.id);
                          const match = state.waystones.find((w) => w.mapId === m.id);
                          if (match) setSelectedWsId(match.id);
                        }}
                        style={{ left: `${m.x}%`, top: `${m.y}%` }}
                        title={`T${m.tier} ${m.name} — ${m.bonusRequirement}`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 flex items-center justify-center font-mono text-[10px] font-bold transition-transform hover:scale-110 ${
                          isInspected ? 'scale-115 ring-2 ring-white/70 z-20' : 'z-10'
                        }`}
                      >
                        <span
                          className="absolute inset-0 rounded-full"
                          style={{
                            backgroundColor: isCompleted ? '#1E1A2B' : '#110E18',
                            border: isBonus ? '2px solid #D4A853' : `2px solid ${bandCol}`,
                          }}
                        />
                        <span className="relative z-10" style={{ color: isBonus ? '#FDE68A' : bandCol }}>
                          {m.tier}
                        </span>
                        {countInStash > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 px-1 rounded-sm bg-[#D4A853] text-[#110F15] text-[8px] font-bold">
                            {countInStash}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Atlas Map Node Details */}
                <div className="flex items-center justify-between gap-3 flex-wrap bg-[#110F17] border border-[#262033] rounded px-3 py-2 text-xs">
                  <div>
                    <span className="font-display font-bold text-[#F5E6C8]">
                      T{inspectedMap.tier} {inspectedMap.name}
                    </span>
                    <span className="text-[#8E859A] ml-2">Boss: {inspectedMap.bossName}</span>
                  </div>
                  <div className="text-[11px] font-mono">
                    {state.bonusCompletedAtlasMaps.includes(inspectedMap.id) ? (
                      <span className="text-[#4ADE80]">Bonus Objective Complete (+1 Atlas Point Earned)</span>
                    ) : (
                      <span className="text-[#D4A853]">Bonus: {inspectedMap.bonusRequirement}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: 6-Portal Map Device & Map Stash */}
              <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#F5E6C8]">
                      Map Device (6 Portals per Map)
                    </h3>
                    <p className="text-[11px] text-[#9E9589]">
                      Craft Maps with Transmute, Alchemy, Chaos, or Vaal Corruption Orbs to meet Atlas Bonus Objectives and boost IIQ/IIR/Pack Size.
                    </p>
                  </div>
                  <button
                    onClick={onBuyStarterMap}
                    disabled={state.gold < 80}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                      state.gold >= 80
                        ? 'bg-[#1D1927] border-[#D4A853]/60 text-[#F5E6C8] hover:border-[#D4A853]'
                        : 'bg-[#131018] border-[#262130] text-[#6E667A] cursor-not-allowed'
                    }`}
                  >
                    Kirac: Buy T1 Ashen Strand Map (80g)
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  {/* Map Stash */}
                  <div className="lg:col-span-5 space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    {state.waystones.length === 0 ? (
                      <div className="bg-[#110F17] border border-[#24202E] rounded p-4 text-xs text-[#8E859A] text-center">
                        Map Stash empty. Buy a Tier 1 Map from Kirac above!
                      </div>
                    ) : (
                      state.waystones.map((ws) => {
                        const sel = activeWs?.id === ws.id;
                        const bonusDone = state.bonusCompletedAtlasMaps.includes(ws.mapId);
                        const bandColor = ws.tier >= 11 ? '#F87171' : ws.tier >= 6 ? '#EAB308' : '#E2E8F0';
                        return (
                          <button
                            key={ws.id}
                            onClick={() => {
                              setSelectedWsId(ws.id);
                              setInspectedMapId(ws.mapId);
                            }}
                            className={`w-full text-left p-2.5 rounded border transition-colors ${
                              sel
                                ? 'bg-[#241E30] border-[#D4A853]'
                                : 'bg-[#121018] border-[#282334] hover:border-[#514766]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs font-semibold truncate ${
                                  ws.corrupted
                                    ? 'text-[#F87171]'
                                    : ws.rarity === 'rare'
                                    ? 'text-[#EAB308]'
                                    : ws.rarity === 'magic'
                                    ? 'text-[#60A5FA]'
                                    : 'text-[#EDE7DA]'
                                }`}
                              >
                                <span className="font-mono mr-1.5" style={{ color: bandColor }}>
                                  [T{ws.tier}]
                                </span>
                                {ws.name}
                              </span>
                              <span className="text-[10px] font-mono tabular-nums text-[#D4A853] shrink-0">
                                {bonusDone ? 'Bonus ✓' : `IIQ +${ws.iiq}%`}
                              </span>
                            </div>
                            <div className="text-[10px] font-mono tabular-nums text-[#8E859A] mt-0.5">
                              {ws.rarity.toUpperCase()} · {ws.mods.length} mods · Pack +{ws.packSize}%
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Active Map Device Slot */}
                  <div className="lg:col-span-7 bg-[#110F17] border border-[#2C263B] rounded-md p-3.5 space-y-3">
                    {activeWs ? (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#F5E6C8]">
                              Tier {activeWs.tier} {activeWs.name} Map
                            </div>
                            <div className="text-xs font-mono tabular-nums text-[#D4A853] mt-0.5">
                              Area Lv {44 + activeWs.tier * 2} · IIQ +{activeWs.iiq}% · IIR +{activeWs.iir}% · Pack +{activeWs.packSize + atlasTotals.packSizePct}%
                            </div>
                          </div>
                          {activeWs.corrupted && (
                            <span className="text-[11px] font-mono text-[#EF4444] font-semibold">CORRUPTED</span>
                          )}
                        </div>

                        {/* PoE Bonus Objective Readiness Banner */}
                        <div
                          className={`text-[11px] font-mono px-2.5 py-1.5 rounded border ${
                            selectedAlreadyBonus
                              ? 'bg-[#122019] border-[#34D399]/50 text-[#4ADE80]'
                              : selectedMeetsBonus
                              ? 'bg-[#221D11] border-[#D4A853]/70 text-[#FDE68A]'
                              : 'bg-[#211319] border-[#7F1D1D] text-[#FCA5A5]'
                          }`}
                        >
                          {selectedAlreadyBonus
                            ? 'Atlas Bonus Objective already completed for this map.'
                            : selectedMeetsBonus
                            ? 'Ready! Killing this Map Boss will grant +1 Atlas Passive Point & +6% Map Tier Bonus.'
                            : activeWs.tier <= 5
                            ? 'White Map Bonus: Use Transmute or Alchemy Orb before opening!'
                            : activeWs.tier <= 10
                            ? 'Yellow Map Bonus: Use Alchemy Orb (Rare) before opening!'
                            : 'Red Map Bonus: Make Rare with Alchemy, then Corrupt before opening!'}
                        </div>

                        <div className="space-y-1 pt-1 border-t border-[#24202E]">
                          {activeWs.mods.length === 0 ? (
                            <div className="text-xs text-[#8E859A] italic">
                              Normal Map — apply orbs below to roll modifiers and unlock Bonus Objective.
                            </div>
                          ) : (
                            activeWs.mods.map((m) => (
                              <div key={m.id} className="text-xs text-[#FCA5A5] flex items-center justify-between gap-2">
                                <span>{m.label}</span>
                                <span className="text-[10px] font-mono text-[#D4A853] shrink-0">+{m.iiqBonus}% IIQ</span>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#24202E]">
                          {(
                            [
                              { id: 'transmute', label: 'Transmute' },
                              { id: 'alchemy', label: 'Alchemy' },
                              { id: 'chaos', label: 'Chaos' },
                              { id: 'corruption', label: 'Corrupt' },
                            ] as const
                          ).map((orb) => {
                            const qty = state.currencies[orb.id] || 0;
                            const disabled =
                              Boolean(activeWs.corrupted) ||
                              qty <= 0 ||
                              (orb.id === 'transmute' && activeWs.rarity !== 'normal') ||
                              (orb.id === 'alchemy' && activeWs.rarity !== 'normal') ||
                              (orb.id === 'chaos' && activeWs.rarity === 'normal');
                            return (
                              <button
                                key={orb.id}
                                disabled={disabled}
                                onClick={() => onRollWaystone(activeWs.id, orb.id)}
                                className={`py-1.5 px-2 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                                  disabled
                                    ? 'bg-[#14111B] border-[#231F2C] text-[#635B70] cursor-not-allowed'
                                    : 'bg-[#1C1826] border-[#3B334E] text-[#EDE7DA] hover:border-[#D4A853]'
                                }`}
                              >
                                {orb.label} ({qty})
                              </button>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => onOpenWaystonePortal(activeWs.id)}
                          className="w-full py-2 px-4 rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <Compass className="w-4 h-4" />
                          <span>Activate Map Device (6 Portals) — T{activeWs.tier} {activeWs.name}</span>
                        </button>
                      </>
                    ) : (
                      <div className="py-8 text-center text-xs text-[#8E859A]">
                        Select a Map from your Map Stash or buy a Tier 1 Map from Kirac.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Atlas Passive Tree */}
              <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Atlas Passive Tree</h3>
                    <p className="text-[11px] text-[#9E9589]">
                      Earn +1 Atlas Passive Point for every unique Map Bonus Objective completed.
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#D4A853]">
                    {atlasPointsAvailable} Atlas Points Available
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ATLAS_PASSIVES.map((node) => {
                    const alloc = state.allocatedAtlasNodes.includes(node.id);
                    const reqMet = !node.requires || state.allocatedAtlasNodes.includes(node.requires);
                    const canBuy = !alloc && reqMet && atlasPointsAvailable >= node.cost;
                    return (
                      <button
                        key={node.id}
                        disabled={!canBuy && !alloc}
                        onClick={() => canBuy && onAllocateAtlasNode(node.id)}
                        className={`p-2.5 rounded border text-left transition-colors ${
                          alloc
                            ? 'bg-[#251F31] border-[#D4A853]'
                            : canBuy
                            ? 'bg-[#171420] border-[#3C3550] hover:border-[#D4A853]'
                            : 'bg-[#110F17] border-[#221E2C] opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F2E9D8] flex items-center gap-1">
                            {alloc && <Sparkles className="w-3 h-3 text-[#D4A853]" />}
                            {node.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#D4A853]">
                            {alloc ? 'Active' : `${node.cost} pt`}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9E9589] mt-1 leading-snug">{node.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 4: Pinnacle Boss Encounter */}
              <div className="bg-[#171219] border border-[#7F1D1D]/70 rounded-lg p-3.5 flex flex-col sm:flex-row items-center gap-4">
                <img
                  src="/src/assets/images/boss_ashen_sovereign_1797960593893.jpg"
                  alt="The Ashen Sovereign"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-md object-cover border border-[#D4A853]/70 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#F5E6C8] flex items-center gap-1.5">
                      <Skull className="w-4 h-4 text-[#EF4444]" />
                      <span>Pinnacle Boss: The Ashen Sovereign</span>
                    </h3>
                    <span className="text-xs font-mono text-[#D4A853]">Slain: {state.pinnacleKills}</span>
                  </div>
                  <p className="text-xs text-[#A8A095]">
                    Collect 1 of each Crest Fragment from Red Map Bosses (T11–T16) to open a 6-portal Pinnacle encounter for exclusive high-LP Uniques.
                  </p>
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                    <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                      {(['crest_ember', 'crest_rime', 'crest_tempest', 'crest_void'] as CrestId[]).map((cid) => (
                        <span key={cid} style={{ color: CREST_META[cid].color }}>
                          {CREST_META[cid].short}: {state.crests[cid]}
                        </span>
                      ))}
                    </div>
                    <button
                      disabled={!hasAllCrests}
                      onClick={onLaunchPinnacle}
                      className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        hasAllCrests
                          ? 'bg-[#C82828] text-white hover:bg-[#DC2626]'
                          : 'bg-[#1D1720] border border-[#322633] text-[#6E667A] cursor-not-allowed'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Challenge Sovereign (6 Portals)</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
