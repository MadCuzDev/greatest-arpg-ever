import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowDownUp,
  Check,
  Coins,
  Pencil,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { EXILE_HIDEOUT, getTownForAct } from '../game/data/atlas';
import {
  ARCANIST_VENDOR_OFFERS,
  getVendorBatchSellOffer,
  VENDOR_BUY_COLS,
  VENDOR_BUY_ROWS,
  VENDOR_SELL_COLS,
  VENDOR_SELL_ROWS,
  VendorCurrencyOffer,
  VendorGearOffer,
  VendorOfferStack,
} from '../game/data/townVendors';
import {
  canItemEquipInSlotKey,
  canPlaceInGrid,
  findFreeGridSpot,
  getDefaultEquipSlotKey,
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
import {
  CurrencyArtworkSvg,
  ItemArtworkSvg,
  PoeCurrencyTooltip,
  rarityBorderClass,
  rarityCellBg,
} from './ItemVisuals';
import {
  FloatingCursorAndTooltip,
  HeldCursorItem,
  PaperDollEquipment,
  POE_ROSETTE_TILE_BG,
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
  onSellItemsToVendor: (itemIds: string[]) => void;
  onBuyArcanistOffer: (offerId: string) => void;
}

interface PlacedArcanistOffer {
  offer: VendorCurrencyOffer;
  x: number;
  y: number;
  w: number;
  h: number;
}

function packArcanistOffers(offers: VendorCurrencyOffer[]): PlacedArcanistOffer[] {
  const occupied = new Set<string>();
  const placed: PlacedArcanistOffer[] = [];

  for (const offer of offers) {
    const w = offer.kind === 'slate' ? 2 : 1;
    const h = offer.kind === 'slate' ? 2 : 1;
    let found: { x: number; y: number } | null = null;

    outer: for (let y = 0; y <= VENDOR_BUY_ROWS - h; y++) {
      for (let x = 0; x <= VENDOR_BUY_COLS - w; x++) {
        let free = true;
        for (let dx = 0; dx < w && free; dx++) {
          for (let dy = 0; dy < h && free; dy++) {
            if (occupied.has(`${x + dx},${y + dy}`)) free = false;
          }
        }
        if (free) {
          found = { x, y };
          break outer;
        }
      }
    }

    if (!found) continue;
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        occupied.add(`${found.x + dx},${found.y + dy}`);
      }
    }
    placed.push({ offer, x: found.x, y: found.y, w, h });
  }

  return placed;
}

