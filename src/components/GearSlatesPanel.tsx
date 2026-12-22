import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowDownUp,
  Filter,
  Hammer,
  Lock,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  canItemEquipInSlotKey,
  findFreeGridSpot,
  getDefaultEquipSlotKey,
  getItemGridSize,
  getOverlappingItems,
  INVENTORY_COLS,
  INVENTORY_ROWS,
  normalizeGridItems,
} from '../game/inventoryGrid';
import { arpgAudio } from '../game/engine/audio';
import {
  BuildSnapshot,
  DivinitySlate,
  EquipSlotKey,
  FlaskHudState,
  GameState,
  GearItem,
  LootFilterConfig,
} from '../game/types';
import { ItemCardView, rarityBorderClass, rarityTextClass } from './ItemVisuals';
import {
  FloatingCursorAndTooltip,
  HeldCursorItem,
  PaperDollEquipment,
  SpatialItemGrid,
} from './PoeInventoryCore';

export { ItemCardView, rarityBorderClass, rarityTextClass };

export type InventoryBundle = {
  equipment: GameState['equipment'];
  inventory: GearItem[];
  stash: GearItem[];
};

interface GearSlatesPanelProps {
  state: GameState;
  build: BuildSnapshot;
  flasks: FlaskHudState[];
  isInSafeHub: boolean;
  onUpdateGearBundle: (updater: (cur: InventoryBundle) => InventoryBundle) => void;
  onOpenStash?: () => void;
  onOpenTownPortal?: () => void;
  onSalvageItem: (itemId: string) => void;
  onSalvageFiltered: () => void;
  onSendToForge: (itemId: string) => void;
  onEquipSlate: (slotIndex: number, slateId: string | null) => void;
  onSalvageSlate: (slateId: string) => void;
  onUpdateLootFilter: (patch: Partial<LootFilterConfig>) => void;
}

