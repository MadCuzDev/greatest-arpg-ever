import React, { useEffect, useState } from 'react';
import { Archive, ArrowDownUp, Check, Coins, Pencil, RefreshCw, ShoppingBag, Sparkles, X } from 'lucide-react';
import { EXILE_HIDEOUT, getTownForAct } from '../game/data/atlas';
import {
  ARCANIST_VENDOR_OFFERS,
  getVendorSellQuote,
  VendorGearOffer,
} from '../game/data/townVendors';
import {
  canItemEquipInSlotKey,
  findFreeGridSpot,
  getItemGridSize,
  getOverlappingItems,
  INVENTORY_COLS,
  INVENTORY_ROWS,
  normalizeGridItems,
  normalizeStashTabNames,
  STASH_COLS,
  STASH_ROWS,
} from '../game/inventoryGrid';
import { arpgAudio } from '../game/engine/audio';
import { EquipSlotKey, FlaskHudState, GameState, GearItem } from '../game/types';
import { InventoryBundle } from './GearSlatesPanel';
import { ItemCardView, rarityTextClass } from './ItemVisuals';
import {
  FloatingCursorAndTooltip,
  HeldCursorItem,
  PaperDollEquipment,
  SpatialItemGrid,
} from './PoeInventoryCore';

export type TownModalMode = 'stash' | 'vendor_gear' | 'vendor_gems';

interface TownModalProps {
  mode: TownModalMode;
  state: GameState;
  flasks: FlaskHudState[];
  townAct: 1 | 2 | 3 | 4;
  isHideout: boolean;
  gearOffers: VendorGearOffer[];
  onClose: () => void;
  onUpdateGearBundle: (updater: (cur: InventoryBundle) => InventoryBundle) => void;
  onRenameStashTab: (tabIndex: number, name: string) => void;
  onBuyVendorGear: (offerId: string) => void;
  onRefreshVendorGear: () => void;
  onSellItemToVendor: (itemId: string) => void;
  onSellAllLowToVendor: () => void;
  onBuyArcanistOffer: (offerId: string) => void;
}