const VENDOR_CELL_SIZE = 38;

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
  onSellItemsToVendor,
  onBuyArcanistOffer,
}) => {
  const hubDef = isHideout ? EXILE_HIDEOUT : getTownForAct(townAct);
  const tabNames = normalizeStashTabNames(state.stashTabNames);
  const [stashTab, setStashTab] = useState<number>(0);
  const [editingTabIdx, setEditingTabIdx] = useState<number | null>(null);
  const [editingTabDraft, setEditingTabDraft] = useState<string>('');
  const [vendorTab, setVendorTab] = useState<'buy' | 'sell'>('buy');
  const [buyPage, setBuyPage] = useState<number>(0);
  const [offeredItems, setOfferedItems] = useState<GearItem[]>([]);
  const [held, setHeld] = useState<HeldCursorItem | null>(null);
  const [hoveredItem, setHoveredItem] = useState<GearItem | null>(null);
  const [hoveredOfferItemId, setHoveredOfferItemId] = useState<string | null>(null);
  const [hoveredBuyGear, setHoveredBuyGear] = useState<VendorGearOffer | null>(null);
  const [hoveredCustomTooltip, setHoveredCustomTooltip] = useState<React.ReactNode | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [notice, setNotice] = useState<string>('');

  // Reset transient vendor state when switching modal modes or tabs
  useEffect(() => {
    setBuyPage(0);
    setOfferedItems([]);
    setHeld(null);
    setHoveredItem(null);
    setHoveredOfferItemId(null);
    setHoveredBuyGear(null);
    setHoveredCustomTooltip(null);
    setNotice('');
  }, [mode]);

  const switchVendorTab = (nextTab: 'buy' | 'sell') => {
    if (nextTab === vendorTab) return;
    setVendorTab(nextTab);
    setOfferedItems([]);
    setHeld(null);
    setHoveredItem(null);
    setHoveredOfferItemId(null);
    setHoveredBuyGear(null);
    setHoveredCustomTooltip(null);
    setNotice('');
  };

  // Keep staged sell-offer items synced with actual inventory IDs
  const inventoryIdSet = useMemo(() => new Set(state.inventory.map((i) => i.id)), [state.inventory]);
  const activeOfferedItems = useMemo(
    () => offeredItems.filter((i) => inventoryIdSet.has(i.id)),
    [offeredItems, inventoryIdSet]
  );
  const offeredIdSet = useMemo(() => new Set(activeOfferedItems.map((i) => i.id)), [activeOfferedItems]);
  const visibleVendorInventory = useMemo(
    () => state.inventory.filter((i) => !offeredIdSet.has(i.id)),
    [state.inventory, offeredIdSet]
  );
  const batchSellOffer = useMemo(
    () => getVendorBatchSellOffer(activeOfferedItems),
    [activeOfferedItems]
  );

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
    setHoveredBuyGear(null);
    setHoveredCustomTooltip(null);
    setHoveredOfferItemId(null);
    setHoveredItem(item);
    if (e) setPointer({ x: e.clientX, y: e.clientY });
  };

  const handleHoverOfferItem = (item: GearItem | null, e?: React.MouseEvent) => {
    setHoveredBuyGear(null);
    setHoveredCustomTooltip(null);
    setHoveredItem(item);
    setHoveredOfferItemId(item ? item.id : null);
    if (e) setPointer({ x: e.clientX, y: e.clientY });
  };

  const handleHoverVendorStack = (stack: VendorOfferStack | null, e?: React.MouseEvent) => {
    setHoveredItem(null);
    setHoveredBuyGear(null);
    setHoveredOfferItemId(null);
    if (e) setPointer({ x: e.clientX, y: e.clientY });
    if (!stack) {
      setHoveredCustomTooltip(null);
      return;
    }
    setHoveredCustomTooltip(
      <PoeCurrencyTooltip
        title={stack.name}
        subtitle={stack.kind === 'gold' ? 'Town Currency' : 'Crafting Orb'}
        color={stack.color}
        amountLabel={`Vendor Offer: ${stack.amount.toLocaleString()}×`}
        description={stack.description}
        hintLines={[
          `Yielded by ${stack.sourceItemIds.length} offered item${stack.sourceItemIds.length === 1 ? '' : 's'}`,
          'Click ACCEPT to complete the trade',
        ]}
      />
    );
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
    const activeInv = mode === 'stash' ? state.inventory : visibleVendorInventory;
    const sz = getItemGridSize(held.item);
    const overlaps = getOverlappingItems(activeInv, gx, gy, sz.w, sz.h, held.item.id);
    if (overlaps.length > 1) {
      setNotice('Overlaps multiple items in Inventory.');
      return;
    }
    const swapped = overlaps.length === 1 ? overlaps[0] : null;
    arpgAudio.playForge(false);

    if (held.origin.kind === 'vendor_offer') {
      setOfferedItems((prev) => prev.filter((i) => i.id !== held.item.id));
    }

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
        const spot = findFreeGridSpot(
          mode === 'stash' ? state.inventory : visibleVendorInventory,
          currentEq,
          INVENTORY_COLS,
          INVENTORY_ROWS
        );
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

    if (held.origin.kind === 'vendor_offer') {
      setOfferedItems((prev) => prev.filter((i) => i.id !== held.item.id));
    }

    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment };
      let nextInv = [...cur.inventory];
      let nextStash = [...cur.stash];
      if (held.origin.kind === 'inventory' || held.origin.kind === 'vendor_offer') {
        nextInv = nextInv.filter((i) => i.id !== held.item.id);
      } else if (held.origin.kind === 'stash') {
        nextStash = nextStash.filter((i) => i.id !== held.item.id);
      } else {
        delete nextEq[held.origin.slotKey];
      }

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

  // === VENDOR SELL OFFER INTERACTIONS ===

  const addItemToOffer = (item: GearItem) => {
    if (offeredIdSet.has(item.id)) return;
    const spot = findFreeGridSpot(activeOfferedItems, item, VENDOR_SELL_COLS, VENDOR_SELL_ROWS);
    if (!spot) {
      setNotice('Your Offer grid (12×5) is full. Accept or remove items first.');
      return;
    }
    arpgAudio.playForge(false);
    setOfferedItems((prev) => [
      ...prev.filter((i) => inventoryIdSet.has(i.id)),
      { ...item, gridX: spot.x, gridY: spot.y },
    ]);
    setHoveredItem(null);
    setNotice('');
  };

  const removeItemFromOffer = (item: GearItem) => {
    arpgAudio.playForge(false);
    setOfferedItems((prev) => prev.filter((i) => i.id !== item.id));
    setHoveredItem(null);
    setHoveredOfferItemId(null);

    // Ensure the returning item does not overlap an item moved into its original inventory spot
    const originalInvItem = state.inventory.find((i) => i.id === item.id);
    if (originalInvItem) {
      const gx = originalInvItem.gridX ?? 0;
      const gy = originalInvItem.gridY ?? 0;
      const fitsOriginal = canPlaceInGrid(
        visibleVendorInventory,
        originalInvItem,
        gx,
        gy,
        INVENTORY_COLS,
        INVENTORY_ROWS,
        originalInvItem.id
      );
      if (!fitsOriginal) {
        const freeSpot = findFreeGridSpot(
          visibleVendorInventory,
          originalInvItem,
          INVENTORY_COLS,
          INVENTORY_ROWS,
          undefined,
          originalInvItem.id
        );
        if (freeSpot) {
          onUpdateGearBundle((cur) => ({
            ...cur,
            inventory: cur.inventory.map((i) =>
              i.id === originalInvItem.id ? { ...i, gridX: freeSpot.x, gridY: freeSpot.y } : i
            ),
          }));
        }
      }
    }
    setNotice('');
  };

  const handlePlaceInOfferCell = (gx: number, gy: number) => {
    if (!held) return;
    if (held.origin.kind === 'equipment') {
      setNotice('Unequip an item to your Inventory before offering it to the vendor.');
      return;
    }
    const sz = getItemGridSize(held.item);
    const overlaps = getOverlappingItems(activeOfferedItems, gx, gy, sz.w, sz.h, held.item.id);
    if (overlaps.length > 1) {
      setNotice('Overlaps multiple items in Your Offer.');
      return;
    }
    const swapped = overlaps.length === 1 ? overlaps[0] : null;
    arpgAudio.playForge(false);

    setOfferedItems((prev) => {
      const base = prev.filter(
        (i) => inventoryIdSet.has(i.id) && i.id !== held.item.id && (!swapped || i.id !== swapped.id)
      );
      return [...base, { ...held.item, gridX: gx, gridY: gy }];
    });

    if (swapped) {
      setHeld({
        item: swapped,
        origin: { kind: 'vendor_offer', x: swapped.gridX ?? 0, y: swapped.gridY ?? 0 },
      });
    } else {
      setHeld(null);
    }
    setNotice('');
  };

  const handleOfferAllLowRarity = () => {
    const candidates = visibleVendorInventory.filter(
      (i) => i.rarity === 'normal' || i.rarity === 'magic'
    );
    if (candidates.length === 0) {
      setNotice('No Normal or Magic items in Inventory to offer.');
      return;
    }
    const working = [...activeOfferedItems];
    let added = 0;
    for (const item of candidates) {
      const spot = findFreeGridSpot(working, item, VENDOR_SELL_COLS, VENDOR_SELL_ROWS);
      if (!spot) break;
      working.push({ ...item, gridX: spot.x, gridY: spot.y });
      added += 1;
    }
    if (added === 0) {
      setNotice('Your Offer grid (12×5) has no free space for more items.');
      return;
    }
    arpgAudio.playForge(false);
    setOfferedItems(working);
    setNotice(
      `Staged ${added} Normal/Magic item${added === 1 ? '' : 's'} into Your Offer — click ACCEPT to sell.`
    );
  };

  const handleAcceptSellOffer = () => {
    if (activeOfferedItems.length === 0) return;
    const count = activeOfferedItems.length;
    const summaryParts = [
      batchSellOffer.totalGold > 0 ? `+${batchSellOffer.totalGold.toLocaleString()}g` : null,
      ...batchSellOffer.stacks
        .filter((s) => s.kind === 'currency')
        .map((s) => `${s.amount}× ${s.shortLabel}`),
    ].filter(Boolean);

    onSellItemsToVendor(activeOfferedItems.map((i) => i.id));
    setOfferedItems([]);
    setHeld(null);
    setHoveredItem(null);
    setHoveredOfferItemId(null);
    setNotice(`Sold ${count} item${count === 1 ? '' : 's'} for ${summaryParts.join(' · ')}.`);
  };

  const handleCancelSellOffer = () => {
    if (activeOfferedItems.length > 0 || held) {
      // Re-normalize any inventory coordinates in case slots shifted while staged
      onUpdateGearBundle((cur) => ({
        ...cur,
        inventory: normalizeGridItems(cur.inventory, INVENTORY_COLS, INVENTORY_ROWS, false),
      }));
      setOfferedItems([]);
      setHeld(null);
      setHoveredItem(null);
      setHoveredOfferItemId(null);
      setNotice('Trade cancelled — offered items returned to Inventory.');
      return;
    }
    onClose();
  };

  const quickEquipFromInventory = (item: GearItem) => {
    const slotKey = getDefaultEquipSlotKey(item, state.equipment);
    const existing = state.equipment[slotKey];
    arpgAudio.playForge(false);
    onUpdateGearBundle((cur) => {
      const nextEq = { ...cur.equipment, [slotKey]: { ...item, gridX: undefined, gridY: undefined } };
      let nextInv = cur.inventory.filter((i) => i.id !== item.id);
      if (existing) {
        const spot = findFreeGridSpot(nextInv, existing, INVENTORY_COLS, INVENTORY_ROWS);
        if (spot) {
          nextInv = [...nextInv, { ...existing, gridX: spot.x, gridY: spot.y }];
        } else {
          // Put swapped item back in original slot if possible
          nextInv = [...nextInv, { ...existing, gridX: item.gridX ?? 0, gridY: item.gridY ?? 0 }];
        }
      }
      return { ...cur, equipment: nextEq, inventory: nextInv };
    });
    setHoveredItem(null);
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
                Stash · {hubDef.name}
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

  // ==================== MODE 2 & 3: POE SPATIAL VENDOR PURCHASE & SELL ====================
  const isGearVendor = mode === 'vendor_gear';
  const vendorName = isGearVendor ? hubDef.gearVendorName : hubDef.gemVendorName;
  const vendorShortName = vendorName.split(',')[0].trim();
  const vendorTitle = isGearVendor ? hubDef.gearVendorTitle : hubDef.gemVendorTitle;

  const availableArcanistOffers = ARCANIST_VENDOR_OFFERS.filter((o) => {
    if (o.kind === 'map' && !state.campaignCompleted && !isHideout) return false;
    return o.minAct <= townAct;
  });

  // Organize Buy pages cleanly (supports multiple pages for both Armorer and Arcanist)
  const gearBuyPages = useMemo(() => {
    const maxPage = gearOffers.reduce((acc, o) => Math.max(acc, o.page ?? 0), 1);
    const pages: { page: number; label: string; offers: VendorGearOffer[] }[] = [];
    for (let p = 0; p <= maxPage; p++) {
      const pageOffers = gearOffers.filter((o) => (o.page ?? 0) === p);
      if (p > 1 && pageOffers.length === 0) continue;
      const label =
        p === 0
          ? '1 · Arms & Armour'
          : p === 1
          ? '2 · Accessories & Curios'
          : `${p + 1} · Stock`;
      pages.push({ page: p, label, offers: pageOffers });
    }
    return pages;
  }, [gearOffers]);

  const arcanistBuyPages = useMemo(() => {
    const orbs = availableArcanistOffers.filter((o) => o.kind === 'currency');
    const relics = availableArcanistOffers.filter((o) => o.kind !== 'currency');
    return [
      { page: 0, label: '1 · Orbs & Glyphs', placed: packArcanistOffers(orbs) },
      { page: 1, label: '2 · Relics & Maps', placed: packArcanistOffers(relics) },
    ];
  }, [availableArcanistOffers]);

  const activeGearPageObj = gearBuyPages[Math.min(buyPage, Math.max(0, gearBuyPages.length - 1))] || gearBuyPages[0];
  const activeArcanistPageObj =
    arcanistBuyPages[Math.min(buyPage, Math.max(0, arcanistBuyPages.length - 1))] || arcanistBuyPages[0];

  const handleBuyGearFromGrid = (offer: VendorGearOffer) => {
    if (held) {
      setHeld(null);
      return;
    }
    if (state.gold < offer.goldCost) {
      setNotice(`Not enough gold for ${offer.item.name} (need ${offer.goldCost.toLocaleString()}g).`);
      return;
    }
    const spot = findFreeGridSpot(state.inventory, offer.item, INVENTORY_COLS, INVENTORY_ROWS);
    if (!spot) {
      setNotice('12×5 Inventory grid is full — sell or stash items first.');
      return;
    }
    onBuyVendorGear(offer.id);
    setHoveredBuyGear(null);
    setHoveredItem(null);
    setNotice(`Purchased ${offer.item.name} (-${offer.goldCost.toLocaleString()}g).`);
  };

  const handleBuyArcanistFromGrid = (offer: VendorCurrencyOffer) => {
    if (held) {
      setHeld(null);
      return;
    }
    if (state.gold < offer.goldCost) {
      setNotice(`Not enough gold for ${offer.label} (need ${offer.goldCost.toLocaleString()}g).`);
      return;
    }
    onBuyArcanistOffer(offer.id);
    setNotice(`Purchased ${offer.label} (-${offer.goldCost.toLocaleString()}g).`);
  };

  const buyGridWidthPx = VENDOR_BUY_COLS * VENDOR_CELL_SIZE;
  const buyGridHeightPx = VENDOR_BUY_ROWS * VENDOR_CELL_SIZE;
  const sellGridWidthPx = VENDOR_SELL_COLS * VENDOR_CELL_SIZE;
  const sellGridHeightPx = VENDOR_SELL_ROWS * VENDOR_CELL_SIZE;

  const tooltipHints = hoveredBuyGear
    ? [
        state.gold >= hoveredBuyGear.goldCost
          ? 'Left-Click or Ctrl+Click: Purchase into Inventory'
          : 'Insufficient Gold to Purchase',
      ]
    : vendorTab === 'sell'
    ? hoveredOfferItemId
      ? [
          'Left-Click: Pick up / Reposition',
          'Right-Click or Ctrl+Click: Return to Inventory',
        ]
      : [
          'Left-Click: Pick up / Place in Your Offer or Inventory',
          'Right-Click or Ctrl+Click: Quick Move to Your Offer',
        ]
    : [
        'Left-Click: Pick up / Place / Swap in Inventory',
        'Right-Click or Ctrl+Click: Equip Item',
      ];

  return (
    <div
      className="fixed inset-0 z-40 bg-black/76 flex items-center justify-center p-3"
      onContextMenu={(e) => {
        if (held) {
          e.preventDefault();
          setHeld(null);
        }
      }}
    >
      <div className="w-full max-w-[1140px] max-h-[94vh] bg-[#110E15] border border-[#6B5434] rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Top Vendor Header */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#17131E] border-b border-[#3A2E22] shrink-0 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isGearVendor ? (
                <ShoppingBag className="w-4 h-4 text-[#FBBF24] shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#C084FC] shrink-0" />
              )}
              <h2 className="font-display text-sm font-bold text-[#F5E6C8]">{vendorName}</h2>
              <span className="text-xs text-[#9E9589]">· {vendorTitle}</span>
            </div>
            <p className="text-[11px] text-[#B8AFA2] italic mt-0.5 truncate">“{hubDef.greeting}”</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {/* Buy / Sell Mode Toggle */}
            <div className="flex items-center gap-1 p-0.5 rounded bg-[#0E0B12] border border-[#3B2F22]">
              <button
                type="button"
                onClick={() => switchVendorTab('buy')}
                className={`px-3 py-1 text-xs font-display font-bold tracking-wide uppercase rounded-xs transition-colors ${
                  vendorTab === 'buy'
                    ? 'bg-gradient-to-b from-[#A98249] to-[#745529] text-[#120D07] shadow'
                    : 'text-[#C2B39B] hover:text-[#F5E6C8]'
                }`}
              >
                Purchase
              </button>
              <button
                type="button"
                onClick={() => switchVendorTab('sell')}
                className={`px-3 py-1 text-xs font-display font-bold tracking-wide uppercase rounded-xs transition-colors ${
                  vendorTab === 'sell'
                    ? 'bg-gradient-to-b from-[#A98249] to-[#745529] text-[#120D07] shadow'
                    : 'text-[#C2B39B] hover:text-[#F5E6C8]'
                }`}
              >
                Sell Items
              </button>
            </div>

            <span className="text-xs font-mono font-bold text-[#D4A853] tabular-nums flex items-center gap-1 px-2 py-1 rounded bg-[#15111B] border border-[#3A2F22]">
              <Coins className="w-3.5 h-3.5" />
              {state.gold.toLocaleString()}g
            </span>

            <button
              type="button"
              onClick={() => {
                setHeld(null);
                setOfferedItems([]);
                onClose();
              }}
              className="px-2.5 py-1 text-xs rounded bg-[#211C2C] border border-[#473A2B] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close [Esc]</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="mx-4 mt-2 px-3 py-1.5 rounded bg-[#1E1722] border border-[#8A6D3B]/70 text-xs text-[#FDE68A] shrink-0">
            {notice}
          </div>
        )}

        {/* Side-by-Side PoE Vendor Panel (Left) + Paper-Doll & 12x5 Inventory (Right) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* ==================== LEFT: ORNATE POE PURCHASE / SELL WINDOW ==================== */}
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[492px] bg-[#0D0A0E] border-2 border-[#6C5231] rounded-xs shadow-[0_8px_32px_rgba(0,0,0,0.85),inset_0_0_24px_rgba(0,0,0,0.7)] overflow-hidden">
              {/* Ornate Centered PoE Title Bar ("PURCHASE" or "SELL") */}
              <div className="relative flex items-center justify-center px-3 py-2 bg-gradient-to-b from-[#231B15] via-[#17120F] to-[#110D0C] border-b-2 border-[#4B3821]">
                {/* Left / Right Subtle Bronze Filigree Bars */}
                <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-[#7A5D37] to-[#9C7847] mr-2.5 opacity-80" />
                <div className="px-7 py-1 rounded-xs bg-gradient-to-b from-[#C79F64] via-[#946E3C] to-[#5E421F] border border-[#E5C58E] shadow-[0_2px_10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,241,204,0.45)]">
                  <span className="font-display text-xs font-extrabold tracking-[0.22em] uppercase text-[#191108] drop-shadow-[0_1px_0_rgba(255,232,185,0.4)]">
                    {vendorTab === 'buy' ? 'Purchase' : 'Sell'}
                  </span>
                </div>
                <div className="flex-1 h-[2px] bg-gradient-to-l from-transparent via-[#7A5D37] to-[#9C7847] ml-2.5 opacity-80" />

                {/* Corner Close Emblem (matches reference screenshot top-right X) */}
                <button
                  type="button"
                  onClick={() => {
                    setHeld(null);
                    setOfferedItems([]);
                    onClose();
                  }}
                  title="Close Vendor"
                  className="ml-2 w-6 h-6 rounded-full bg-gradient-to-b from-[#3A281A] to-[#1D130C] border border-[#946F3D] text-[#E6A15C] hover:text-[#FEF08A] hover:border-[#E5C58E] flex items-center justify-center shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* ---------- SUB-VIEW A: POE SPATIAL SELL WINDOW ---------- */}
              {vendorTab === 'sell' && (
                <div className="p-3 space-y-2.5">
                  {/* Top Section: <VENDOR>'S OFFER */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="font-display text-[11px] font-semibold tracking-[0.14em] uppercase text-[#C7A566]">
                        {vendorShortName}&apos;s Offer
                      </span>
                      <span className="text-[10px] font-mono text-[#9E917B] tabular-nums">
                        {batchSellOffer.totalGold > 0
                          ? `${batchSellOffer.totalGold.toLocaleString()}g + ${batchSellOffer.stacks
                              .filter((s) => s.kind === 'currency')
                              .reduce((sum, s) => sum + s.amount, 0)} Orbs`
                          : 'Place items below to appraise'}
                      </span>
                    </div>

                    {/* 12x5 Vendor Offer Grid (column-first stacks like PoE) */}
                    <div className="overflow-x-auto max-w-full">
                      <div
                        className="relative bg-[#080609] border border-[#544028] rounded-xs select-none overflow-hidden shadow-inner mx-auto"
                        style={{ width: sellGridWidthPx, height: sellGridHeightPx }}
                        onMouseLeave={() => handleHoverVendorStack(null)}
                      >
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            backgroundImage: POE_ROSETTE_TILE_BG,
                            backgroundSize: `${VENDOR_CELL_SIZE}px ${VENDOR_CELL_SIZE}px`,
                          }}
                        />

                        {batchSellOffer.stacks.map((stack, idx) => {
                          const col = Math.floor(idx / VENDOR_SELL_ROWS);
                          const row = idx % VENDOR_SELL_ROWS;
                          if (col >= VENDOR_SELL_COLS) return null;
                          const isLinkedToHovered =
                            Boolean(hoveredOfferItemId) &&
                            stack.sourceItemIds.includes(hoveredOfferItemId!);

                          return (
                            <div
                              key={stack.id}
                              onMouseEnter={(e) => handleHoverVendorStack(stack, e)}
                              onMouseMove={(e) => handleHoverVendorStack(stack, e)}
                              onMouseLeave={() => handleHoverVendorStack(null)}
                              style={{
                                left: col * VENDOR_CELL_SIZE + 1,
                                top: row * VENDOR_CELL_SIZE + 1,
                                width: VENDOR_CELL_SIZE - 2,
                                height: VENDOR_CELL_SIZE - 2,
                              }}
                              className={`absolute rounded-xs border p-0.5 flex items-center justify-center transition-all cursor-default ${
                                isLinkedToHovered
                                  ? 'border-[#FDE68A] ring-1 ring-[#FDE68A]/80 bg-[#3B2B14]/80 brightness-125 z-10'
                                  : 'border-[#7D633A]/85 bg-[radial-gradient(circle_at_center,rgba(180,136,64,0.22),rgba(14,11,18,0.92))] hover:border-[#D4A853]'
                              }`}
                            >
                              <CurrencyArtworkSvg
                                kind={stack.kind === 'gold' ? 'gold' : stack.currencyId || 'chaos'}
                                color={stack.color}
                                className="w-7 h-7 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                              />
                              <span className="absolute top-0.5 left-1 text-[10px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] leading-none tabular-nums">
                                {stack.amount >= 1000
                                  ? `${(stack.amount / 1000).toFixed(1)}k`
                                  : stack.amount}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Gothic Bronze Section Divider */}
                  <div className="h-[3px] bg-gradient-to-r from-[#231910] via-[#7A5E37] to-[#231910] rounded-full opacity-85" />

                  {/* Bottom Section: YOUR OFFER */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-0.5 gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[11px] font-semibold tracking-[0.14em] uppercase text-[#C7A566]">
                          Your Offer
                        </span>
                        <span className="text-[10px] font-mono text-[#8E859A]">
                          ({activeOfferedItems.length} item{activeOfferedItems.length === 1 ? '' : 's'})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleOfferAllLowRarity}
                        className="px-2 py-0.5 text-[10px] font-mono rounded-xs bg-[#1E1722] border border-[#5B4529] text-[#E6C78A] hover:border-[#D4A853] hover:text-[#FEF08A] transition-colors"
                        title="Stage all Normal and Magic items from Inventory into Your Offer"
                      >
                        + Offer Normal &amp; Magic
                      </button>
                    </div>

                    {/* 12x5 Interactive Player Offer Grid */}
                    <div className="overflow-x-auto max-w-full">
                      <SpatialItemGrid
                        items={activeOfferedItems}
                        cols={VENDOR_SELL_COLS}
                        rows={VENDOR_SELL_ROWS}
                        cellSize={VENDOR_CELL_SIZE}
                        ornateGrid
                        held={held}
                        onCellClick={handlePlaceInOfferCell}
                        onItemClick={(item, e) => {
                          setPointer({ x: e.clientX, y: e.clientY });
                          if (e.ctrlKey || e.shiftKey) {
                            removeItemFromOffer(item);
                            return;
                          }
                          setHeld({
                            item,
                            origin: {
                              kind: 'vendor_offer',
                              x: item.gridX ?? 0,
                              y: item.gridY ?? 0,
                            },
                          });
                          setHoveredItem(null);
                          setHoveredOfferItemId(null);
                        }}
                        onItemRightClick={(item) => {
                          if (held) {
                            setHeld(null);
                            return;
                          }
                          removeItemFromOffer(item);
                        }}
                        onHoverItem={handleHoverOfferItem}
                      />
                    </div>
                  </div>

                  {/* Ornate Bottom Action Bar: ACCEPT (Left) & CANCEL (Right) */}
                  <div className="pt-1.5 border-t border-[#3B2E1E] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeOfferedItems.length === 0}
                      onClick={handleAcceptSellOffer}
                      className={`min-w-[134px] py-1.5 px-4 rounded-xs font-display text-xs font-bold tracking-[0.2em] uppercase border-2 transition-all ${
                        activeOfferedItems.length > 0
                          ? 'bg-gradient-to-b from-[#4E2E16] via-[#341D0D] to-[#211107] border-[#B68D50] text-[#F7DFAC] hover:brightness-125 hover:border-[#FDE68A] shadow-[0_0_12px_rgba(212,168,83,0.28)] cursor-pointer'
                          : 'bg-[#171210] border-[#3A2D1F] text-[#66594A] cursor-not-allowed'
                      }`}
                    >
                      Accept
                    </button>

                    <span className="text-[10px] font-mono text-[#8E8272] text-center hidden sm:inline">
                      Ctrl+Click / Right-Click items to move
                    </span>

                    <button
                      type="button"
                      onClick={handleCancelSellOffer}
                      className="min-w-[134px] py-1.5 px-4 rounded-xs font-display text-xs font-bold tracking-[0.2em] uppercase border-2 bg-gradient-to-b from-[#3E2414] via-[#28160C] to-[#1A0E08] border-[#8B6A3B] text-[#E6CEA0] hover:brightness-120 hover:border-[#D4A853] cursor-pointer transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* ---------- SUB-VIEW B: POE SPATIAL MULTI-PAGE PURCHASE WINDOW ---------- */}
              {vendorTab === 'buy' && (
                <div className="p-3 space-y-2.5">
                  {/* Vendor Page Tabs + Refresh Action */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {(isGearVendor ? gearBuyPages : arcanistBuyPages).map((pg) => {
                        const count =
                          'offers' in pg ? pg.offers.length : pg.placed.length;
                        const active = buyPage === pg.page;
                        return (
                          <button
                            key={pg.page}
                            type="button"
                            onClick={() => setBuyPage(pg.page)}
                            className={`px-2.5 py-1 text-[11px] font-display font-semibold rounded-t border-t border-x transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#291F16] border-[#C69E5E] text-[#F5E6C8]'
                                : 'bg-[#141016] border-[#3B2E20] text-[#9E917B] hover:text-[#EDE7DA]'
                            }`}
                          >
                            {pg.label}{' '}
                            <span className="text-[10px] font-mono opacity-80">({count})</span>
                          </button>
                        );
                      })}
                    </div>

                    {isGearVendor && (
                      <button
                        type="button"
                        onClick={onRefreshVendorGear}
                        disabled={state.gold < 40}
                        className={`px-2.5 py-1 text-[11px] rounded-xs border flex items-center gap-1 transition-colors ${
                          state.gold >= 40
                            ? 'bg-[#211912] border-[#7D6138] text-[#F5E6C8] hover:border-[#D4A853]'
                            : 'bg-[#141118] border-[#2E2620] text-[#6E6459] cursor-not-allowed'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3 text-[#D4A853]" />
                        <span>Refresh (40g)</span>
                      </button>
                    )}
                  </div>

                  {/* 12x10 Spatial Purchase Grid */}
                  <div className="overflow-x-auto max-w-full">
                    <div
                      className="relative bg-[#080609] border border-[#544028] rounded-xs select-none overflow-hidden shadow-inner mx-auto"
                      style={{ width: buyGridWidthPx, height: buyGridHeightPx }}
                      onMouseLeave={() => {
                        setHoveredBuyGear(null);
                        setHoveredItem(null);
                        setHoveredCustomTooltip(null);
                      }}
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundImage: POE_ROSETTE_TILE_BG,
                          backgroundSize: `${VENDOR_CELL_SIZE}px ${VENDOR_CELL_SIZE}px`,
                        }}
                      />

                      {/* ARMORER GEAR OFFERS */}
                      {isGearVendor &&
                        activeGearPageObj &&
                        activeGearPageObj.offers.map((offer) => {
                          const sz = getItemGridSize(offer.item);
                          const canAfford = state.gold >= offer.goldCost;
                          return (
                            <div
                              key={offer.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBuyGearFromGrid(offer);
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleBuyGearFromGrid(offer);
                              }}
                              onMouseEnter={(e) => {
                                setPointer({ x: e.clientX, y: e.clientY });
                                setHoveredCustomTooltip(null);
                                setHoveredOfferItemId(null);
                                setHoveredBuyGear(offer);
                                setHoveredItem(offer.item);
                              }}
                              onMouseMove={(e) => {
                                setPointer({ x: e.clientX, y: e.clientY });
                              }}
                              onMouseLeave={() => {
                                setHoveredBuyGear(null);
                                setHoveredItem(null);
                              }}
                              style={{
                                left: offer.gridX * VENDOR_CELL_SIZE + 1,
                                top: offer.gridY * VENDOR_CELL_SIZE + 1,
                                width: sz.w * VENDOR_CELL_SIZE - 2,
                                height: sz.h * VENDOR_CELL_SIZE - 2,
                              }}
                              className={`absolute rounded-xs border cursor-pointer transition-all ${rarityBorderClass(
                                offer.item.rarity
                              )} ${rarityCellBg(offer.item.rarity)} ${
                                canAfford ? 'hover:brightness-125' : 'opacity-65 hover:opacity-90'
                              } flex items-center justify-center p-1 overflow-hidden`}
                            >
                              <ItemArtworkSvg
                                slot={offer.item.slot}
                                baseName={offer.item.baseName}
                                rarity={offer.item.rarity}
                                className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                              />
                              {offer.item.rarity === 'unique' &&
                                typeof offer.item.legendaryPotential === 'number' &&
                                offer.item.legendaryPotential > 0 && (
                                  <span className="absolute top-0.5 right-1 text-[9px] font-mono font-bold text-[#F59E0B] drop-shadow">
                                    {offer.item.legendaryPotential}LP
                                  </span>
                                )}
                              {offer.item.rarity === 'exalted' && (
                                <span className="absolute top-0.5 right-1 text-[8px] font-mono font-bold text-[#E9D5FF] drop-shadow">
                                  EX
                                </span>
                              )}
                              <span
                                className={`absolute bottom-0.5 left-0.5 px-1 rounded-[2px] bg-black/75 text-[9px] font-mono font-bold leading-tight tabular-nums ${
                                  canAfford ? 'text-[#FDE68A]' : 'text-[#F87171]'
                                }`}
                              >
                                {offer.goldCost}g
                              </span>
                            </div>
                          );
                        })}

                      {isGearVendor && (!activeGearPageObj || activeGearPageObj.offers.length === 0) && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-xs text-[#9E917B]">
                          <p>This page is sold out.</p>
                          <p className="text-[11px] mt-1 text-[#7B7062]">
                            Switch pages or click Refresh Stock (40g) for fresh wares.
                          </p>
                        </div>
                      )}

                      {/* ARCANIST ORBS & RELICS OFFERS */}
                      {!isGearVendor &&
                        activeArcanistPageObj &&
                        activeArcanistPageObj.placed.map(({ offer, x, y, w, h }) => {
                          const canAfford = state.gold >= offer.goldCost;
                          const ownedCount = offer.currencyId
                            ? state.currencies[offer.currencyId] || 0
                            : null;
                          const artKind =
                            offer.kind === 'currency' && offer.currencyId
                              ? offer.currencyId
                              : offer.kind === 'jewel'
                              ? 'jewel'
                              : offer.kind === 'slate'
                              ? 'slate'
                              : 'map';

                          const showTooltip = (e: React.MouseEvent) => {
                            setPointer({ x: e.clientX, y: e.clientY });
                            setHoveredItem(null);
                            setHoveredBuyGear(null);
                            setHoveredOfferItemId(null);
                            setHoveredCustomTooltip(
                              <PoeCurrencyTooltip
                                title={offer.label}
                                subtitle={
                                  offer.kind === 'currency'
                                    ? 'Currency Bundle'
                                    : offer.kind === 'jewel'
                                    ? 'Passive Web Jewel'
                                    : offer.kind === 'slate'
                                    ? 'Divinity Pedestal Slate'
                                    : 'Atlas Cartography'
                                }
                                color={offer.accentColor}
                                amountLabel={
                                  ownedCount !== null
                                    ? `Owned in Pouch: ${ownedCount.toLocaleString()}`
                                    : undefined
                                }
                                description={offer.description}
                                priceBar={{ goldCost: offer.goldCost, canAfford }}
                                hintLines={[
                                  canAfford
                                    ? 'Click or Right-Click: Purchase'
                                    : 'Insufficient Gold to Purchase',
                                ]}
                              />
                            );
                          };

                          return (
                            <div
                              key={offer.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBuyArcanistFromGrid(offer);
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleBuyArcanistFromGrid(offer);
                              }}
                              onMouseEnter={showTooltip}
                              onMouseMove={showTooltip}
                              onMouseLeave={() => setHoveredCustomTooltip(null)}
                              style={{
                                left: x * VENDOR_CELL_SIZE + 1,
                                top: y * VENDOR_CELL_SIZE + 1,
                                width: w * VENDOR_CELL_SIZE - 2,
                                height: h * VENDOR_CELL_SIZE - 2,
                                borderColor: `${offer.accentColor}B0`,
                              }}
                              className={`absolute rounded-xs border cursor-pointer transition-all bg-[radial-gradient(circle_at_center,rgba(196,154,84,0.16),rgba(14,11,20,0.94))] ${
                                canAfford ? 'hover:brightness-125' : 'opacity-65 hover:opacity-90'
                              } flex items-center justify-center p-1 overflow-hidden`}
                            >
                              <CurrencyArtworkSvg
                                kind={artKind}
                                color={offer.accentColor}
                                className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                              />
                              {offer.amount > 1 && (
                                <span className="absolute top-0.5 left-1 text-[10px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] leading-none">
                                  {offer.amount}
                                </span>
                              )}
                              <span
                                className={`absolute bottom-0.5 right-0.5 px-1 rounded-[2px] bg-black/80 text-[8px] font-mono font-bold leading-tight tabular-nums ${
                                  canAfford ? 'text-[#FDE68A]' : 'text-[#F87171]'
                                }`}
                              >
                                {offer.goldCost}g
                              </span>
                            </div>
                          );
                        })}

                      {!isGearVendor &&
                        (!activeArcanistPageObj || activeArcanistPageObj.placed.length === 0) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-xs text-[#9E917B]">
                            <p>No Relics or Maps unlocked in Act {townAct} yet.</p>
                            <p className="text-[11px] mt-1 text-[#7B7062]">
                              Progress to Act 2+ for Passive Jewels, Act 3+ for Divinity Slates, and Endgame for Atlas Maps.
                            </p>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Purchase Footer */}
                  <div className="pt-1 border-t border-[#3B2E1E] flex items-center justify-between text-[10px] font-mono text-[#9E917B]">
                    <span>Click any item to purchase · Hover for stats &amp; cost</span>
                    <button
                      type="button"
                      onClick={() => switchVendorTab('sell')}
                      className="text-[#D4A853] hover:text-[#FDE68A] underline underline-offset-2"
                    >
                      Switch to Sell Window →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ==================== RIGHT: PAPER-DOLL EQUIPMENT + 12x5 INVENTORY ==================== */}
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
                const spot = findFreeGridSpot(
                  visibleVendorInventory,
                  eq,
                  INVENTORY_COLS,
                  INVENTORY_ROWS
                );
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

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#A89E8E]">
                <span>
                  Exile Inventory (12×5) · {visibleVendorInventory.length} item
                  {visibleVendorInventory.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHeld(null);
                    onUpdateGearBundle((cur) => ({
                      ...cur,
                      inventory: normalizeGridItems(
                        cur.inventory.map((i) => ({ ...i, gridX: undefined, gridY: undefined })),
                        INVENTORY_COLS,
                        INVENTORY_ROWS,
                        false
                      ),
                    }));
                  }}
                  className="px-2 py-0.5 text-[10px] rounded bg-[#1B1726] border border-[#3B2E22] text-[#D4A853] hover:border-[#D4A853] flex items-center gap-1"
                >
                  <ArrowDownUp className="w-3 h-3" />
                  <span>Pack Inventory</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <SpatialItemGrid
                  items={visibleVendorInventory}
                  cols={INVENTORY_COLS}
                  rows={INVENTORY_ROWS}
                  cellSize={VENDOR_CELL_SIZE}
                  ornateGrid
                  held={held}
                  onCellClick={handlePlaceInInventoryCell}
                  onItemClick={(item, e) => {
                    setPointer({ x: e.clientX, y: e.clientY });
                    if (vendorTab === 'sell' && (e.ctrlKey || e.shiftKey)) {
                      addItemToOffer(item);
                      return;
                    }
                    if (vendorTab === 'buy' && (e.ctrlKey || e.shiftKey)) {
                      quickEquipFromInventory(item);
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
                    if (vendorTab === 'sell') {
                      addItemToOffer(item);
                    } else {
                      quickEquipFromInventory(item);
                    }
                  }}
                  onHoverItem={handleHover}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-[#8E859A]">
                <span>
                  {vendorTab === 'sell'
                    ? 'Right-Click / Ctrl+Click: Stage item into Your Offer'
                    : 'Right-Click / Ctrl+Click: Quick Equip'}
                </span>
                <span>Left-Click: Pick up / Place</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <FloatingCursorAndTooltip
        held={held}
        hoveredItem={hoveredItem}
        pointer={pointer}
        cellSize={VENDOR_CELL_SIZE}
        tooltipHints={tooltipHints}
        tooltipPriceBar={
          hoveredBuyGear
            ? {
                goldCost: hoveredBuyGear.goldCost,
                canAfford: state.gold >= hoveredBuyGear.goldCost,
              }
            : undefined
        }
        customTooltip={hoveredCustomTooltip}
      />
    </div>
  );
};
