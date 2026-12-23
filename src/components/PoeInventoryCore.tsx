import React, { useMemo, useState } from 'react';
import paperdollReliefBg from '../assets/images/paperdoll_gothic_relief_1797979910896.jpg';
import {
  canItemEquipInSlotKey,
  getItemGridSize,
  getOverlappingItems,
  INVENTORY_COLS,
  INVENTORY_ROWS,
} from '../game/inventoryGrid';
import { EquipSlot, EquipSlotKey, FlaskHudState, GearItem } from '../game/types';
import {
  FlaskArtworkSvg,
  ItemArtworkSvg,
  PoeItemTooltip,
  rarityBorderClass,
  rarityCellBg,
} from './ItemVisuals';

export type HeldItemOrigin =
  | { kind: 'inventory'; x: number; y: number }
  | { kind: 'stash'; x: number; y: number; tab: number }
  | { kind: 'equipment'; slotKey: EquipSlotKey }
  | { kind: 'vendor_offer'; x: number; y: number };

export interface HeldCursorItem {
  item: GearItem;
  origin: HeldItemOrigin;
}

interface PaperDollEquipmentProps {
  equipment: Partial<Record<EquipSlotKey, GearItem>>;
  flasks: FlaskHudState[];
  held: HeldCursorItem | null;
  onClickSlot: (slotKey: EquipSlotKey, e: React.MouseEvent) => void;
  onRightClickSlot: (slotKey: EquipSlotKey, e: React.MouseEvent) => void;
  onHoverItem: (item: GearItem | null, e?: React.MouseEvent) => void;
}

interface SlotBoxConfig {
  slotKey: EquipSlotKey;
  equipSlot: EquipSlot;
  label: string;
  style: React.CSSProperties;
}

// Exact Path of Exile Paper-Doll Silhouette Coordinates (matches reference screenshot!)
const PAPER_DOLL_SLOTS: SlotBoxConfig[] = [
  // Left Tall Weapon (2x4)
  {
    slotKey: 'weapon',
    equipSlot: 'weapon',
    label: 'Weapon',
    style: { left: '5%', top: '6%', width: '21%', height: '48%' },
  },
  // Right Tall Off-Hand (2x4)
  {
    slotKey: 'offhand',
    equipSlot: 'offhand',
    label: 'Off-Hand',
    style: { right: '5%', top: '6%', width: '21%', height: '48%' },
  },
  // Center Top Helm (2x2)
  {
    slotKey: 'helm',
    equipSlot: 'helm',
    label: 'Helm',
    style: { left: '39.5%', top: '3%', width: '21%', height: '24%' },
  },
  // Center Body Armor (2x3)
  {
    slotKey: 'body',
    equipSlot: 'body',
    label: 'Body',
    style: { left: '39.5%', top: '29.5%', width: '21%', height: '35%' },
  },
  // Center Belt (2x1)
  {
    slotKey: 'belt',
    equipSlot: 'belt',
    label: 'Belt',
    style: { left: '39.5%', top: '67%', width: '21%', height: '11.5%' },
  },
  // Left Ring (1x1)
  {
    slotKey: 'ring',
    equipSlot: 'ring',
    label: 'Ring',
    style: { left: '28%', top: '40%', width: '9.5%', height: '12%' },
  },
  // Right Amulet (1x1)
  {
    slotKey: 'amulet',
    equipSlot: 'amulet',
    label: 'Amulet',
    style: { right: '28%', top: '26%', width: '9.5%', height: '12%' },
  },
  // Right Ring (1x1)
  {
    slotKey: 'ring2',
    equipSlot: 'ring',
    label: 'Ring',
    style: { right: '28%', top: '40%', width: '9.5%', height: '12%' },
  },
  // Bottom-Left Gloves (2x2)
  {
    slotKey: 'gloves',
    equipSlot: 'gloves',
    label: 'Gloves',
    style: { left: '16.5%', top: '56.5%', width: '21%', height: '22%' },
  },
  // Bottom-Right Boots (2x2)
  {
    slotKey: 'boots',
    equipSlot: 'boots',
    label: 'Boots',
    style: { right: '16.5%', top: '56.5%', width: '21%', height: '22%' },
  },
];

