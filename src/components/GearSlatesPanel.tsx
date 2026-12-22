import React, { useState } from 'react';
import { Hammer, Trash2, Shield, Sparkles } from 'lucide-react';
import { EQUIP_SLOTS, formatAffixLine } from '../game/data/items';
import { BuildSnapshot, DivinitySlate, GameState, GearItem, ItemRarity, LootFilterConfig } from '../game/types';

interface GearSlatesPanelProps {
  state: GameState;
  build: BuildSnapshot;
  onEquipItem: (itemId: string) => void;
  onSalvageItem: (itemId: string) => void;
  onSalvageFiltered: () => void;
  onSendToForge: (itemId: string) => void;
  onEquipSlate: (slotIndex: number, slateId: string | null) => void;
  onSalvageSlate: (slateId: string) => void;
  onUpdateLootFilter: (patch: Partial<LootFilterConfig>) => void;
}

export function rarityTextClass(r: ItemRarity): string {
  switch (r) {
    case 'legendary':
      return 'text-[#F59E0B]';
    case 'unique':
      return 'text-[#EA7B3C]';
    case 'exalted':
      return 'text-[#C084FC]';
    case 'rare':
      return 'text-[#EAB308]';
    case 'magic':
      return 'text-[#60A5FA]';
    default:
      return 'text-[#C8C0B4]';
  }
}

export function rarityBorderClass(r: ItemRarity): string {
  switch (r) {
    case 'legendary':
      return 'border-[#F59E0B]/80';
    case 'unique':
      return 'border-[#EA7B3C]/70';
    case 'exalted':
      return 'border-[#C084FC]/70';
    case 'rare':
      return 'border-[#D4A853]/50';
    case 'magic':
      return 'border-[#3B82F6]/45';
    default:
      return 'border-[#2D273A]';
  }
}

