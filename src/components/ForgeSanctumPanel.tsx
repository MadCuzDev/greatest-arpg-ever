import React, { useMemo, useState } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { CURRENCY_LIST, EQUIP_SLOTS, formatAffixLine } from '../game/data/items';
import { CurrencyId, GameState, GearItem } from '../game/types';
import { rarityBorderClass, rarityTextClass } from './GearSlatesPanel';

interface ForgeSanctumPanelProps {
  state: GameState;
  focusedItemId: string | null;
  lastCraftMessage: string;
  onSelectFocusItem: (id: string | null) => void;
  onApplyCurrency: (itemId: string, currency: CurrencyId) => void;
  onEternitySlam: (uniqueId: string, donorId: string) => void;
}

export const ForgeSanctumPanel: React.FC<ForgeSanctumPanelProps> = ({
  state,
  focusedItemId,
  lastCraftMessage,
  onSelectFocusItem,
  onApplyCurrency,
  onEternitySlam,
}) => {
  const [mode, setMode] = useState<'forge' | 'sanctum'>('forge');
  const [selectedUniqueId, setSelectedUniqueId] = useState<string>('');
  const [selectedDonorId, setSelectedDonorId] = useState<string>('');

  const allItems = useMemo(() => {
    const equippedList = [
      ...EQUIP_SLOTS.map((s) => state.equipment[s.slot]),
      state.equipment.ring2,
    ].filter(Boolean) as GearItem[];
    return [...equippedList, ...state.inventory];
  }, [state.equipment, state.inventory]);

  const activeItem = allItems.find((i) => i.id === focusedItemId) || allItems[0] || null;
  const isEquipped = activeItem
    ? Object.values(state.equipment).some((eq) => eq?.id === activeItem.id)
    : false;

  // Eternity Sanctum eligible Uniques (1..4 LP) and Donors (same slot, Rare/Exalted, 4+ affixes)
  const lpUniques = useMemo(
    () => allItems.filter((i) => i.rarity === 'unique' && (i.legendaryPotential ?? 0) > 0),
    [allItems]
  );

  const activeUnique = lpUniques.find((u) => u.id === selectedUniqueId) || lpUniques[0] || null;

  const eligibleDonors = useMemo(() => {
    if (!activeUnique) return [];
    return state.inventory.filter(
      (i) =>
        i.slot === activeUnique.slot &&
        (i.rarity === 'rare' || i.rarity === 'exalted') &&
        i.affixes.length >= 4
    );
  }, [activeUnique, state.inventory]);

  const activeDonor = eligibleDonors.find((d) => d.id === selectedDonorId) || eligibleDonors[0] || null;

  const craftableOrbs = CURRENCY_LIST.filter((c) => c.id !== 'unmaking');

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-[#14111B] border border-[#2A2535] rounded-md">
          <button
            onClick={() => setMode('forge')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              mode === 'forge' ? 'bg-[#252032] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Reliquary Forge (Orbs & FP)
          </button>
          <button
            onClick={() => setMode('sanctum')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              mode === 'sanctum' ? 'bg-[#252032] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Eternity Sanctum (LP Slamming · {lpUniques.length})
          </button>
        </div>

        <span className="text-xs font-mono tabular-nums text-[#D4A853]">
          Gold {state.gold.toLocaleString()}
        </span>
      </div>

      {/* Live Craft Outcome Message */}
      {lastCraftMessage && (
        <div className="bg-[#1B1726] border border-[#D4A853]/50 rounded-md px-3.5 py-2 text-xs text-[#F5E6C8]">
          {lastCraftMessage}
        </div>
      )}

      {mode === 'forge' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Item Selector List */}
          <div className="lg:col-span-5 space-y-2">
            <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">Select Vessel to Craft</h4>
            <div className="space-y-1.5 max-h-[430px] overflow-y-auto pr-1">
              {allItems.map((it) => {
                const sel = activeItem?.id === it.id;
                const eq = Object.values(state.equipment).some((e) => e?.id === it.id);
                return (
                  <button
                    key={it.id}
                    onClick={() => onSelectFocusItem(it.id)}
                    className={`w-full text-left p-2.5 rounded border transition-colors ${
                      sel
                        ? 'bg-[#231E30] border-[#D4A853]'
                        : 'bg-[#14111B] border-[#292434] hover:border-[#4A415E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium truncate ${rarityTextClass(it.rarity)}`}>
                        {it.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#9E9589] shrink-0">
                        {eq ? 'Equipped' : it.slot}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-[#8E859A] mt-0.5">
                      {it.baseName} · {it.affixes.length} mods
                      {it.rarity !== 'unique' && it.rarity !== 'legendary' && (
                        <span> · FP {it.forgingPotential}/{it.maxForgingPotential}</span>
                      )}
                      {it.rarity === 'unique' && <span> · {it.legendaryPotential ?? 0} LP</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Anvil Item Inspector + 10 Currency Orbs */}
          <div className="lg:col-span-7 space-y-3">
            {activeItem ? (
              <div className={`bg-[#15131C] border ${rarityBorderClass(activeItem.rarity)} rounded-lg p-4 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className={`font-display text-base font-bold ${rarityTextClass(activeItem.rarity)}`}>
                      {activeItem.name}
                    </h3>
                    <div className="text-xs text-[#9E9589] font-mono tabular-nums">
                      {activeItem.baseName} · {activeItem.rarity.toUpperCase()} · iLvl {activeItem.itemLevel}
                      {isEquipped ? ' · Equipped' : ' · In Stash'}
                    </div>
                  </div>
                  {activeItem.corrupted && (
                    <span className="text-xs font-mono font-semibold text-[#EF4444]">CORRUPTED</span>
                  )}
                </div>

                {/* Forging Potential Bar (Last Epoch style) */}
                {activeItem.rarity !== 'unique' && activeItem.rarity !== 'legendary' && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[#9E9589]">Forging Potential (12% Critical Forge = 0 FP cost)</span>
                      <span className="font-mono tabular-nums text-[#D4A853] font-semibold">
                        {activeItem.forgingPotential} / {activeItem.maxForgingPotential} FP
                      </span>
                    </div>
                    <div className="h-2 bg-[#211C2C] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#D4A853] to-[#F59E0B] transition-all duration-150"
                        style={{
                          width: `${
                            activeItem.maxForgingPotential > 0
                              ? (activeItem.forgingPotential / activeItem.maxForgingPotential) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Implicits & Unique Effect */}
                <div className="pt-2 border-t border-[#262133] space-y-1 text-xs">
                  <div className="text-[#D4CCB9]">{activeItem.implicit.label}</div>
                  {activeItem.corruptedImplicit && (
                    <div className="text-[#F87171] font-medium">
                      Corrupted Implicit: {activeItem.corruptedImplicit.label}
                    </div>
                  )}
                  {activeItem.uniqueEffectLabel && (
                    <div className="text-[#F5C07A]">{activeItem.uniqueEffectLabel}</div>
                  )}
                </div>

                {/* Affix Table with Exact Tier & Roll Bounds */}
                <div className="pt-2 border-t border-[#262133] space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#8E859A] font-mono">
                    <span>
                      Prefixes {activeItem.affixes.filter((a) => a.kind === 'prefix').length}/3 · Suffixes{' '}
                      {activeItem.affixes.filter((a) => a.kind === 'suffix').length}/3
                    </span>
                    <span>Tier & Roll Range</span>
                  </div>
                  {activeItem.affixes.length === 0 ? (
                    <div className="text-xs text-[#6E667A] italic">No explicit affixes. Apply Alchemy or Transmutation.</div>
                  ) : (
                    activeItem.affixes.map((a, idx) => (
                      <div
                        key={`${a.affixId}_${idx}`}
                        className={`flex items-center justify-between text-xs font-mono tabular-nums ${
                          a.slammed
                            ? 'text-[#F59E0B]'
                            : a.tier >= 6
                            ? 'text-[#C084FC] font-semibold'
                            : a.fractured
                            ? 'text-[#34D399]'
                            : 'text-[#EDE7DA]'
                        }`}
                      >
                        <span>
                          {a.fractured ? '[Locked] ' : a.slammed ? '[Slammed] ' : ''}
                          {formatAffixLine(a)}
                        </span>
                        <span className="text-[11px] text-[#8E859A]">
                          T{a.tier} {a.kind === 'prefix' ? 'Pre' : 'Suf'} [{a.min}–{a.max}]
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[#14111B] border border-[#2A2535] rounded-lg p-6 text-center text-xs text-[#8E859A]">
                No items available to craft.
              </div>
            )}

            {/* Currency Orb Grid */}
            <div className="space-y-2">
              <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">Currency Orbs & Forge Glyphs</h4>
              <div className="grid grid-cols-2 gap-2">
                {craftableOrbs.map((orb) => {
                  const qty = state.currencies[orb.id] || 0;
                  const disabled = !activeItem || qty <= 0 || Boolean(activeItem.corrupted);
                  return (
                    <button
                      key={orb.id}
                      disabled={disabled}
                      onClick={() => activeItem && onApplyCurrency(activeItem.id, orb.id)}
                      className={`p-2.5 rounded-md border text-left transition-colors ${
                        disabled
                          ? 'bg-[#121017] border-[#211D2B] opacity-45 cursor-not-allowed'
                          : 'bg-[#171420] border-[#2F293D] hover:border-[#D4A853]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: orb.color }}
                          />
                          <span className="text-xs font-semibold text-[#F2E9D8] truncate">{orb.short}</span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#D4A853]">x{qty}</span>
                      </div>
                      <p className="text-[11px] text-[#9E9589] mt-1 leading-snug">{orb.description}</p>
                      <div className="text-[10px] font-mono text-[#7C738D] mt-1">
                        {orb.fpCost > 0 ? `Costs ${orb.fpCost} FP` : '0 FP · Volatile'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Last Epoch Eternity Sanctum: LP Unique + 4-Affix Exalted/Rare Slamming */
        <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-4 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#F5E6C8]">Eternity Sanctum — Legendary Fusion</h3>
            <p className="text-xs text-[#A8A095] mt-1 leading-relaxed">
              Place a Unique item with 1–4 Legendary Potential (LP) alongside a matching-slot 4+ affix Rare or Exalted (T6/T7) item. The Sanctum destroys the donor and permanently slams LP affixes onto the Unique, forging a bespoke Legendary.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Pedestal: Unique with LP */}
            <div className="bg-[#110F17] border border-[#EA7B3C]/50 rounded-md p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-[#EA7B3C]">1. Unique Vessel (1–4 LP Required)</div>
              {lpUniques.length === 0 ? (
                <p className="text-xs text-[#8E859A]">
                  No Uniques with Legendary Potential found yet. Farm Act 2+ Bosses and Atlas Maps (allocate Eternity Conflux in the Atlas Tree to boost LP rolls!).
                </p>
              ) : (
                <>
                  <select
                    value={activeUnique?.id || ''}
                    onChange={(e) => {
                      setSelectedUniqueId(e.target.value);
                      setSelectedDonorId('');
                    }}
                    className="w-full px-2.5 py-2 text-xs rounded bg-[#181522] border border-[#3B334D] text-[#EDE7DA]"
                  >
                    {lpUniques.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.slot} · {u.legendaryPotential} LP)
                      </option>
                    ))}
                  </select>
                  {activeUnique && (
                    <div className="space-y-1 text-xs pt-1">
                      <div className="font-mono text-[#F59E0B] font-semibold">
                        Legendary Potential: {activeUnique.legendaryPotential} Affix Transfer(s)
                      </div>
                      <div className="text-[#C8C0B4]">{activeUnique.uniqueEffectLabel}</div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right Pedestal: Matching 4-Affix Exalted / Rare Donor */}
            <div className="bg-[#110F17] border border-[#C084FC]/50 rounded-md p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-[#C084FC]">
                2. Exalted / Rare Donor ({activeUnique ? `${activeUnique.slot} · 4+ Affixes` : 'Select Unique first'})
              </div>
              {!activeUnique ? (
                <p className="text-xs text-[#8E859A]">Select an LP Unique first to filter matching donors in your stash.</p>
              ) : eligibleDonors.length === 0 ? (
                <p className="text-xs text-[#8E859A]">
                  No 4+ affix {activeUnique.slot} Rare or Exalted items in stash. Craft one in the Forge or keep farming!
                </p>
              ) : (
                <>
                  <select
                    value={activeDonor?.id || ''}
                    onChange={(e) => setSelectedDonorId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded bg-[#181522] border border-[#3B334D] text-[#EDE7DA]"
                  >
                    {eligibleDonors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.rarity.toUpperCase()} · {d.affixes.length} mods)
                      </option>
                    ))}
                  </select>
                  {activeDonor && (
                    <div className="space-y-0.5 pt-1 text-[11px] font-mono">
                      {activeDonor.affixes.map((a, idx) => (
                        <div key={idx} className={a.tier >= 6 ? 'text-[#C084FC] font-semibold' : 'text-[#C8C0B4]'}>
                          T{a.tier} · {formatAffixLine(a)}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <button
            disabled={!activeUnique || !activeDonor}
            onClick={() => activeUnique && activeDonor && onEternitySlam(activeUnique.id, activeDonor.id)}
            className={`w-full py-2.5 px-4 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
              activeUnique && activeDonor
                ? 'bg-gradient-to-r from-[#B45309] via-[#D4A853] to-[#C084FC] text-[#110F15] hover:brightness-110'
                : 'bg-[#1D1926] border border-[#2F293D] text-[#6E667A] cursor-not-allowed'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>
              {activeUnique && activeDonor
                ? `Slam ${activeUnique.legendaryPotential} Affix(es) into ${activeUnique.name}`
                : 'Place LP Unique & Matching 4-Affix Donor to Forge Legendary'}
            </span>
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