export const GearSlatesPanel: React.FC<GearSlatesPanelProps> = ({
  state,
  build,
  flasks,
  isInSafeHub,
  onUpdateGearBundle,
  onOpenStash,
  onOpenTownPortal,
  onSalvageItem,
  onSalvageFiltered,
  onSendToForge,
  onEquipSlate,
  onSalvageSlate,
  onUpdateLootFilter,
}) => {
  const [subTab, setSubTab] = useState<'gear' | 'slates' | 'filter'>('gear');
  const [activeSlateSlot, setActiveSlateSlot] = useState<number | null>(null);
  const [held, setHeld] = useState<HeldCursorItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<GearItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [statusNotice, setStatusNotice] = useState<string>('');

  // Cancel held item cleanly on Escape or Right-Click outside
  useEffect(() => {
    if (!held) return;
    const onMove = (e: MouseEvent) => setPointer({ x: e.clientX, y: e.clientY });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setHeld(null);
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [held]);

  const handleHover = (item: GearItem | null, e?: React.MouseEvent) => {
    setHoveredItem(item);
    if (e) setPointer({ x: e.clientX, y: e.clientY });
  };

  // Pick up from Paper-Doll or Equip held item onto Paper-Doll slot
  const handlePaperDollClick = (slotKey: EquipSlotKey, e: React.MouseEvent) => {
    setPointer({ x: e.clientX, y: e.clientY });
    const currentEq = state.equipment[slotKey];

    // Ctrl+Click equipped item -> quick unequip to inventory grid
    if (!held && (e.ctrlKey || e.shiftKey) && currentEq) {
      const spot = findFreeGridSpot(state.inventory, currentEq, INVENTORY_COLS, INVENTORY_ROWS);
      if (!spot) {
        setStatusNotice('Inventory grid is full—make space to unequip.');
        return;
      }
      arpgAudio.playForge(false);
      onUpdateGearBundle((cur) => {
        const eq = cur.equipment[slotKey];
        if (!eq) return cur;
        const nextEq = { ...cur.equipment };
        delete nextEq[slotKey];
        return {
          ...cur,
          equipment: nextEq,
          inventory: [...cur.inventory, { ...eq, gridX: spot.x, gridY: spot.y }],
        };
      });
      setStatusNotice('');
      return;
    }

    if (!held) {
      if (!currentEq) return;
      setSelectedItemId(currentEq.id);
      setHeld({ item: currentEq, origin: { kind: 'equipment', slotKey } });
      setHoveredItem(null);
      return;
    }

    // Clicking same origin slot puts it back cleanly
    if (held.origin.kind === 'equipment' && held.origin.slotKey === slotKey) {
      setHeld(null);
      return;
    }

    if (!canItemEquipInSlotKey(held.item, slotKey)) {
      setStatusNotice(`${held.item.baseName} cannot be equipped in ${slotKey}.`);
      return;
    }

    arpgAudio.playForge(false);
    const displaced = currentEq || null;

    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment };
      let nextInv = [...cur.inventory];
      let nextStash = [...cur.stash];

      // Remove held item from its origin
      if (held.origin.kind === 'inventory') {
        nextInv = nextInv.filter((it) => it.id !== held.item.id);
      } else if (held.origin.kind === 'stash') {
        nextStash = nextStash.filter((it) => it.id !== held.item.id);
      } else if (held.origin.kind === 'equipment') {
        delete nextEq[held.origin.slotKey];
      }

      const cleanHeld: GearItem = { ...held.item, gridX: undefined, gridY: undefined, stashTab: undefined };
      nextEq[slotKey] = cleanHeld;

      // If displaced item exists and we came from inventory, try placing displaced in origin or leave on cursor!
      if (displaced && held.origin.kind === 'equipment' && canItemEquipInSlotKey(displaced, held.origin.slotKey)) {
        nextEq[held.origin.slotKey] = displaced;
      }

      return { equipment: nextEq, inventory: nextInv, stash: nextStash };
    });

    if (displaced && !(held.origin.kind === 'equipment' && canItemEquipInSlotKey(displaced, held.origin.slotKey))) {
      // Authentic PoE: swapped-out item stays on your cursor!
      setHeld({ item: displaced, origin: { kind: 'equipment', slotKey } });
    } else {
      setHeld(null);
    }
    setStatusNotice('');
  };

  // Right-click Paper-Doll slot -> quick unequip to grid
  const handlePaperDollRightClick = (slotKey: EquipSlotKey) => {
    if (held) {
      setHeld(null);
      return;
    }
    const eq = state.equipment[slotKey];
    if (!eq) return;
    const spot = findFreeGridSpot(state.inventory, eq, INVENTORY_COLS, INVENTORY_ROWS);
    if (!spot) {
      setStatusNotice('No room in 12×5 inventory grid to unequip.');
      return;
    }
    arpgAudio.playForge(false);
    onUpdateGearBundle((cur) => {
      const target = cur.equipment[slotKey];
      if (!target) return cur;
      const nextEq = { ...cur.equipment };
      delete nextEq[slotKey];
      return {
        ...cur,
        equipment: nextEq,
        inventory: [...cur.inventory, { ...target, gridX: spot.x, gridY: spot.y }],
      };
    });
    setStatusNotice('');
  };

  // Click an item in the 12×5 Inventory Grid
  const handleGridItemClick = (item: GearItem, e: React.MouseEvent) => {
    setPointer({ x: e.clientX, y: e.clientY });
    setSelectedItemId(item.id);

    // Shift+Click or Ctrl+Click -> Quick-Equip item!
    if (e.shiftKey || e.ctrlKey) {
      quickEquipFromInventory(item);
      return;
    }

    setHeld({
      item,
      origin: { kind: 'inventory', x: item.gridX ?? 0, y: item.gridY ?? 0 },
    });
    setHoveredItem(null);
  };

  const quickEquipFromInventory = (item: GearItem) => {
    const targetSlot = getDefaultEquipSlotKey(item, state.equipment);
    const prevEq = state.equipment[targetSlot];
    const invWithout = state.inventory.filter((i) => i.id !== item.id);

    if (prevEq) {
      // Check if previous equipped item fits in freed spot or anywhere in grid
      const spot =
        findFreeGridSpot(invWithout, prevEq, INVENTORY_COLS, INVENTORY_ROWS);
      if (!spot) {
        setStatusNotice('Inventory grid needs space for swapped equipment.');
        return;
      }
      arpgAudio.playForge(false);
      onUpdateGearBundle((cur) => ({
        ...cur,
        equipment: {
          ...cur.equipment,
          [targetSlot]: { ...item, gridX: undefined, gridY: undefined, stashTab: undefined },
        },
        inventory: [
          ...cur.inventory.filter((i) => i.id !== item.id),
          { ...prevEq, gridX: spot.x, gridY: spot.y, stashTab: undefined },
        ],
      }));
    } else {
      arpgAudio.playForge(false);
      onUpdateGearBundle((cur) => ({
        ...cur,
        equipment: {
          ...cur.equipment,
          [targetSlot]: { ...item, gridX: undefined, gridY: undefined, stashTab: undefined },
        },
        inventory: cur.inventory.filter((i) => i.id !== item.id),
      }));
    }
    setStatusNotice('');
  };

  // Place held item into 12×5 Inventory Grid (supports 1-item PoE swap!)
  const handleGridCellClick = (gx: number, gy: number) => {
    if (!held) return;
    const sz = getItemGridSize(held.item);
    const overlaps = getOverlappingItems(state.inventory, gx, gy, sz.w, sz.h, held.item.id);
    if (overlaps.length > 1) {
      setStatusNotice('Cannot place here—overlaps multiple items.');
      return;
    }

    const swapped = overlaps.length === 1 ? overlaps[0] : null;
    arpgAudio.playForge(false);

    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment };
      let nextInv = cur.inventory.filter((i) => i.id !== held.item.id && (!swapped || i.id !== swapped.id));
      let nextStash = cur.stash;

      if (held.origin.kind === 'equipment') {
        delete nextEq[held.origin.slotKey];
      } else if (held.origin.kind === 'stash') {
        nextStash = cur.stash.filter((i) => i.id !== held.item.id);
      }

      nextInv = [...nextInv, { ...held.item, gridX: gx, gridY: gy, stashTab: undefined }];
      return { equipment: nextEq, inventory: nextInv, stash: nextStash };
    });

    if (swapped) {
      setHeld({
        item: swapped,
        origin: { kind: 'inventory', x: swapped.gridX ?? 0, y: swapped.gridY ?? 0 },
      });
    } else {
      setHeld(null);
    }
    setStatusNotice('');
  };

  const handleAutoPackGrid = () => {
    setHeld(null);
    arpgAudio.playForge(false);
    onUpdateGearBundle((cur) => ({
      ...cur,
      inventory: normalizeGridItems(
        cur.inventory.map((i) => ({ ...i, gridX: undefined, gridY: undefined })),
        INVENTORY_COLS,
        INVENTORY_ROWS,
        false
      ),
    }));
    setStatusNotice('Packed inventory grid cleanly.');
  };

  const selectedItem =
    state.inventory.find((i) => i.id === selectedItemId) ||
    Object.values(state.equipment).find((i) => i?.id === selectedItemId) ||
    null;

  const isSelectedInInventory = Boolean(selectedItem && state.inventory.some((i) => i.id === selectedItem.id));

  return (
    <div
      className="flex flex-col h-full overflow-y-auto px-4 py-3 space-y-3"
      onContextMenu={(e) => {
        if (held) {
          e.preventDefault();
          setHeld(null);
        }
      }}
    >
      {/* Header Tabs + Character Stats */}
      <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1 p-1 bg-[#14111B] border border-[#2A2535] rounded-md">
          <button
            onClick={() => setSubTab('gear')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              subTab === 'gear' ? 'bg-[#2A2338] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Inventory
          </button>
          <button
            onClick={() => setSubTab('slates')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              subTab === 'slates' ? 'bg-[#2A2338] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            Slates ({state.slateStash.length})
          </button>
          <button
            onClick={() => setSubTab('filter')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap flex items-center gap-1 ${
              subTab === 'filter' ? 'bg-[#2A2338] text-[#F5E6C8]' : 'text-[#9E9589] hover:text-[#EDE7DA]'
            }`}
          >
            <Filter className="w-3 h-3" />
            <span>Filter</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#9E9589]">
          <Shield className="w-3.5 h-3.5 text-[#D4A853]" />
          <span>Arm {build.armor} ({build.damageReductionPct}%)</span>
          <span>·</span>
          <span>Res {build.fireRes}/{build.coldRes}/{build.lightningRes}%</span>
          <span>·</span>
          <span className="text-[#D4A853]">{state.gold.toLocaleString()}g</span>
        </div>
      </div>

      {subTab === 'gear' && (
        <div className="space-y-3">
          {/* TOP: Authentic Path of Exile Paper-Doll Equipment Silhouette */}
          <PaperDollEquipment
            equipment={state.equipment}
            flasks={flasks}
            held={held}
            onClickSlot={handlePaperDollClick}
            onRightClickSlot={handlePaperDollRightClick}
            onHoverItem={handleHover}
          />

          {/* Middle Action & Stash Access Strip */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isInSafeHub ? (
                <button
                  onClick={() => onOpenStash?.()}
                  className="px-2.5 py-1.5 rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964] text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Open Reliquary Stash ({state.stash.length})</span>
                </button>
              ) : (
                <button
                  onClick={() => onOpenTownPortal?.()}
                  className="px-2.5 py-1.5 rounded bg-[#161321] border border-[#342C44] text-[#9E9589] hover:border-[#38BDF8] hover:text-[#E0F2FE] text-[11px] flex items-center gap-1.5 whitespace-nowrap"
                  title="Stash is only accessible in Act Towns and your Hideout"
                >
                  <Lock className="w-3 h-3 text-[#38BDF8]" />
                  <span>Stash in Town / Hideout [T]</span>
                </button>
              )}

              <button
                onClick={handleAutoPackGrid}
                className="px-2.5 py-1.5 rounded bg-[#1A1624] border border-[#332C44] text-[#EDE7DA] hover:border-[#D4A853] text-[11px] flex items-center gap-1 whitespace-nowrap"
                title="Auto-pack grid items cleanly"
              >
                <ArrowDownUp className="w-3 h-3 text-[#D4A853]" />
                <span>Pack Grid</span>
              </button>

              <button
                onClick={onSalvageFiltered}
                className="px-2.5 py-1.5 rounded bg-[#1F151D] border border-[#4C2A34] text-[#FCA5A5] hover:border-[#EF4444] text-[11px] flex items-center gap-1 whitespace-nowrap"
              >
                <Trash2 className="w-3 h-3" />
                <span>Salvage Rares</span>
              </button>
            </div>

            <span className="text-[10px] font-mono text-[#8E859A]">
              Click: Pick Up / Place · Right-Click: Equip · 12×5 Grid
            </span>
          </div>

          {statusNotice && (
            <div className="px-2.5 py-1.5 rounded bg-[#1F1A2B] border border-[#D4A853]/45 text-[11px] text-[#FDE68A]">
              {statusNotice}
            </div>
          )}

          {/* BOTTOM: Authentic Path of Exile 12×5 Spatial Grid Inventory */}
          <div className="overflow-x-auto pb-1">
            <SpatialItemGrid
              items={state.inventory}
              cols={INVENTORY_COLS}
              rows={INVENTORY_ROWS}
              cellSize={42}
              held={held}
              onCellClick={handleGridCellClick}
              onItemClick={handleGridItemClick}
              onItemRightClick={(it) => {
                if (held) {
                  setHeld(null);
                  return;
                }
                quickEquipFromInventory(it);
              }}
              onHoverItem={handleHover}
            />
          </div>

          {/* Selected Item Quick-Action Bar (Forge / Salvage / Equip) */}
          {selectedItem && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#14111C] border border-[#2F293F]">
              <div className="min-w-0">
                <div className={`font-display text-xs font-bold truncate ${rarityTextClass(selectedItem.rarity)}`}>
                  {selectedItem.name}
                </div>
                <div className="text-[10px] font-mono text-[#8E859A] truncate">
                  {selectedItem.baseName} · iLvl {selectedItem.itemLevel}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isSelectedInInventory && (
                  <button
                    onClick={() => quickEquipFromInventory(selectedItem)}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964]"
                  >
                    Equip
                  </button>
                )}
                <button
                  onClick={() => onSendToForge(selectedItem.id)}
                  className="px-2.5 py-1 text-[11px] rounded bg-[#1E1A2A] border border-[#3B334E] text-[#D4A853] hover:border-[#D4A853] flex items-center gap-1"
                >
                  <Hammer className="w-3 h-3" />
                  <span>Forge</span>
                </button>
                {isSelectedInInventory && (
                  <button
                    onClick={() => {
                      onSalvageItem(selectedItem.id);
                      setSelectedItemId(null);
                    }}
                    className="px-2 py-1 text-[11px] rounded bg-[#21151B] border border-[#4C2A34] text-[#FCA5A5] hover:border-[#EF4444]"
                  >
                    Salvage
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'slates' && (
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

          <div className="space-y-2">
            <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">
              Divinity Slate Collection ({state.slateStash.length})
            </h4>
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

      {subTab === 'filter' && (
        <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-4 space-y-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Auto-Salvage Loot Filter</h3>
            <p className="text-xs text-[#9E9589] mt-0.5">
              Keep your 12×5 spatial inventory clear for Exalted drops and LP Uniques by automatically converting lower drops to gold.
            </p>
          </div>
          <div className="space-y-2.5 text-xs text-[#EDE7DA]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.lootFilter.autoSalvageNormal}
                onChange={(e) => onUpdateLootFilter({ autoSalvageNormal: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>Auto-Salvage Normal items into Gold</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.lootFilter.autoSalvageMagic}
                onChange={(e) => onUpdateLootFilter({ autoSalvageMagic: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>Auto-Salvage Magic items into Gold</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.lootFilter.autoSalvageLowRare}
                onChange={(e) => onUpdateLootFilter({ autoSalvageLowRare: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>Auto-Salvage Low-Tier Rare items (Max Tier ≤ T2)</span>
            </label>
          </div>
        </div>
      )}

      <FloatingCursorAndTooltip
        held={held}
        hoveredItem={hoveredItem}
        pointer={pointer}
        cellSize={42}
        tooltipHints={[
          'Left-Click: Pick up / Place / Swap',
          'Right-Click or Shift+Click: Quick Equip / Unequip',
        ]}
      />
    </div>
  );
};