export const ItemCardView: React.FC<{
  item: GearItem;
  compact?: boolean;
  actions?: React.ReactNode;
}> = ({ item, compact = false, actions }) => {
  return (
    <div className={`bg-[#14111B] border ${rarityBorderClass(item.rarity)} rounded-md p-2.5 space-y-1.5`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className={`font-display text-xs font-bold truncate ${rarityTextClass(item.rarity)}`}>
            {item.name}
          </div>
          <div className="text-[11px] text-[#8E859A] font-mono tabular-nums">
            {item.baseName} · {item.rarity.toUpperCase()} · iLvl {item.itemLevel}
            {item.rarity === 'unique' && typeof item.legendaryPotential === 'number' && (
              <span className="text-[#F59E0B] font-semibold"> · {item.legendaryPotential} LP</span>
            )}
            {item.rarity !== 'unique' && item.rarity !== 'legendary' && (
              <span> · FP {item.forgingPotential}/{item.maxForgingPotential}</span>
            )}
            {item.corrupted && <span className="text-[#EF4444]"> · Corrupted</span>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-1 shrink-0">{actions}</div>}
      </div>

      {/* Implicit & Corrupted Implicit */}
      <div className="text-[11px] text-[#BDB4A6] border-t border-[#231F2D] pt-1">
        {item.implicit.label}
        {item.corruptedImplicit && (
          <div className="text-[#F87171] font-medium">Corrupted: {item.corruptedImplicit.label}</div>
        )}
      </div>

      {/* Unique Mechanic */}
      {item.uniqueEffectLabel && (
        <div className="text-[11px] text-[#F5C07A] leading-snug pt-0.5">{item.uniqueEffectLabel}</div>
      )}

      {/* Affixes (including Exalted T6/T7 & Slammed Legendary lines) */}
      {item.affixes.length > 0 && (
        <div className="space-y-0.5 pt-1 border-t border-[#231F2D]">
          {item.affixes.slice(0, compact ? 4 : 8).map((a, idx) => (
            <div
              key={`${a.affixId}_${idx}`}
              className={`flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                a.slammed
                  ? 'text-[#F59E0B]'
                  : a.tier >= 6
                  ? 'text-[#C084FC] font-medium'
                  : a.fractured
                  ? 'text-[#34D399]'
                  : 'text-[#C8C0B4]'
              }`}
            >
              <span className="truncate">
                {a.fractured ? '[Locked] ' : a.slammed ? '[Slammed] ' : ''}
                {formatAffixLine(a)}
              </span>
              <span className="text-[10px] text-[#8E859A] shrink-0">
                T{a.tier} {a.kind === 'prefix' ? 'P' : 'S'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const GearSlatesPanel: React.FC<GearSlatesPanelProps> = ({
  state,
  build,
  onEquipItem,
  onSalvageItem,
  onSalvageFiltered,
  onSendToForge,
  onEquipSlate,
  onSalvageSlate,
  onUpdateLootFilter,
}) => {
  const [subTab, setSubTab] = useState<'gear' | 'slates'>('gear');
  const [activeSlateSlot, setActiveSlateSlot] = useState<number | null>(null);

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4">
      {/* Sub-navigation + Character Defensive Summary */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-[#14111B] border border-[#2A2535] rounded-md">
          <button
            onClick={() => setSubTab('gear')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              subTab === 'gear' ? 'bg-[#252032] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Equipment & Loot ({state.inventory.length})
          </button>
          <button
            onClick={() => setSubTab('slates')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              subTab === 'slates' ? 'bg-[#252032] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Divinity Slates ({state.slateStash.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-[#9E9589]">
          <Shield className="w-3.5 h-3.5 text-[#D4A853]" />
          <span>Armor {build.armor} ({build.damageReductionPct}%)</span>
          <span>·</span>
          <span>Res {build.fireRes}/{build.coldRes}/{build.lightningRes}%</span>
          <span>·</span>
          <span>Speed {build.moveSpeed}%</span>
        </div>
      </div>

      {subTab === 'gear' ? (
        <>
          {/* 8-Slot Equipped Paper Doll Grid */}
          <div className="space-y-2">
            <h3 className="font-display text-xs font-semibold text-[#F2E9D8]">Equipped Gear (8 Slots)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {EQUIP_SLOTS.map(({ slot, label }) => {
                const eq = state.equipment[slot];
                if (!eq) {
                  return (
                    <div
                      key={slot}
                      className="bg-[#121018] border border-dashed border-[#2C2738] rounded-md p-3 flex items-center justify-between text-xs text-[#6E667A]"
                    >
                      <span>{label}</span>
                      <span>Empty Slot</span>
                    </div>
                  );
                }
                return (
                  <ItemCardView
                    key={slot}
                    item={eq}
                    compact
                    actions={
                      <button
                        onClick={() => onSendToForge(eq.id)}
                        className="px-2 py-1 text-[11px] rounded bg-[#1E1A28] border border-[#352E44] text-[#D4A853] hover:border-[#D4A853] flex items-center gap-1 whitespace-nowrap"
                        title="Open in Forge"
                      >
                        <Hammer className="w-3 h-3" />
                        <span>Craft</span>
                      </button>
                    }
                  />
                );
              })}
            </div>
          </div>

          {/* Loot Filter Bar & Stash */}
          <div className="space-y-2.5 pt-2 border-t border-[#24202E]">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-display text-xs font-semibold text-[#F2E9D8]">
                  Loot Stash ({state.inventory.length} / 36)
                </h3>
                <div className="flex items-center gap-3 mt-1 text-[11px] text-[#9E9589] flex-wrap">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.lootFilter.autoSalvageNormal}
                      onChange={(e) => onUpdateLootFilter({ autoSalvageNormal: e.target.checked })}
                      className="accent-[#D4A853]"
                    />
                    <span>Auto-Salvage Normal</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.lootFilter.autoSalvageMagic}
                      onChange={(e) => onUpdateLootFilter({ autoSalvageMagic: e.target.checked })}
                      className="accent-[#D4A853]"
                    />
                    <span>Auto-Salvage Magic</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.lootFilter.autoSalvageLowRare}
                      onChange={(e) => onUpdateLootFilter({ autoSalvageLowRare: e.target.checked })}
                      className="accent-[#D4A853]"
                    />
                    <span>Auto-Salvage Low Rare</span>
                  </label>
                </div>
              </div>

              <button
                onClick={onSalvageFiltered}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#1F1720] border border-[#4C2A34] text-[#FCA5A5] hover:border-[#EF4444] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Salvage Non-Exalted Rares</span>
              </button>
            </div>

            {state.inventory.length === 0 ? (
              <div className="bg-[#121018] border border-[#24202E] rounded-md p-6 text-center text-xs text-[#8E859A]">
                Your stash is clear. Watch the arena for Exalted (purple) drops, LP Uniques (gold), and high-FP bases.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {state.inventory.map((item) => (
                  <ItemCardView
                    key={item.id}
                    item={item}
                    actions={
                      <>
                        <button
                          onClick={() => onEquipItem(item.id)}
                          className="px-2 py-1 text-[11px] font-medium rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964] whitespace-nowrap"
                        >
                          Equip
                        </button>
                        <button
                          onClick={() => onSendToForge(item.id)}
                          className="px-2 py-1 text-[11px] rounded bg-[#1E1A28] border border-[#352E44] text-[#D4A853] hover:border-[#D4A853] whitespace-nowrap"
                        >
                          Forge
                        </button>
                        <button
                          onClick={() => onSalvageItem(item.id)}
                          className="p-1 rounded bg-[#1E161D] border border-[#3C242C] text-[#F87171] hover:border-[#EF4444]"
                          title="Salvage for Gold & Currency Shards"
                          aria-label="Salvage Item"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Torchlight Infinite-Style 4-Slot Divinity Slate Pedestal */
        <div className="space-y-4">
          <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Divinity Slate Pedestal</h3>
              <p className="text-xs text-[#9E9589] mt-0.5">
                Socket up to 4 dropped Divinity Slates to inject build-warping mechanical talents directly into your exile.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.equippedSlates.map((slate: DivinitySlate | null, idx: number) => {
                const isEditing = activeSlateSlot === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => setActiveSlateSlot(isEditing ? null : idx)}
                    className={`p-3 rounded-md border cursor-pointer transition-colors ${
                      isEditing
                        ? 'bg-[#221D30] border-[#D4A853]'
                        : slate
                        ? 'bg-[#171421] border-[#38314A] hover:border-[#6A5E82]'
                        : 'bg-[#121018] border-dashed border-[#312A40] hover:border-[#5D5275]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8E859A] mb-1">
                      <span>Pedestal Slot #{idx + 1}</span>
                      {slate && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEquipSlate(idx, null);
                          }}
                          className="text-[#F87171] hover:underline"
                        >
                          Unequip
                        </button>
                      )}
                    </div>
                    {slate ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: slate.accentColor }} />
                          <span className="font-display text-xs font-bold text-[#F5E6C8]">{slate.name}</span>
                        </div>
                        <div className="text-xs font-medium text-[#D4A853]">{slate.talentName}</div>
                        <p className="text-[11px] text-[#C8C0B4] leading-snug">{slate.talentDescription}</p>
                        <div className="text-[11px] font-mono text-[#93C5FD]">{slate.secondaryLabel}</div>
                      </div>
                    ) : (
                      <div className="py-3 text-center text-xs text-[#746B82] flex items-center justify-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Click to socket a Divinity Slate</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Slate Stash */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">
                Divinity Slate Stash ({state.slateStash.length})
              </h4>
              {activeSlateSlot !== null && (
                <span className="text-xs text-[#D4A853]">
                  Click any Slate below to socket into Pedestal Slot #{activeSlateSlot + 1}
                </span>
              )}
            </div>

            {state.slateStash.length === 0 ? (
              <div className="bg-[#121018] border border-[#24202E] rounded-md p-6 text-center text-xs text-[#8E859A]">
                Defeat Rare monsters, Zone Bosses, and Atlas Maps to collect Divinity Slates.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {state.slateStash.map((sl) => (
                  <div
                    key={sl.id}
                    className="bg-[#14111B] border border-[#2F293E] rounded-md p-3 space-y-1.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: sl.accentColor }} />
                          <span className="font-display text-xs font-bold text-[#F5E6C8] truncate">{sl.name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-[#9E9589] uppercase">{sl.rarity}</span>
                      </div>
                      <div className="text-xs font-medium text-[#D4A853]">{sl.talentName}</div>
                      <p className="text-[11px] text-[#C8C0B4]">{sl.talentDescription}</p>
                      <div className="text-[11px] font-mono text-[#93C5FD]">{sl.secondaryLabel}</div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#231F2D]">
                      <button
                        onClick={() => {
                          const targetIdx =
                            activeSlateSlot !== null
                              ? activeSlateSlot
                              : state.equippedSlates.findIndex((x) => x === null) !== -1
                              ? state.equippedSlates.findIndex((x) => x === null)
                              : 0;
                          onEquipSlate(targetIdx, sl.id);
                          setActiveSlateSlot(null);
                        }}
                        className="flex-1 py-1.5 px-2.5 text-xs font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964] whitespace-nowrap"
                      >
                        {activeSlateSlot !== null ? `Socket Slot #${activeSlateSlot + 1}` : 'Equip Slate'}
                      </button>
                      <button
                        onClick={() => onSalvageSlate(sl.id)}
                        className="p-1.5 rounded bg-[#1E161D] border border-[#3C242C] text-[#F87171] hover:border-[#EF4444]"
                        title="Salvage Slate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
