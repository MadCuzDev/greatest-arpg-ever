import { EquipSlotKey, GearItem } from './types';

export const INVENTORY_COLS = 12;
export const INVENTORY_ROWS = 5;

export const STASH_COLS = 12;
export const STASH_ROWS = 12;

export const STASH_TAB_NAMES = ['1', '2', '3', '4'] as const;

export function normalizeStashTabNames(raw?: string[]): string[] {
  return STASH_TAB_NAMES.map((fallback, idx) => {
    const candidate = typeof raw?.[idx] === 'string' ? raw[idx].trim().slice(0, 20) : '';
    return candidate.length > 0 ? candidate : fallback;
  });
}

export interface ItemGridSize {
  w: number;
  h: number;
}

/**
 * Path of Exile spatial grid dimensions per item slot & base type.
 */
export function getItemGridSize(item: Pick<GearItem, 'slot' | 'baseName'>): ItemGridSize {
  switch (item.slot) {
    case 'weapon': {
      const lower = item.baseName.toLowerCase();
      if (lower.includes('dagger') || lower.includes('sceptre') || lower.includes('wand') || lower.includes('rod')) {
        return { w: 1, h: 3 };
      }
      return { w: 2, h: 3 };
    }
    case 'offhand': {
      const lower = item.baseName.toLowerCase();
      if (lower.includes('focus') || lower.includes('censer')) {
        return { w: 2, h: 2 };
      }
      return { w: 2, h: 3 };
    }
    case 'body':
      return { w: 2, h: 3 };
    case 'helm':
    case 'gloves':
    case 'boots':
      return { w: 2, h: 2 };
    case 'belt':
      return { w: 2, h: 1 };
    case 'amulet':
    case 'ring':
    default:
      return { w: 1, h: 1 };
  }
}

export function canItemEquipInSlotKey(item: GearItem, slotKey: EquipSlotKey): boolean {
  if (slotKey === 'ring' || slotKey === 'ring2') {
    return item.slot === 'ring';
  }
  return item.slot === slotKey;
}

export function getDefaultEquipSlotKey(
  item: GearItem,
  equipment: Partial<Record<EquipSlotKey, GearItem>>
): EquipSlotKey {
  if (item.slot === 'ring') {
    if (!equipment.ring) return 'ring';
    if (!equipment.ring2) return 'ring2';
    return 'ring';
  }
  return item.slot;
}

export function getOverlappingItems(
  items: GearItem[],
  x: number,
  y: number,
  w: number,
  h: number,
  ignoreId?: string,
  stashTab?: number
): GearItem[] {
  const hits: GearItem[] = [];
  for (const it of items) {
    if (it.id === ignoreId) continue;
    if (typeof stashTab === 'number' && (it.stashTab ?? 0) !== stashTab) continue;
    if (typeof it.gridX !== 'number' || typeof it.gridY !== 'number') continue;
    const sz = getItemGridSize(it);
    const overlaps =
      x < it.gridX + sz.w &&
      x + w > it.gridX &&
      y < it.gridY + sz.h &&
      y + h > it.gridY;
    if (overlaps) hits.push(it);
  }
  return hits;
}

export function canPlaceInGrid(
  items: GearItem[],
  item: Pick<GearItem, 'id' | 'slot' | 'baseName'>,
  x: number,
  y: number,
  cols: number,
  rows: number,
  ignoreId?: string,
  stashTab?: number
): boolean {
  const sz = getItemGridSize(item);
  if (x < 0 || y < 0 || x + sz.w > cols || y + sz.h > rows) return false;
  return getOverlappingItems(items, x, y, sz.w, sz.h, ignoreId, stashTab).length === 0;
}

/**
 * Column-first scan just like Path of Exile (fills top-to-bottom, left-to-right).
 */
export function findFreeGridSpot(
  items: GearItem[],
  item: Pick<GearItem, 'id' | 'slot' | 'baseName'>,
  cols: number,
  rows: number,
  stashTab?: number,
  ignoreId?: string
): { x: number; y: number } | null {
  const sz = getItemGridSize(item);
  for (let x = 0; x <= cols - sz.w; x++) {
    for (let y = 0; y <= rows - sz.h; y++) {
      if (getOverlappingItems(items, x, y, sz.w, sz.h, ignoreId, stashTab).length === 0) {
        return { x, y };
      }
    }
  }
  return null;
}

/**
 * Adds an item into a spatial grid if space exists. Returns updated list or null if grid is full.
 */
export function tryAddItemToGrid(
  items: GearItem[],
  item: GearItem,
  cols: number,
  rows: number,
  stashTab?: number
): GearItem[] | null {
  const spot = findFreeGridSpot(items, item, cols, rows, stashTab);
  if (!spot) return null;
  const placed: GearItem = {
    ...item,
    gridX: spot.x,
    gridY: spot.y,
    ...(typeof stashTab === 'number' ? { stashTab } : { stashTab: undefined }),
  };
  return [...items, placed];
}

/**
 * Ensures all existing items in an inventory or stash array have valid, non-overlapping grid coordinates.
 */
export function normalizeGridItems(
  items: GearItem[],
  cols: number,
  rows: number,
  isStash = false
): GearItem[] {
  const placed: GearItem[] = [];
  for (const raw of items) {
    const tab = isStash ? Math.max(0, Math.min(STASH_TAB_NAMES.length - 1, raw.stashTab ?? 0)) : undefined;
    const hasCoords = typeof raw.gridX === 'number' && typeof raw.gridY === 'number';
    if (
      hasCoords &&
      canPlaceInGrid(placed, raw, raw.gridX!, raw.gridY!, cols, rows, undefined, tab)
    ) {
      placed.push({ ...raw, ...(isStash ? { stashTab: tab } : {}) });
      continue;
    }

    if (isStash) {
      let found: { x: number; y: number; tab: number } | null = null;
      for (let tOffset = 0; tOffset < STASH_TAB_NAMES.length; tOffset++) {
        const tryTab = ((tab ?? 0) + tOffset) % STASH_TAB_NAMES.length;
        const spot = findFreeGridSpot(placed, raw, cols, rows, tryTab);
        if (spot) {
          found = { ...spot, tab: tryTab };
          break;
        }
      }
      if (found) {
        placed.push({ ...raw, gridX: found.x, gridY: found.y, stashTab: found.tab });
      }
    } else {
      const spot = findFreeGridSpot(placed, raw, cols, rows);
      if (spot) {
        placed.push({ ...raw, gridX: spot.x, gridY: spot.y });
      }
    }
  }
  return placed;
}
