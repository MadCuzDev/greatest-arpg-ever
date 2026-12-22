import React, { useState } from 'react';
import { Compass, Flame, Skull, Sparkles } from 'lucide-react';
import { ATLAS_PASSIVES, CAMPAIGN_ZONES, CREST_META, sumAtlasEffects } from '../game/data/atlas';
import { CrestId, GameState, WaystoneItem } from '../game/types';

interface AtlasPanelProps {
  state: GameState;
  onEnterCampaignZone: (zoneIndex: number) => void;
  onRollWaystone: (wsId: string, orb: 'transmute' | 'alchemy' | 'chaos' | 'corruption') => void;
  onOpenWaystonePortal: (wsId: string) => void;
  onCraftStarterWaystone: () => void;
  onAllocateAtlasNode: (nodeId: string) => void;
  onLaunchPinnacle: () => void;
}

export const AtlasPanel: React.FC<AtlasPanelProps> = ({
  state,
  onEnterCampaignZone,
  onRollWaystone,
  onOpenWaystonePortal,
  onCraftStarterWaystone,
  onAllocateAtlasNode,
  onLaunchPinnacle,
}) => {
  const [selectedWsId, setSelectedWsId] = useState<string>(state.waystones[0]?.id || '');

  const activeWs: WaystoneItem | null =
    state.waystones.find((w) => w.id === selectedWsId) || state.waystones[0] || null;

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

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4">
      {/* Section 1: Campaign Acts 1-5 */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Campaign Acts (Acts 1–5)</h3>
            <p className="text-[11px] text-[#9E9589]">
              Defeat each Act Boss to advance into deeper areas and unlock Atlas Waystones after Act 5.
            </p>
          </div>
          <span className="text-xs font-mono text-[#D4A853]">
            Unlocked Act {Math.min(5, state.unlockedCampaignIndex + 1)}/5
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {CAMPAIGN_ZONES.map((z, idx) => {
            const unlocked = idx <= state.unlockedCampaignIndex;
            const active = state.activeRun.mode === 'campaign' && state.activeRun.zoneId === z.id;
            return (
              <button
                key={z.id}
                disabled={!unlocked}
                onClick={() => onEnterCampaignZone(idx)}
                className={`p-2.5 rounded border text-left transition-colors ${
                  active
                    ? 'bg-[#251F31] border-[#D4A853]'
                    : unlocked
                    ? 'bg-[#16131E] border-[#2C2738] hover:border-[#6A5E82]'
                    : 'bg-[#100E15] border-[#201C29] opacity-40 cursor-not-allowed'
                }`}
              >
                <div className="text-[10px] font-mono text-[#D4A853]">Act {z.act} · Lv {z.areaLevel}</div>
                <div className="text-xs font-medium text-[#EDE7DA] truncate mt-0.5">{z.name}</div>
                <div className="text-[10px] text-[#8E859A] truncate mt-0.5">{z.bossName}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Rollable Atlas Map Device (T1–T16 Waystones) */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Atlas Map Device (Waystones T1–T16)</h3>
            <p className="text-[11px] text-[#9E9589]">
              Roll Waystones with Currency Orbs to stack dangerous monster modifiers in exchange for huge Quantity, Rarity, Exalted drops, and Boss Crests.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[#D4A853]">
              Highest Tier: T{state.highestAtlasTier}
            </span>
            <button
              onClick={onCraftStarterWaystone}
              disabled={state.gold < 120}
              className={`px-2.5 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                state.gold >= 120
                  ? 'bg-[#1D1927] border-[#D4A853]/60 text-[#F5E6C8] hover:border-[#D4A853]'
                  : 'bg-[#131018] border-[#262130] text-[#6E667A] cursor-not-allowed'
              }`}
            >
              Forge T{Math.max(1, state.highestAtlasTier)} Waystone (120g)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Waystone Inventory */}
          <div className="lg:col-span-5 space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {state.waystones.length === 0 ? (
              <div className="bg-[#110F17] border border-[#24202E] rounded p-4 text-xs text-[#8E859A] text-center">
                No Waystones in stash. Defeat Act 5 Boss or forge a Tier 1 Waystone above.
              </div>
            ) : (
              state.waystones.map((ws) => {
                const sel = activeWs?.id === ws.id;
                return (
                  <button
                    key={ws.id}
                    onClick={() => setSelectedWsId(ws.id)}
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
                        T{ws.tier} {ws.name}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-[#D4A853] shrink-0">
                        IIQ +{ws.iiq}%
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

          {/* Map Device Chamber & Rolling Bench */}
          <div className="lg:col-span-7 bg-[#110F17] border border-[#2C263B] rounded-md p-3.5 space-y-3">
            {activeWs ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#F5E6C8]">
                      Tier {activeWs.tier} {activeWs.name}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#D4A853] mt-0.5">
                      Area Lv {21 + activeWs.tier * 2} · IIQ +{activeWs.iiq}% · IIR +{activeWs.iir}% · Pack +{activeWs.packSize + atlasTotals.packSizePct}%
                    </div>
                  </div>
                  {activeWs.corrupted && (
                    <span className="text-[11px] font-mono text-[#EF4444] font-semibold">CORRUPTED</span>
                  )}
                </div>

                {/* Rolled Modifiers */}
                <div className="space-y-1 pt-2 border-t border-[#24202E]">
                  {activeWs.mods.length === 0 ? (
                    <div className="text-xs text-[#8E859A] italic">
                      Normal Waystone — apply Alchemy or Chaos Orbs below to juice Quantity & Pack Size!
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

                {/* Waystone Orb Rolling Buttons */}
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
                  <span>Open Atlas Portal — Enter T{activeWs.tier} {activeWs.name}</span>
                </button>
              </>
            ) : (
              <div className="py-8 text-center text-xs text-[#8E859A]">
                Select or forge a Waystone to activate the Atlas Map Device.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Throne of the Ashen Sovereign (Pinnacle Boss) */}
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
              <span>Pinnacle Encounter: The Ashen Sovereign</span>
            </h3>
            <span className="text-xs font-mono text-[#D4A853]">Slain: {state.pinnacleKills}</span>
          </div>
          <p className="text-xs text-[#A8A095]">
            Collect 1 of each Crest Fragment from Tier 4+ Atlas Map Bosses to challenge the Sovereign for exclusive Pinnacle Uniques with high Legendary Potential.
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
              <span>Challenge Sovereign</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: Atlas Passive Specialization Tree */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Atlas Specialization Tree</h3>
            <p className="text-[11px] text-[#9E9589]">
              Earn Atlas Points by conquering new Map Tiers and invest in your preferred farming juice.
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
    </div>
  );
};
