import { CurrencyId, EquipSlot, GearItem } from '../types';
import { generateDroppedItem } from './items';

export interface VendorGearOffer {
  id: string;
  item: GearItem;
  goldCost: number;
}

export interface VendorCurrencyOffer {
  id: string;
  kind: 'currency' | 'jewel' | 'slate' | 'map';
  currencyId?: CurrencyId;
  amount: number;
  label: string;
  description: string;
  goldCost: number;
  minAct: 1 | 2 | 3 | 4;
  requiresCampaignComplete?: boolean;
  accentColor: string;
}

const SLOTS_ORDER: EquipSlot[] = ['weapon', 'offhand', 'helm', 'body', 'belt', 'gloves', 'boots', 'amulet', 'ring'];

export function computeGearBuyPrice(item: GearItem): number {
  const base = 35 + item.itemLevel * 12;
  const rarityMult =
    item.rarity === 'unique' || item.rarity === 'legendary'
      ? 5.5
      : item.rarity === 'exalted'
      ? 3.4
      : item.rarity === 'rare'
      ? 2.1
      : item.rarity === 'magic'
      ? 1.35
      : 1;
  return Math.round(base * rarityMult);
}

export interface VendorSellQuote {
  gold: number;
  currency?: { id: CurrencyId; amount: number; label: string };
}

/**
 * Authentic Path of Exile Vendor Recipe valuation:
 * - Normal items -> Gold + Transmutation Orb
 * - Magic items -> Gold + Alteration Orb
 * - Rare items -> Gold + Alchemy / Chaos Orb
 * - Exalted items -> Gold + Chaos Orb x2 + Glyph of Upgrade
 * - Unique / Legendary -> High Gold + Chaos Orb x3
 */
export function getVendorSellQuote(item: GearItem): VendorSellQuote {
  const lvBonus = Math.round(item.itemLevel * 2.5);
  if (item.rarity === 'unique' || item.rarity === 'legendary') {
    return {
      gold: 110 + lvBonus * 2,
      currency: { id: 'chaos', amount: 2, label: '2× Chaos Orb' },
    };
  }
  if (item.rarity === 'exalted') {
    return {
      gold: 75 + lvBonus * 2,
      currency: { id: 'upgrade_glyph', amount: 1, label: '1× Upgrade Glyph' },
    };
  }
  if (item.rarity === 'rare') {
    return {
      gold: 36 + lvBonus,
      currency: { id: 'chaos', amount: 1, label: '1× Chaos Orb' },
    };
  }
  if (item.rarity === 'magic') {
    return {
      gold: 18 + Math.round(lvBonus * 0.6),
      currency: { id: 'alteration', amount: 1, label: '1× Alteration Orb' },
    };
  }
  return {
    gold: 10 + Math.round(lvBonus * 0.4),
    currency: { id: 'transmute', amount: 1, label: '1× Transmutation Orb' },
  };
}

export function generateVendorGearStock(act: 1 | 2 | 3 | 4, playerLevel: number): VendorGearOffer[] {
  const actMinLv = act === 1 ? 3 : act === 2 ? 14 : act === 3 ? 25 : 36;
  const actMaxLv = act === 1 ? 12 : act === 2 ? 23 : act === 3 ? 34 : Math.max(46, playerLevel + 2);
  const stockLevel = Math.max(actMinLv, Math.min(actMaxLv, Math.max(actMinLv, playerLevel)));

  const offers: VendorGearOffer[] = [];
  for (let i = 0; i < SLOTS_ORDER.length; i++) {
    const slot = SLOTS_ORDER[i];
    const rollRarityBonus = i % 3 === 0 ? 220 : 110;
    const exaltedBonus = act >= 3 && i === 0 ? 55 : 0;
    const item = generateDroppedItem(stockLevel, rollRarityBonus, exaltedBonus, 0, false);
    item.slot = slot;
    if (item.rarity === 'normal') {
      item.rarity = 'magic';
    }
    offers.push({
      id: `vo_${act}_${i}_${item.id}`,
      item,
      goldCost: computeGearBuyPrice(item),
    });
  }
  return offers;
}