export const TownModal: React.FC<TownModalProps> = ({
  mode,
  state,
  flasks,
  townAct,
  isHideout,
  gearOffers,
  onClose,
  onUpdateGearBundle,
  onRenameStashTab,
  onBuyVendorGear,
  onRefreshVendorGear,
  onSellItemToVendor,
  onSellAllLowToVendor,
  onBuyArcanistOffer,
}) => {
  const hubDef = isHideout ? EXILE_HIDEOUT : getTownForAct(townAct);
  const tabNames = normalizeStashTabNames(state.stashTabNames);
  const [stashTab, setStashTab] = useState<number>(0);
  const [editingTabIdx, setEditingTabIdx] = useState<number | null>(null);
  const [editingTabDraft, setEditingTabDraft] = useState<string>('');
  const [vendorTab, setVendorTab] = useState<'buy' | 'sell'>('buy');
  const [held, setHeld] = useState<HeldCursorItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<GearItem | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [notice, setNotice] = useState<string>('');

  const beginRenameTab = (idx: number) => {
    setStashTab(idx);
    setEditingTabIdx(idx);
    setEditingTabDraft(tabNames[idx] || String(idx + 1));
  };

  const commitRenameTab = () => {
    if (editingTabIdx === null) return;
    onRenameStashTab(editingTabIdx, editingTabDraft);
    setEditingTabIdx(null);
  };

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

  // === CROSS-GRID STASH <-> INVENTORY <-> PAPER-DOLL INTERACTIONS ===

  const transferInventoryToStash = (item: GearItem) => {
    const spot = findFreeGridSpot(state.stash, item, STASH_COLS, STASH_ROWS, stashTab);
    if (!spot) {
      setNotice(`Tab "${tabNames[stashTab]}" has no room for ${item.name}. Try another Stash Tab.`);
      return;
    }
    arpgAudio.playForge(false);
    onUpdateGearBundle((cur) => ({
      ...cur,
      inventory: cur.inventory.filter((i) => i.id !== item.id),
      stash: [...cur.stash, { ...item, gridX: spot.x, gridY: spot.y, stashTab }],
    }));
    setNotice('');
  };

  const transferStashToInventory = (item: GearItem) => {
    const spot = findFreeGridSpot(state.inventory, item, INVENTORY_COLS, INVENTORY_ROWS);
    if (!spot) {
      setNotice(`12×5 Inventory grid has no room for ${item.name}.`);
      return;
    }
    arpgAudio.playForge(false);
    onUpdateGearBundle((cur) => ({
      ...cur,
      stash: cur.stash.filter((i) => i.id !== item.id),
      inventory: [...cur.inventory, { ...item, gridX: spot.x, gridY: spot.y, stashTab: undefined }],
    }));
    setNotice('');
  };

  const handlePlaceInStashCell = (gx: number, gy: number) => {
    if (!held) return;
    const sz = getItemGridSize(held.item);
    const overlaps = getOverlappingItems(state.stash, gx, gy, sz.w, sz.h, held.item.id, stashTab);
    if (overlaps.length > 1) {
      setNotice('Overlaps multiple items in Stash.');
      return;
    }
    const swapped = overlaps.length === 1 ? overlaps[0] : null;
    arpgAudio.playForge(false);

    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment };
      let nextInv = cur.inventory;
      let nextStash = cur.stash.filter((i) => i.id !== held.item.id && (!swapped || i.id !== swapped.id));

      if (held.origin.kind === 'equipment') {
        delete nextEq[held.origin.slotKey];
      } else if (held.origin.kind === 'inventory') {
        nextInv = cur.inventory.filter((i) => i.id !== held.item.id);
      }

      nextStash = [...nextStash, { ...held.item, gridX: gx, gridY: gy, stashTab }];
      return { equipment: nextEq, inventory: nextInv, stash: nextStash };
    });

    if (swapped) {
      setHeld({
        item: swapped,
        origin: { kind: 'stash', x: swapped.gridX ?? 0, y: swapped.gridY ?? 0, tab: swapped.stashTab ?? 0 },
      });
    } else {
      setHeld(null);
    }
    setNotice('');
  };

  const handlePlaceInInventoryCell = (gx: number, gy: number) => {
    if (!held) return;
    const sz = getItemGridSize(held.item);
    const overlaps = getOverlappingItems(state.inventory, gx, gy, sz.w, sz.h, held.item.id);
    if (overlaps.length > 1) {
      setNotice('Overlaps multiple items in Inventory.');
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
    setNotice('');
  };

  const handlePaperDollClick = (slotKey: EquipSlotKey, e: React.MouseEvent) => {
    setPointer({ x: e.clientX, y: e.clientY });
    const currentEq = state.equipment[slotKey];

    if (!held) {
      if (!currentEq) return;
      if (e.ctrlKey || e.shiftKey) {
        const spot = findFreeGridSpot(state.inventory, currentEq, INVENTORY_COLS, INVENTORY_ROWS);
        if (!spot) {
          setNotice('Inventory grid is full.');
          return;
        }
        arpgAudio.playForge(false);
        onUpdateGearBundle((cur) => {
          const nextEq = { ...cur.equipment };
          delete nextEq[slotKey];
          return {
            ...cur,
            equipment: nextEq,
            inventory: [...cur.inventory, { ...currentEq, gridX: spot.x, gridY: spot.y }],
          };
        });
        return;
      }
      setHeld({ item: currentEq, origin: { kind: 'equipment', slotKey } });
      setHoveredItem(null);
      return;
    }

    if (held.origin.kind === 'equipment' && held.origin.slotKey === slotKey) {
      setHeld(null);
      return;
    }

    if (!canItemEquipInSlotKey(held.item, slotKey)) {
      setNotice(`${held.item.baseName} cannot fit in ${slotKey}.`);
      return;
    }

    arpgAudio.playForge(false);
    const displaced = currentEq || null;

    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment };
      let nextInv = [...cur.inventory];
      let nextStash = [...cur.stash];
      if (held.origin.kind === 'inventory') nextInv = nextInv.filter((i) => i.id !== held.item.id);
      else if (held.origin.kind === 'stash') nextStash = nextStash.filter((i) => i.id !== held.item.id);
      else delete nextEq[held.origin.slotKey];

      nextEq[slotKey] = { ...held.item, gridX: undefined, gridY: undefined, stashTab: undefined };
      return { equipment: nextEq, inventory: nextInv, stash: nextStash };
    });

    if (displaced) {
      setHeld({ item: displaced, origin: { kind: 'equipment', slotKey } });
    } else {
      setHeld(null);
    }
    setNotice('');
  };

  // ==================== MODE 1: SIDE-BY-SIDE POE STASH + INVENTORY ====================
  if (mode === 'stash') {
    const tabCount = (idx: number) => state.stash.filter((i) => (i.stashTab ?? 0) === idx).length;
    return (
      <div
        className="fixed inset-0 z-40 bg-black/72 flex items-center justify-center p-3"
        onContextMenu={(e) => {
          if (held) {
            e.preventDefault();
            setHeld(null);
          }
        }}
      >
        <div className="w-full max-w-[1120px] max-h-[92vh] bg-[#110F17] border border-[#5B4D38] rounded-lg shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#171320] border-b border-[#342C44] shrink-0">
            <div className="flex items-center gap-2.5">
              <Archive className="w-4 h-4 text-[#D4A853]" />
              <h2 className="font-display text-sm font-bold text-[#F5E6C8]">
                Reliquary Stash · {hubDef.name}
              </h2>
              <span className="text-[11px] font-mono text-[#9E9589]">
                Ctrl+Click transfer · Right-Click or Double-Click tab to rename
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#D4A853] tabular-nums">
                {state.gold.toLocaleString()}g
              </span>
              <button
                onClick={() => {
                  setHeld(null);
                  onClose();
                }}
                className="px-2.5 py-1 text-xs rounded bg-[#211C2C] border border-[#3B334E] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close [Esc]</span>
              </button>
            </div>
          </div>

          {notice && (
            <div className="mx-4 mt-2.5 px-3 py-1.5 rounded bg-[#211A2E] border border-[#D4A853]/50 text-xs text-[#FDE68A]">
              {notice}
            </div>
          )}

          {/* Side-by-side PoE Stash (Left) + Paper-Doll & 12x5 Inventory (Right) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* LEFT: 12x12 Stash Grid with 4 Tabs */}
            <div className="space-y-2.5 flex flex-col items-center">
              <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {tabNames.map((name, idx) =>
                    editingTabIdx === idx ? (
                      <div
                        key={`edit-${idx}`}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded-t border-t border-x bg-[#261F33] border-[#D4A853]"
                      >
                        <input
                          type="text"
                          value={editingTabDraft}
                          maxLength={20}
                          autoFocus
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => setEditingTabDraft(e.target.value)}
                          onBlur={commitRenameTab}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitRenameTab();
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setEditingTabIdx(null);
                            }
                          }}
                          className="w-20 bg-[#110F17] border border-[#4E4266] rounded px-1.5 py-0.5 text-[11px] text-[#F5E6C8] focus:outline-none focus:border-[#D4A853]"
                          aria-label={`Rename stash tab ${idx + 1}`}
                        />
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            commitRenameTab();
                          }}
                          className="p-0.5 text-[#D4A853] hover:text-[#FDE68A]"
                          title="Save tab name"
                          aria-label="Save tab name"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        key={`tab-${idx}`}
                        className={`flex items-center rounded-t border-t border-x transition-colors ${
                          stashTab === idx
                            ? 'bg-[#261F33] border-[#D4A853] text-[#F5E6C8]'
                            : 'bg-[#14111C] border-[#2C2538] text-[#9E9589] hover:text-[#EDE7DA]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setStashTab(idx)}
                          onDoubleClick={() => beginRenameTab(idx)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            beginRenameTab(idx);
                          }}
                          title="Click to view · Right-click or double-click to rename"
                          className="px-2.5 py-1 text-[11px] font-medium whitespace-nowrap"
                        >
                          {name} ({tabCount(idx)})
                        </button>
                        {stashTab === idx && (
                          <button
                            type="button"
                            onClick={() => beginRenameTab(idx)}
                            title="Rename tab"
                            aria-label={`Rename tab ${name}`}
                            className="pr-2 pl-0.5 py-1 text-[#A79EB2] hover:text-[#F5E6C8]"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>
                <button
                  onClick={() => {
                    setHeld(null);
                    onUpdateGearBundle((cur) => ({
                      ...cur,
                      stash: normalizeGridItems(
                        cur.stash.map((i) =>
                          (i.stashTab ?? 0) === stashTab ? { ...i, gridX: undefined, gridY: undefined } : i
                        ),
                        STASH_COLS,
                        STASH_ROWS,
                        true
                      ),
                    }));
                  }}
                  className="px-2 py-1 text-[10px] rounded bg-[#1B1726] border border-[#332C44] text-[#D4A853] hover:border-[#D4A853] flex items-center gap-1"
                >
                  <ArrowDownUp className="w-3 h-3" />
                  <span>Pack Tab</span>
                </button>
              </div>

              <div className="overflow-x-auto max-w-full">
                <SpatialItemGrid
                  items={state.stash}
                  cols={STASH_COLS}
                  rows={STASH_ROWS}
                  cellSize={38}
                  stashTab={stashTab}
                  held={held}
                  onCellClick={handlePlaceInStashCell}
                  onItemClick={(item, e) => {
                    setPointer({ x: e.clientX, y: e.clientY });
                    if (e.ctrlKey || e.shiftKey) {
                      transferStashToInventory(item);
                      return;
                    }
                    setHeld({
                      item,
                      origin: {
                        kind: 'stash',
                        x: item.gridX ?? 0,
                        y: item.gridY ?? 0,
                        tab: item.stashTab ?? stashTab,
                      },
                    });
                    setHoveredItem(null);
                  }}
                  onItemRightClick={(item) => {
                    if (held) {
                      setHeld(null);
                      return;
                    }
                    transferStashToInventory(item);
                  }}
                  onHoverItem={handleHover}
                />
              </div>
            </div>

            {/* RIGHT: Paper-Doll Equipment + 12x5 Inventory Grid */}
            <div className="space-y-3">
              <PaperDollEquipment
                equipment={state.equipment}
                flasks={flasks}
                held={held}
                onClickSlot={handlePaperDollClick}
                onRightClickSlot={(slotKey) => {
                  if (held) {
                    setHeld(null);
                    return;
                  }
                  const eq = state.equipment[slotKey];
                  if (!eq) return;
                  const spot = findFreeGridSpot(state.inventory, eq, INVENTORY_COLS, INVENTORY_ROWS);
                  if (!spot) {
                    setNotice('Inventory grid is full.');
                    return;
                  }
                  arpgAudio.playForge(false);
                  onUpdateGearBundle((cur) => {
                    const nextEq = { ...cur.equipment };
                    delete nextEq[slotKey];
                    return {
                      ...cur,
                      equipment: nextEq,
                      inventory: [...cur.inventory, { ...eq, gridX: spot.x, gridY: spot.y }],
                    };
                  });
                }}
                onHoverItem={handleHover}
              />

              <div className="overflow-x-auto">
                <SpatialItemGrid
                  items={state.inventory}
                  cols={INVENTORY_COLS}
                  rows={INVENTORY_ROWS}
                  cellSize={38}
                  held={held}
                  onCellClick={handlePlaceInInventoryCell}
                  onItemClick={(item, e) => {
                    setPointer({ x: e.clientX, y: e.clientY });
                    if (e.ctrlKey || e.shiftKey) {
                      transferInventoryToStash(item);
                      return;
                    }
                    setHeld({
                      item,
                      origin: { kind: 'inventory', x: item.gridX ?? 0, y: item.gridY ?? 0 },
                    });
                    setHoveredItem(null);
                  }}
                  onItemRightClick={(item) => {
                    if (held) {
                      setHeld(null);
                      return;
                    }
                    transferInventoryToStash(item);
                  }}
                  onHoverItem={handleHover}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-[#8E859A]">
                <span>Exile Inventory (12×5)</span>
                <span>Right-Click / Ctrl+Click: Instant Deposit / Withdraw</span>
              </div>
            </div>
          </div>
        </div>

        <FloatingCursorAndTooltip
          held={held}
          hoveredItem={hoveredItem}
          pointer={pointer}
          cellSize={38}
          tooltipHints={[
            'Left-Click: Pick up / Place / Swap across Stash & Inventory',
            'Right-Click or Ctrl+Click: Quick Deposit / Withdraw',
          ]}
        />
      </div>
    );
  }

  // ==================== MODE 2 & 3: ACT TOWN / HIDEOUT VENDORS ====================
  const isGearVendor = mode === 'vendor_gear';
  const vendorName = isGearVendor ? hubDef.gearVendorName : hubDef.gemVendorName;
  const vendorTitle = isGearVendor ? hubDef.gearVendorTitle : hubDef.gemVendorTitle;

  const availableArcanistOffers = ARCANIST_VENDOR_OFFERS.filter((o) => {
    if (o.kind === 'map' && !state.campaignCompleted && !isHideout) return false;
    return o.minAct <= townAct;
  });

  return (
    <div className="fixed inset-0 z-40 bg-black/72 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#110F17] border border-[#5B4D38] rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3 bg-[#171320] border-b border-[#342C44] shrink-0">
          <div>
            <div className="flex items-center gap-2">
              {isGearVendor ? (
                <ShoppingBag className="w-4 h-4 text-[#FBBF24]" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#C084FC]" />
              )}
              <h2 className="font-display text-base font-bold text-[#F5E6C8]">{vendorName}</h2>
              <span className="text-xs text-[#9E9589]">· {vendorTitle}</span>
            </div>
            <p className="text-xs text-[#B8AFA2] italic mt-0.5">“{hubDef.greeting}”</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono font-bold text-[#D4A853] tabular-nums flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              {state.gold.toLocaleString()}g
            </span>
            <button
              onClick={onClose}
              className="px-2.5 py-1 text-xs rounded bg-[#211C2C] border border-[#3B334E] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close [Esc]</span>
            </button>
          </div>
        </div>

        {/* Buy / Sell Sub-Tabs */}
        <div className="flex items-center justify-between gap-3 px-5 py-2.5 bg-[#14111C] border-b border-[#282235] shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setVendorTab('buy')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors ${
                vendorTab === 'buy'
                  ? 'bg-[#D4A853] text-[#110F15]'
                  : 'bg-[#1B1726] border border-[#322B42] text-[#EDE7DA] hover:border-[#D4A853]'
              }`}
            >
              {isGearVendor ? `Purchase Gear (${gearOffers.length})` : `Purchase Orbs & Relics`}
            </button>
            <button
              onClick={() => setVendorTab('sell')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors ${
                vendorTab === 'sell'
                  ? 'bg-[#D4A853] text-[#110F15]'
                  : 'bg-[#1B1726] border border-[#322B42] text-[#EDE7DA] hover:border-[#D4A853]'
              }`}
            >
              Sell Items & Vendor Recipes ({state.inventory.length})
            </button>
          </div>

          {vendorTab === 'buy' && isGearVendor && (
            <button
              onClick={onRefreshVendorGear}
              disabled={state.gold < 40}
              className={`px-3 py-1.5 text-xs rounded border flex items-center gap-1.5 ${
                state.gold >= 40
                  ? 'bg-[#1D1829] border-[#4A3F61] text-[#F5E6C8] hover:border-[#D4A853]'
                  : 'bg-[#14111B] border-[#262033] text-[#6E667A] cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4A853]" />
              <span>Refresh Stock (40g)</span>
            </button>
          )}

          {vendorTab === 'sell' && state.inventory.length > 0 && (
            <button
              onClick={onSellAllLowToVendor}
              className="px-3 py-1.5 text-xs rounded bg-[#231822] border border-[#5B303E] text-[#FCA5A5] hover:border-[#EF4444]"
            >
              Sell All Normal & Magic
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {vendorTab === 'buy' && isGearVendor && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {gearOffers.map((offer) => {
                const canAfford = state.gold >= offer.goldCost;
                return (
                  <ItemCardView
                    key={offer.id}
                    item={offer.item}
                    compact
                    actions={
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyVendorGear(offer.id)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap ${
                          canAfford
                            ? 'bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964]'
                            : 'bg-[#1A1624] border border-[#2C2538] text-[#6E667A] cursor-not-allowed'
                        }`}
                      >
                        Buy {offer.goldCost}g
                      </button>
                    }
                  />
                );
              })}
            </div>
          )}

          {vendorTab === 'buy' && !isGearVendor && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availableArcanistOffers.map((offer) => {
                const canAfford = state.gold >= offer.goldCost;
                const ownedCount = offer.currencyId ? state.currencies[offer.currencyId] || 0 : null;
                return (
                  <div
                    key={offer.id}
                    className="bg-[#15121D] border border-[#2F2840] rounded-md p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: offer.accentColor }}
                        />
                        <span className="font-display text-sm font-bold text-[#F5E6C8] truncate">
                          {offer.label}
                        </span>
                        {ownedCount !== null && (
                          <span className="text-[11px] font-mono text-[#9E9589]">
                            Owned: {ownedCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#9E9589] mt-1">{offer.description}</p>
                    </div>

                    <button
                      disabled={!canAfford}
                      onClick={() => onBuyArcanistOffer(offer.id)}
                      className={`px-3 py-2 rounded text-xs font-semibold shrink-0 whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#D4A853] text-[#110F15] hover:bg-[#E5B964]'
                          : 'bg-[#1A1624] border border-[#2C2538] text-[#6E667A] cursor-not-allowed'
                      }`}
                    >
                      Buy {offer.goldCost}g
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {vendorTab === 'sell' && (
            <div className="space-y-3">
              <div className="text-xs text-[#B7AFA2] bg-[#15121D] border border-[#2B2438] rounded-md px-3.5 py-2">
                Path of Exile Vendor Recipes: Normal → Gold + Transmute · Magic → Gold + Alteration · Rare → Gold + Chaos Orb · Exalted → Gold + Glyph of Ascension · Unique → High Gold + 2× Chaos Orb
              </div>

              {state.inventory.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8E859A]">
                  Your 12×5 inventory is empty.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.inventory.map((item) => {
                    const quote = getVendorSellQuote(item);
                    const bonusLabel = quote.currency ? `+${quote.currency.label}` : '';
                    return (
                      <div
                        key={item.id}
                        className="bg-[#15121D] border border-[#2F2840] rounded-md p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className={`font-display text-xs font-bold truncate ${rarityTextClass(item.rarity)}`}>
                            {item.name}
                          </div>
                          <div className="text-[11px] font-mono text-[#9E9589]">
                            {item.baseName} · iLvl {item.itemLevel}
                          </div>
                          <div className="text-[11px] font-mono text-[#4ADE80] mt-1">
                            Yields: +{quote.gold}g {bonusLabel && `· ${bonusLabel}`}
                          </div>
                        </div>
                        <button
                          onClick={() => onSellItemToVendor(item.id)}
                          className="px-3 py-1.5 rounded bg-[#231C30] border border-[#D4A853]/70 text-[#F5E6C8] hover:bg-[#D4A853] hover:text-[#110F15] text-xs font-semibold shrink-0"
                        >
                          Sell
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