export const PaperDollEquipment: React.FC<PaperDollEquipmentProps> = ({
  equipment,
  flasks,
  held,
  onClickSlot,
  onRightClickSlot,
  onHoverItem,
}) => {
  return (
    <div className="relative w-full h-[328px] rounded-md border border-[#5B4D38] bg-[#0F0D14] overflow-hidden select-none shrink-0 shadow-inner">
      {/* Gothic Stone Bas-Relief Mural Backdrop (Skeletal King & Veiled Sentinel) */}
      <img
        src={paperdollReliefBg}
        alt="Gothic equipment relief"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,10,18,0.48)_20%,rgba(8,7,12,0.82)_100%)] pointer-events-none" />

      {/* Ornate Inner Corner Filigree Frame */}
      <div className="absolute inset-1.5 border border-[#8A7148]/35 pointer-events-none rounded-xs" />

      {/* 10 Path of Exile Paper-Doll Equipment Slots */}
      {PAPER_DOLL_SLOTS.map((cfg) => {
        const eq = equipment[cfg.slotKey];
        const canAcceptHeld = held ? canItemEquipInSlotKey(held.item, cfg.slotKey) : false;
        const isHeldInvalid = Boolean(held && !canAcceptHeld);

        return (
          <button
            key={cfg.slotKey}
            type="button"
            style={cfg.style}
            onClick={(e) => onClickSlot(cfg.slotKey, e)}
            onContextMenu={(e) => {
              e.preventDefault();
              onRightClickSlot(cfg.slotKey, e);
            }}
            onMouseEnter={(e) => onHoverItem(eq || null, e)}
            onMouseMove={(e) => eq && onHoverItem(eq, e)}
            onMouseLeave={() => onHoverItem(null)}
            className={`absolute rounded-xs border transition-colors flex items-center justify-center p-1 overflow-hidden ${
              canAcceptHeld
                ? 'border-[#4ADE80] bg-[#143322]/75 ring-1 ring-[#4ADE80]/60'
                : eq
                ? `${rarityBorderClass(eq.rarity)} ${rarityCellBg(eq.rarity)} hover:brightness-115`
                : isHeldInvalid
                ? 'border-[#332B40]/60 bg-[#0B0910]/85 opacity-60'
                : 'border-[#5D4E3B]/75 bg-[#0A090F]/82 hover:border-[#D4A853]/80'
            }`}
          >
            {eq ? (
              <>
                <ItemArtworkSvg
                  slot={eq.slot}
                  baseName={eq.baseName}
                  rarity={eq.rarity}
                  className="w-full h-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                />
                {eq.rarity === 'unique' && typeof eq.legendaryPotential === 'number' && eq.legendaryPotential > 0 && (
                  <span className="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-[#F59E0B] drop-shadow">
                    {eq.legendaryPotential}LP
                  </span>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center opacity-30 pointer-events-none">
                <ItemArtworkSvg
                  slot={cfg.equipSlot}
                  baseName={cfg.label}
                  rarity="normal"
                  className="w-7 h-7 max-w-full max-h-full grayscale"
                />
                {cfg.slotKey !== 'ring' && cfg.slotKey !== 'ring2' && cfg.slotKey !== 'amulet' && (
                  <span className="text-[9px] font-display text-[#C8BEAE] mt-0.5 tracking-wide">
                    {cfg.label}
                  </span>
                )}
              </div>
            )}
          </button>
        );
      })}

      {/* Ornate Gothic Flask Belt Tray (Bottom Center, matching PoE Screenshot!) */}
      <div
        className="absolute bottom-[3.5%] left-1/2 -translate-x-1/2 h-[17%] px-2 py-1 rounded-xs border border-[#7D6641]/80 bg-[#0B0910]/90 flex items-center gap-1.5 shadow-lg"
        title="Equipped Belt Flasks (Refilled in Town & Hideout)"
      >
        {flasks.map((fl) => (
          <div
            key={fl.id}
            className="relative w-8 h-full rounded-xs border border-[#3B324A] bg-[#120F1A] flex items-center justify-center p-0.5"
            title={`${fl.name} [${fl.key}] — ${fl.charges}/${fl.maxCharges}`}
          >
            <FlaskArtworkSvg flask={fl} className="w-full h-full" />
            <span className="absolute top-0 left-0.5 text-[8px] font-mono text-[#D4A853]/85">
              {fl.key}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Subtle etched obsidian gothic rosette cell tile matching Path of Exile inventory/vendor grids
export const POE_ROSETTE_TILE_BG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 38 38">
    <rect x="0.5" y="0.5" width="37" height="37" fill="#09070B" stroke="#2D241C" stroke-width="1"/>
    <circle cx="19" cy="19" r="9.5" fill="none" stroke="#1E1813" stroke-width="1"/>
    <circle cx="19" cy="19" r="4" fill="none" stroke="#1A1511" stroke-width="1"/>
    <path d="M19 6 L19 10 M19 28 L19 32 M6 19 L10 19 M28 19 L32 19 M10 10 L13 13 M25 25 L28 28 M28 10 L25 13 M13 25 L10 28" stroke="#1B1611" stroke-width="1"/>
  </svg>`
)}")`;

interface SpatialItemGridProps {
  items: GearItem[];
  cols: number;
  rows: number;
  cellSize: number;
  stashTab?: number;
  ornateGrid?: boolean;
  held: HeldCursorItem | null;
  onCellClick: (gx: number, gy: number, e: React.MouseEvent) => void;
  onItemClick: (item: GearItem, e: React.MouseEvent) => void;
  onItemRightClick: (item: GearItem, e: React.MouseEvent) => void;
  onHoverItem: (item: GearItem | null, e?: React.MouseEvent) => void;
}

export const SpatialItemGrid: React.FC<SpatialItemGridProps> = ({
  items,
  cols,
  rows,
  cellSize,
  stashTab,
  ornateGrid = false,
  held,
  onCellClick,
  onItemClick,
  onItemRightClick,
  onHoverItem,
}) => {
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);

  const visibleItems = useMemo(() => {
    if (typeof stashTab === 'number') {
      return items.filter((it) => (it.stashTab ?? 0) === stashTab);
    }
    return items;
  }, [items, stashTab]);

  // Calculate preview highlight when holding an item on cursor
  const placementPreview = useMemo(() => {
    if (!held || !hoverCell) return null;
    const sz = getItemGridSize(held.item);
    const gx = Math.max(0, Math.min(cols - sz.w, hoverCell.x - Math.floor((sz.w - 1) / 2)));
    const gy = Math.max(0, Math.min(rows - sz.h, hoverCell.y - Math.floor((sz.h - 1) / 2)));
    const overlaps = getOverlappingItems(items, gx, gy, sz.w, sz.h, held.item.id, stashTab);
    const valid = overlaps.length <= 1; // 0 = empty drop, 1 = authentic PoE 1-for-1 swap!
    return { gx, gy, w: sz.w, h: sz.h, valid, isSwap: overlaps.length === 1 };
  }, [held, hoverCell, cols, rows, items, stashTab]);

  const widthPx = cols * cellSize;
  const heightPx = rows * cellSize;

  return (
    <div
      className={`relative bg-[#07060A] border ${
        ornateGrid ? 'border-[#544028]' : 'border-[#5B4D38]'
      } rounded-xs select-none overflow-hidden shadow-inner mx-auto`}
      style={{ width: widthPx, height: heightPx }}
      onMouseLeave={() => {
        setHoverCell(null);
        onHoverItem(null);
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const cx = Math.floor((e.clientX - rect.left) / cellSize);
        const cy = Math.floor((e.clientY - rect.top) / cellSize);
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
          setHoverCell({ x: cx, y: cy });
        } else {
          setHoverCell(null);
        }
      }}
      onClick={(e) => {
        if (!held) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const cx = Math.floor((e.clientX - rect.left) / cellSize);
        const cy = Math.floor((e.clientY - rect.top) / cellSize);
        if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
        const sz = getItemGridSize(held.item);
        const gx = Math.max(0, Math.min(cols - sz.w, cx - Math.floor((sz.w - 1) / 2)));
        const gy = Math.max(0, Math.min(rows - sz.h, cy - Math.floor((sz.h - 1) / 2)));
        onCellClick(gx, gy, e);
      }}
    >
      {/* Background Etched Obsidian Grid Lines */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={
          ornateGrid
            ? {
                backgroundImage: POE_ROSETTE_TILE_BG,
                backgroundSize: `${cellSize}px ${cellSize}px`,
              }
            : {
                backgroundImage:
                  'linear-gradient(to right, rgba(72, 62, 86, 0.42) 1px, transparent 1px), linear-gradient(to bottom, rgba(72, 62, 86, 0.42) 1px, transparent 1px)',
                backgroundSize: `${cellSize}px ${cellSize}px`,
              }
        }
      />

      {/* Placement Validity Ghost Preview */}
      {placementPreview && (
        <div
          className={`absolute pointer-events-none z-10 border transition-colors ${
            placementPreview.valid
              ? placementPreview.isSwap
                ? 'bg-[#D4A853]/28 border-[#FDE68A]'
                : 'bg-[#22C55E]/28 border-[#4ADE80]'
              : 'bg-[#EF4444]/32 border-[#F87171]'
          }`}
          style={{
            left: placementPreview.gx * cellSize + 1,
            top: placementPreview.gy * cellSize + 1,
            width: placementPreview.w * cellSize - 2,
            height: placementPreview.h * cellSize - 2,
          }}
        />
      )}

      {/* Placed Multi-Cell Items */}
      {visibleItems.map((item) => {
        const sz = getItemGridSize(item);
        const gx = item.gridX ?? 0;
        const gy = item.gridY ?? 0;
        const isHeldSelf = held?.item.id === item.id;
        return (
          <div
            key={item.id}
            onClick={(e) => {
              if (held) return; // Let outer grid handle drop/swap!
              e.stopPropagation();
              onItemClick(item, e);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onItemRightClick(item, e);
            }}
            onMouseEnter={(e) => onHoverItem(item, e)}
            onMouseMove={(e) => onHoverItem(item, e)}
            onMouseLeave={() => onHoverItem(null)}
            style={{
              left: gx * cellSize + 1,
              top: gy * cellSize + 1,
              width: sz.w * cellSize - 2,
              height: sz.h * cellSize - 2,
            }}
            className={`absolute rounded-xs border cursor-pointer transition-transform ${rarityBorderClass(
              item.rarity
            )} ${rarityCellBg(item.rarity)} ${
              isHeldSelf ? 'opacity-30 pointer-events-none' : 'hover:brightness-120'
            } flex items-center justify-center p-1 overflow-hidden`}
          >
            <ItemArtworkSvg
              slot={item.slot}
              baseName={item.baseName}
              rarity={item.rarity}
              className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            />
            {item.rarity === 'unique' && typeof item.legendaryPotential === 'number' && item.legendaryPotential > 0 && (
              <span className="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-[#F59E0B] drop-shadow">
                {item.legendaryPotential}LP
              </span>
            )}
            {item.rarity === 'exalted' && (
              <span className="absolute top-0.5 right-1 text-[8px] font-mono font-bold text-[#E9D5FF] drop-shadow">
                EX
              </span>
            )}
            {item.corrupted && (
              <span className="absolute bottom-0.5 left-1 text-[8px] font-mono font-bold text-[#F87171] drop-shadow">
                C
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

/**
 * Floating Cursor Ghost + Smart Viewport-Clamped Tooltip
 */
export const FloatingCursorAndTooltip: React.FC<{
  held: HeldCursorItem | null;
  hoveredItem: GearItem | null;
  pointer: { x: number; y: number };
  cellSize?: number;
  tooltipHints?: string[];
  tooltipPriceBar?: { goldCost: number; canAfford: boolean };
  customTooltip?: React.ReactNode;
}> = ({ held, hoveredItem, pointer, cellSize = 40, tooltipHints, tooltipPriceBar, customTooltip }) => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  const tooltipLeft = pointer.x + 22 + 300 > vw ? Math.max(12, pointer.x - 310) : pointer.x + 22;
  const tooltipTop = Math.max(12, Math.min(vh - 340, pointer.y - 24));

  return (
    <>
      {!held && customTooltip && (
        <div
          className="fixed z-[90] pointer-events-none"
          style={{ left: tooltipLeft, top: tooltipTop }}
        >
          {customTooltip}
        </div>
      )}

      {!held && !customTooltip && hoveredItem && (
        <div
          className="fixed z-[90] pointer-events-none"
          style={{ left: tooltipLeft, top: tooltipTop }}
        >
          <PoeItemTooltip item={hoveredItem} hintLines={tooltipHints} priceBar={tooltipPriceBar} />
        </div>
      )}

      {held && (() => {
        const sz = getItemGridSize(held.item);
        const w = sz.w * cellSize;
        const h = sz.h * cellSize;
        return (
          <div
            className={`fixed z-[95] pointer-events-none rounded-xs border-2 ${rarityBorderClass(
              held.item.rarity
            )} ${rarityCellBg(held.item.rarity)} shadow-2xl flex items-center justify-center p-1`}
            style={{
              left: pointer.x - w / 2,
              top: pointer.y - h / 2,
              width: w,
              height: h,
            }}
          >
            <ItemArtworkSvg
              slot={held.item.slot}
              baseName={held.item.baseName}
              rarity={held.item.rarity}
              className="w-full h-full drop-shadow"
            />
          </div>
        );
      })()}
    </>
  );
};

export const INVENTORY_DEFAULT_DIMS = { cols: INVENTORY_COLS, rows: INVENTORY_ROWS };