export const ARCANIST_VENDOR_OFFERS: VendorCurrencyOffer[] = [
  {
    id: 'cur_transmute',
    kind: 'currency',
    currencyId: 'transmute',
    amount: 3,
    label: '3× Orb of Transmutation',
    description: 'Upgrades a Normal item or Map to Magic with fresh affixes.',
    goldCost: 60,
    minAct: 1,
    accentColor: '#60A5FA',
  },
  {
    id: 'cur_alteration',
    kind: 'currency',
    currencyId: 'alteration',
    amount: 3,
    label: '3× Orb of Alteration',
    description: 'Reforges a Magic item with brand new prefix and suffix rolls.',
    goldCost: 75,
    minAct: 1,
    accentColor: '#93C5FD',
  },
  {
    id: 'cur_alchemy',
    kind: 'currency',
    currencyId: 'alchemy',
    amount: 2,
    label: '2× Orb of Alchemy',
    description: 'Upgrades a Normal item or Atlas Map directly into a Rare with 4 mods.',
    goldCost: 110,
    minAct: 1,
    accentColor: '#F59E0B',
  },
  {
    id: 'cur_chaos',
    kind: 'currency',
    currencyId: 'chaos',
    amount: 2,
    label: '2× Chaos Orb',
    description: 'Reforges a Rare item or Atlas Map with new random modifiers.',
    goldCost: 165,
    minAct: 1,
    accentColor: '#D4A853',
  },
  {
    id: 'cur_unmaking',
    kind: 'currency',
    currencyId: 'unmaking',
    amount: 2,
    label: '2× Orb of Regret & Unmaking',
    description: 'Refunds Passive Web nodes cleanly without spending gold.',
    goldCost: 130,
    minAct: 1,
    accentColor: '#A78BFA',
  },
  {
    id: 'cur_upgrade_glyph',
    kind: 'currency',
    currencyId: 'upgrade_glyph',
    amount: 2,
    label: '2× Glyph of Ascension',
    description: 'Upgrades an affix tier inside the Forge Sanctum.',
    goldCost: 220,
    minAct: 2,
    accentColor: '#34D399',
  },
  {
    id: 'cur_exalted',
    kind: 'currency',
    currencyId: 'exalted',
    amount: 1,
    label: '1× Exalted Orb',
    description: 'Augments a Rare item with an additional high-tier modifier.',
    goldCost: 340,
    minAct: 2,
    accentColor: '#EAB308',
  },
  {
    id: 'cur_corruption',
    kind: 'currency',
    currencyId: 'corruption',
    amount: 1,
    label: '1× Vaal-Forged Corruption Orb',
    description: 'Corrupts gear for implicits or Red Atlas Maps for Bonus Objectives.',
    goldCost: 380,
    minAct: 3,
    accentColor: '#EF4444',
  },
  {
    id: 'cur_fracture',
    kind: 'currency',
    currencyId: 'fracture',
    amount: 1,
    label: '1× Fracture Orb',
    description: 'Locks a random affix permanently in place while crafting.',
    goldCost: 520,
    minAct: 3,
    accentColor: '#F472B6',
  },
  {
    id: 'buy_jewel',
    kind: 'jewel',
    amount: 1,
    label: 'Unidentified Passive Jewel',
    description: 'Socket into Passive Web Jewel sockets for specialized build power.',
    goldCost: 210,
    minAct: 2,
    accentColor: '#38BDF8',
  },
  {
    id: 'buy_slate',
    kind: 'slate',
    amount: 1,
    label: 'Carved Divinity Slate',
    description: 'Inscribe onto your Divinity Pedestal for powerful keystone talents.',
    goldCost: 320,
    minAct: 3,
    accentColor: '#C084FC',
  },
  {
    id: 'buy_map_t1',
    kind: 'map',
    amount: 1,
    label: 'Tier 1–3 Atlas Map Pack',
    description: 'Cartographer map ready to roll and open in the Atlas Map Device.',
    goldCost: 140,
    minAct: 4,
    requiresCampaignComplete: true,
    accentColor: '#D4A853',
  },
];
