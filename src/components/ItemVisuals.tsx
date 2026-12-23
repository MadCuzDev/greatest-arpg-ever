import React from 'react';
import { formatAffixLine } from '../game/data/items';
import {
  getOffhandClass,
  getWeaponClass,
  OFFHAND_CLASS_LABELS,
  WEAPON_CLASS_LABELS,
} from '../game/data/skills';
import { CurrencyId, EquipSlot, FlaskHudState, GearItem, ItemRarity } from '../game/types';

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
      return 'text-[#D6CEC2]';
  }
}

export function rarityBorderClass(r: ItemRarity): string {
  switch (r) {
    case 'legendary':
      return 'border-[#F59E0B]/85';
    case 'unique':
      return 'border-[#EA7B3C]/80';
    case 'exalted':
      return 'border-[#C084FC]/80';
    case 'rare':
      return 'border-[#D4A853]/65';
    case 'magic':
      return 'border-[#3B82F6]/60';
    default:
      return 'border-[#4B445C]';
  }
}

export function rarityCellBg(r: ItemRarity): string {
  switch (r) {
    case 'legendary':
      return 'bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.34),rgba(38,20,8,0.88))]';
    case 'unique':
      return 'bg-[radial-gradient(circle_at_center,rgba(234,123,60,0.30),rgba(36,18,12,0.88))]';
    case 'exalted':
      return 'bg-[radial-gradient(circle_at_center,rgba(192,132,252,0.30),rgba(28,16,44,0.88))]';
    case 'rare':
      return 'bg-[radial-gradient(circle_at_center,rgba(212,168,83,0.24),rgba(28,23,14,0.88))]';
    case 'magic':
      return 'bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.26),rgba(14,22,40,0.88))]';
    default:
      return 'bg-[radial-gradient(circle_at_center,rgba(148,140,162,0.16),rgba(18,16,24,0.88))]';
  }
}

function rarityMetalColors(r: ItemRarity): { main: string; accent: string; glow: string } {
  switch (r) {
    case 'legendary':
      return { main: '#F59E0B', accent: '#FEF08A', glow: '#D97706' };
    case 'unique':
      return { main: '#EA7B3C', accent: '#FDBA74', glow: '#9A3412' };
    case 'exalted':
      return { main: '#C084FC', accent: '#E9D5FF', glow: '#7E22CE' };
    case 'rare':
      return { main: '#D4A853', accent: '#FDE68A', glow: '#92400E' };
    case 'magic':
      return { main: '#60A5FA', accent: '#BFDBFE', glow: '#1D4ED8' };
    default:
      return { main: '#9CA3AF', accent: '#E5E7EB', glow: '#4B5563' };
  }
}

/**
 * Hand-crafted gothic SVG artwork for each ARPG item slot & base weapon/armor type.
 */
export const ItemArtworkSvg: React.FC<{
  slot: EquipSlot;
  baseName: string;
  rarity: ItemRarity;
  className?: string;
}> = ({ slot, baseName, rarity, className = 'w-full h-full' }) => {
  const { main, accent, glow } = rarityMetalColors(rarity);
  const lower = baseName.toLowerCase();

  if (slot === 'weapon') {
    if (lower.includes('bow') || lower.includes('recurve')) {
      return (
        <svg viewBox="0 0 64 96" className={className} fill="none">
          <path d="M44 10 C18 22, 16 74, 44 86" stroke={main} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M42 13 C22 25, 20 71, 42 83" stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <line x1="44" y1="12" x2="44" y2="84" stroke="#CBD5E1" strokeWidth="1.4" opacity="0.75" />
          <line x1="16" y1="48" x2="54" y2="48" stroke={accent} strokeWidth="2.2" />
          <polygon points="56,48 48,43 50,48 48,53" fill={accent} />
          <rect x="20" y="42" width="7" height="12" rx="2" fill={glow} stroke={accent} strokeWidth="1" />
        </svg>
      );
    }
    if (lower.includes('dagger') || lower.includes('fang')) {
      return (
        <svg viewBox="0 0 48 96" className={className} fill="none">
          <path d="M24 8 L31 44 L24 62 L17 44 Z" fill={main} stroke={accent} strokeWidth="1.4" />
          <path d="M24 12 L24 58" stroke={accent} strokeWidth="1.4" opacity="0.8" />
          <path d="M10 60 Q24 55 38 60 L35 66 Q24 62 13 66 Z" fill={glow} stroke={accent} strokeWidth="1.2" />
          <rect x="21" y="64" width="6" height="18" rx="1.5" fill="#4A3525" stroke={main} strokeWidth="1" />
          <circle cx="24" cy="85" r="4" fill={main} stroke={accent} strokeWidth="1.2" />
        </svg>
      );
    }
    if (lower.includes('sceptre') || lower.includes('rod') || lower.includes('wand')) {
      return (
        <svg viewBox="0 0 48 96" className={className} fill="none">
          <rect x="22" y="34" width="4.5" height="52" rx="2" fill="#4B3B2B" stroke={main} strokeWidth="1" />
          <circle cx="24" cy="22" r="11" stroke={main} strokeWidth="2.5" fill="rgba(10,8,16,0.5)" />
          <polygon points="24,13 30,22 24,31 18,22" fill={accent} stroke={glow} strokeWidth="1.2" />
          <path d="M12 22 L16 22 M32 22 L36 22 M24 7 L24 11" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="87" r="3.5" fill={main} />
        </svg>
      );
    }
    // Greatsword / Cleaver
    return (
      <svg viewBox="0 0 64 96" className={className} fill="none">
        <path d="M32 6 L41 22 L38 64 L26 64 L23 22 Z" fill={main} stroke={accent} strokeWidth="1.5" />
        <line x1="32" y1="12" x2="32" y2="62" stroke={accent} strokeWidth="1.6" opacity="0.85" />
        <path d="M14 63 L50 63 L46 69 L18 69 Z" fill={glow} stroke={accent} strokeWidth="1.3" />
        <rect x="28.5" y="69" width="7" height="15" rx="1.5" fill="#472F24" stroke={main} strokeWidth="1" />
        <polygon points="32,89 37,84 32,80 27,84" fill={accent} stroke={glow} strokeWidth="1" />
      </svg>
    );
  }

  if (slot === 'offhand') {
    if (lower.includes('quiver')) {
      return (
        <svg viewBox="0 0 64 96" className={className} fill="none">
          <path d="M22 28 L44 24 L38 82 L24 84 Z" fill="#4B2F22" stroke={main} strokeWidth="2" />
          <line x1="25" y1="27" x2="20" y2="10" stroke={accent} strokeWidth="2.2" />
          <line x1="33" y1="25" x2="32" y2="8" stroke={accent} strokeWidth="2.2" />
          <line x1="40" y1="24" x2="45" y2="11" stroke={accent} strokeWidth="2.2" />
          <rect x="23" y="42" width="18" height="6" fill={glow} stroke={accent} strokeWidth="1" />
        </svg>
      );
    }
    if (lower.includes('focus') || lower.includes('censer')) {
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 10 L46 26 L42 46 L32 54 L22 46 L18 26 Z" fill={glow} stroke={accent} strokeWidth="2" />
          <circle cx="32" cy="31" r="10" fill={main} stroke={accent} strokeWidth="1.5" />
          <circle cx="32" cy="31" r="4" fill="#FFFBEB" />
          <path d="M26 12 Q32 4 38 12" stroke={accent} strokeWidth="1.8" />
        </svg>
      );
    }
    // Gothic Shield
    return (
      <svg viewBox="0 0 64 96" className={className} fill="none">
        <path d="M12 16 L32 10 L52 16 L49 56 Q32 82 32 86 Q32 82 15 56 Z" fill="#2A2433" stroke={main} strokeWidth="3" />
        <path d="M18 22 L32 17 L46 22 L44 53 Q32 74 32 77 Q32 74 20 53 Z" fill={glow} opacity="0.55" />
        <path d="M32 19 L32 73 M19 42 L45 42" stroke={accent} strokeWidth="2.4" />
        <circle cx="32" cy="42" r="5" fill={accent} />
      </svg>
    );
  }

  if (slot === 'helm') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M14 40 C14 18, 22 10, 32 10 C42 10, 50 18, 50 40 L45 54 L36 50 L32 54 L28 50 L19 54 Z" fill="#2D2636" stroke={main} strokeWidth="2.4" />
        <path d="M32 10 L32 46" stroke={accent} strokeWidth="2.2" />
        <path d="M20 33 L29 36 M44 33 L35 36" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M18 19 L12 10 M46 19 L52 10" stroke={main} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (slot === 'body') {
    return (
      <svg viewBox="0 0 64 96" className={className} fill="none">
        <path d="M18 12 L26 16 L38 16 L46 12 L56 26 L48 38 L45 35 L47 84 L32 88 L17 84 L19 35 L16 38 L8 26 Z" fill="#2B2434" stroke={main} strokeWidth="2.4" />
        <path d="M24 22 L40 22 L38 52 L32 58 L26 52 Z" fill={glow} stroke={accent} strokeWidth="1.4" opacity="0.85" />
        <rect x="20" y="56" width="24" height="6" rx="1" fill={main} stroke={accent} strokeWidth="1" />
        <path d="M32 22 L32 86" stroke={accent} strokeWidth="1.2" opacity="0.6" />
      </svg>
    );
  }

  if (slot === 'belt') {
    return (
      <svg viewBox="0 0 96 44" className={className} fill="none">
        <rect x="8" y="13" width="80" height="18" rx="4" fill="#3E2A20" stroke={main} strokeWidth="2.2" />
        <rect x="37" y="9" width="22" height="26" rx="3" fill={glow} stroke={accent} strokeWidth="2" />
        <polygon points="48,14 54,22 48,30 42,22" fill={accent} />
        <circle cx="20" cy="22" r="2.2" fill={accent} />
        <circle cx="28" cy="22" r="2.2" fill={accent} />
        <circle cx="68" cy="22" r="2.2" fill={accent} />
        <circle cx="76" cy="22" r="2.2" fill={accent} />
      </svg>
    );
  }

  if (slot === 'gloves') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M16 54 L14 34 L16 18 L22 18 L23 30 L26 14 L32 14 L32 29 L36 15 L42 16 L41 31 L46 21 L51 24 L46 44 L44 54 Z" fill="#382B28" stroke={main} strokeWidth="2.2" />
        <rect x="16" y="45" width="28" height="7" rx="1.5" fill={glow} stroke={accent} strokeWidth="1.2" />
      </svg>
    );
  }

  if (slot === 'boots') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M14 12 L29 12 L29 40 L37 44 L37 52 L11 52 L11 44 L14 40 Z" fill="#352824" stroke={main} strokeWidth="2" />
        <path d="M35 14 L50 14 L50 42 L57 46 L57 54 L32 54 L32 46 L35 42 Z" fill="#2A201E" stroke={main} strokeWidth="2" />
        <line x1="14" y1="22" x2="29" y2="22" stroke={accent} strokeWidth="1.6" />
        <line x1="35" y1="24" x2="50" y2="24" stroke={accent} strokeWidth="1.6" />
      </svg>
    );
  }

  if (slot === 'amulet') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <path d="M12 8 Q24 22 36 8" stroke={accent} strokeWidth="1.8" fill="none" />
        <polygon points="24,16 34,26 24,40 14,26" fill={glow} stroke={accent} strokeWidth="1.8" />
        <polygon points="24,20 30,27 24,35 18,27" fill={main} />
        <circle cx="24" cy="26" r="2.5" fill="#FFFBEB" />
      </svg>
    );
  }

  // Ring
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <circle cx="24" cy="27" r="12" stroke={main} strokeWidth="4.2" fill="none" />
      <circle cx="24" cy="27" r="12" stroke={accent} strokeWidth="1" fill="none" opacity="0.7" />
      <polygon points="24,9 31,15 24,21 17,15" fill={accent} stroke={glow} strokeWidth="1.5" />
    </svg>
  );
};

export const FlaskArtworkSvg: React.FC<{ flask: FlaskHudState; className?: string }> = ({
  flask,
  className = 'w-full h-full',
}) => {
  const fillPct = flask.maxCharges > 0 ? Math.max(0.08, flask.charges / flask.maxCharges) : 1;
  const clipY = 16 + (1 - fillPct) * 42;
  const clipId = `flask_clip_${flask.id}`;
  return (
    <svg viewBox="0 0 40 68" className={className} fill="none">
      <defs>
        <clipPath id={clipId}>
          <path d="M15 16 L25 16 L27 24 L33 34 L31 58 Q20 63 9 58 L7 34 L13 24 Z" />
        </clipPath>
      </defs>
      {/* Cork & Neck */}
      <rect x="16" y="4" width="8" height="6" rx="1" fill="#8C6239" stroke="#D4A853" strokeWidth="1" />
      <rect x="14" y="10" width="12" height="5" rx="1" fill="#3B324A" stroke="#D4A853" strokeWidth="1" />
      {/* Glass Bottle Body */}
      <path d="M15 16 L25 16 L27 24 L33 34 L31 58 Q20 63 9 58 L7 34 L13 24 Z" fill="#120E18" stroke="#6E6184" strokeWidth="1.5" />
      {/* Liquid Fill */}
      <rect x="5" y={clipY} width="30" height={64 - clipY} fill={flask.color} opacity="0.86" clipPath={`url(#${clipId})`} />
      {/* Glass Specular Highlight */}
      <path d="M12 34 L13 54" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.35" />
      {/* Ornate Emblem */}
      <circle cx="20" cy="40" r="4.5" fill="rgba(16,12,24,0.6)" stroke="#D4A853" strokeWidth="1" />
    </svg>
  );
};

/**
 * Hand-crafted gothic SVG artwork for Gold Coins, Currency Orbs, Jewels, Slates, and Atlas Maps.
 */
export const CurrencyArtworkSvg: React.FC<{
  kind: 'gold' | 'jewel' | 'slate' | 'map' | CurrencyId;
  color?: string;
  className?: string;
}> = ({ kind, color = '#D4A853', className = 'w-full h-full' }) => {
  if (kind === 'gold') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <ellipse cx="20" cy="33" rx="11" ry="5" fill="#92621A" stroke="#FDE68A" strokeWidth="1.3" />
        <ellipse cx="20" cy="29" rx="11" ry="5" fill="#C48F29" stroke="#FEF08A" strokeWidth="1.3" />
        <ellipse cx="29" cy="25" rx="10" ry="4.5" fill="#A6741D" stroke="#FDE68A" strokeWidth="1.3" />
        <ellipse cx="29" cy="21" rx="10" ry="4.5" fill="#EAB308" stroke="#FEF9C3" strokeWidth="1.4" />
        <ellipse cx="19" cy="20" rx="9.5" ry="4.5" fill="#D99E26" stroke="#FEF08A" strokeWidth="1.4" />
        <circle cx="19" cy="20" r="2.2" fill="#FEF08A" opacity="0.85" />
        <path d="M32 10 L33.2 13 L36 14 L33.2 15 L32 18 L30.8 15 L28 14 L30.8 13 Z" fill="#FEF9C3" />
      </svg>
    );
  }

  if (kind === 'jewel') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <polygon points="24,6 39,20 32,41 16,41 9,20" fill="#164E63" stroke="#38BDF8" strokeWidth="2" />
        <polygon points="24,11 33,21 28,35 20,35 15,21" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="1.3" />
        <polygon points="24,14 29,22 24,30 19,22" fill="#E0F2FE" opacity="0.85" />
      </svg>
    );
  }

  if (kind === 'slate') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <rect x="10" y="8" width="44" height="48" rx="4" fill="#231636" stroke="#C084FC" strokeWidth="2.2" />
        <rect x="15" y="13" width="34" height="38" rx="2" fill="#170E26" stroke="#7E22CE" strokeWidth="1.3" />
        <polygon points="32,19 41,32 32,45 23,32" fill="#A855F7" stroke="#F3E8FF" strokeWidth="1.5" />
        <circle cx="32" cy="32" r="4.5" fill="#F5E6C8" />
        <path d="M20 20 L24 24 M44 20 L40 24 M20 44 L24 40 M44 44 L40 40" stroke="#D8B4FE" strokeWidth="1.4" />
      </svg>
    );
  }

  if (kind === 'map') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <circle cx="24" cy="24" r="16" fill="#261B12" stroke="#D4A853" strokeWidth="2" />
        <circle cx="24" cy="24" r="11" fill="#16111D" stroke="#9E7C44" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d="M24 10 L27 21 L38 24 L27 27 L24 38 L21 27 L10 24 L21 21 Z" fill="#D4A853" stroke="#FEF08A" strokeWidth="1" />
        <circle cx="24" cy="24" r="3" fill="#FEF08A" />
      </svg>
    );
  }

  if (kind === 'chaos') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <circle cx="24" cy="24" r="16" fill="#3B2B14" stroke="#E5B95C" strokeWidth="2" />
        <circle cx="24" cy="24" r="12" fill="#8C672A" stroke="#FDE68A" strokeWidth="1.1" />
        <circle cx="19" cy="21" r="2.2" fill="#1A120A" />
        <circle cx="29" cy="21" r="2.2" fill="#1A120A" />
        <path d="M18 29 Q24 34 30 29" stroke="#1A120A" strokeWidth="2" strokeLinecap="round" />
        <path d="M16 14 L19 18 M32 14 L29 18 M24 10 L24 15" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'exalted') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <circle cx="24" cy="25" r="15" fill="#4A2E07" stroke="#F59E0B" strokeWidth="2" />
        <circle cx="24" cy="25" r="11" fill="#D97706" stroke="#FEF08A" strokeWidth="1.2" />
        <path d="M16 14 L20 9 L24 13 L28 9 L32 14" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="24" r="1.8" fill="#FEF9C3" />
        <circle cx="29" cy="24" r="1.8" fill="#FEF9C3" />
        <path d="M21 30 L24 32 L27 30" stroke="#FEF9C3" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'transmute' || kind === 'alteration') {
    const primary = kind === 'transmute' ? '#3B82F6' : '#60A5FA';
    const highlight = kind === 'transmute' ? '#BFDBFE' : '#E0F2FE';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <circle cx="24" cy="24" r="15" fill="#12213F" stroke={primary} strokeWidth="2" />
        <path
          d={kind === 'transmute' ? 'M24 11 C31 15 35 23 30 33 C24 37 16 33 17 24 C18 18 22 15 24 11 Z' : 'M15 24 Q24 11 33 24 Q24 37 15 24 Z'}
          fill={primary}
          stroke={highlight}
          strokeWidth="1.5"
        />
        <circle cx="24" cy="24" r="4" fill={highlight} opacity="0.9" />
      </svg>
    );
  }

  if (kind === 'upgrade_glyph') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <polygon points="24,6 39,24 24,42 9,24" fill="#2E1065" stroke="#C084FC" strokeWidth="2" />
        <path d="M24 13 L31 24 L27 24 L27 34 L21 34 L21 24 L17 24 Z" fill="#D8B4FE" stroke="#FAF5FF" strokeWidth="1.2" />
      </svg>
    );
  }

  if (kind === 'corruption') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <circle cx="24" cy="24" r="15" fill="#3B0A0A" stroke="#EF4444" strokeWidth="2" />
        <path d="M16 17 L32 31 M32 17 L16 31" stroke="#FCA5A5" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="24" r="5" fill="#DC2626" stroke="#FECACA" strokeWidth="1.5" />
      </svg>
    );
  }

  // Generic ornate orb (alchemy, divine, annul, fracture, unmaking)
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <circle cx="24" cy="24" r="15" fill="#1A1526" stroke={color} strokeWidth="2" />
      <circle cx="24" cy="24" r="10.5" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.3" />
      <polygon points="24,13 31,24 24,35 17,24" fill={color} fillOpacity="0.85" stroke="#FEF9C3" strokeWidth="1.1" />
      <circle cx="24" cy="24" r="3" fill="#FFFBEB" />
    </svg>
  );
};

/**
 * Authentic Path of Exile Gothic Floating Currency / Vendor Offer Tooltip
 */
export const PoeCurrencyTooltip: React.FC<{
  title: string;
  subtitle?: string;
  color?: string;
  amountLabel?: string;
  description: string;
  priceBar?: { goldCost: number; canAfford: boolean };
  hintLines?: string[];
}> = ({ title, subtitle, color = '#D4A853', amountLabel, description, priceBar, hintLines }) => {
  return (
    <div className="w-[276px] bg-[#0B0910]/98 border border-[#5B4D38] rounded shadow-2xl overflow-hidden text-center pointer-events-none">
      <div className="px-3 py-2 border-b bg-gradient-to-r from-[#241B10] via-[#3B2B16] to-[#241B10] border-[#8A6D3B]">
        <div className="font-display text-xs font-bold leading-tight" style={{ color }}>
          {title}
        </div>
        {subtitle && <div className="text-[10px] font-mono text-[#C8BEAE] mt-0.5">{subtitle}</div>}
      </div>

      {amountLabel && (
        <div className="px-3 py-1.5 text-[11px] font-mono tabular-nums text-[#F5E6C8] border-b border-[#241F30]">
          {amountLabel}
        </div>
      )}

      <div className="px-3 py-2 text-[11px] text-[#C8C0B4] leading-snug">{description}</div>

      {priceBar && (
        <div className="px-3 py-1.5 bg-[#15111B] border-t border-[#3A2F22] text-[11px] font-mono font-bold tabular-nums">
          <span className="text-[#A89E8E]">Cost: </span>
          <span className={priceBar.canAfford ? 'text-[#FDE68A]' : 'text-[#F87171]'}>
            {priceBar.goldCost.toLocaleString()} Gold
          </span>
        </div>
      )}

      {hintLines && hintLines.length > 0 && (
        <div className="px-3 py-1.5 bg-[#120F1A] border-t border-[#241F30] text-[10px] font-mono text-[#8E859A] space-y-0.5">
          {hintLines.map((h, i) => (
            <div key={i}>{h}</div>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Authentic Path of Exile Gothic Floating Item Tooltip
 */
export const PoeItemTooltip: React.FC<{
  item: GearItem;
  hintLines?: string[];
  priceBar?: { goldCost: number; canAfford: boolean };
}> = ({ item, hintLines, priceBar }) => {
  const headerBg =
    item.rarity === 'legendary'
      ? 'bg-gradient-to-r from-[#3D1D06] via-[#66310A] to-[#3D1D06] border-[#F59E0B]'
      : item.rarity === 'unique'
      ? 'bg-gradient-to-r from-[#38180C] via-[#592613] to-[#38180C] border-[#EA7B3C]'
      : item.rarity === 'exalted'
      ? 'bg-gradient-to-r from-[#26113D] via-[#411E68] to-[#26113D] border-[#C084FC]'
      : item.rarity === 'rare'
      ? 'bg-gradient-to-r from-[#2D230E] via-[#473714] to-[#2D230E] border-[#D4A853]'
      : item.rarity === 'magic'
      ? 'bg-gradient-to-r from-[#111E3A] via-[#1C3461] to-[#111E3A] border-[#60A5FA]'
      : 'bg-[#1D1A26] border-[#524A63]';

  return (
    <div className="w-[292px] bg-[#0B0910]/98 border border-[#4A405E] rounded shadow-2xl overflow-hidden text-center pointer-events-none">
      {/* Ornate Nameplate Header */}
      <div className={`px-3 py-2 border-b ${headerBg}`}>
        <div className={`font-display text-xs font-bold leading-tight ${rarityTextClass(item.rarity)}`}>
          {item.name}
        </div>
        <div className="text-[11px] font-display text-[#D8CFC2] mt-0.5">{item.baseName}</div>
      </div>

      {/* Metadata */}
      <div className="px-3 py-1.5 text-[10px] font-mono tabular-nums text-[#9E9589] border-b border-[#241F30] space-y-0.5">
        <div>
          Item Level: <span className="text-[#EDE7DA]">{item.itemLevel}</span>
          {' · '}
          <span className="uppercase">
            {item.slot}
            {item.slot === 'weapon'
              ? ` (${WEAPON_CLASS_LABELS[getWeaponClass(item)]})`
              : item.slot === 'offhand'
              ? ` (${OFFHAND_CLASS_LABELS[getOffhandClass(item)]})`
              : ''}
          </span>
        </div>
        {item.rarity === 'unique' && typeof item.legendaryPotential === 'number' && (
          <div className="text-[#F59E0B] font-semibold">
            Legendary Potential: {item.legendaryPotential} LP
          </div>
        )}
        {item.rarity !== 'unique' && item.rarity !== 'legendary' && (
          <div>
            Forging Potential:{' '}
            <span className="text-[#D4A853]">
              {item.forgingPotential} / {item.maxForgingPotential}
            </span>
          </div>
        )}
      </div>

      {/* Implicit */}
      <div className="px-3 py-1.5 text-[11px] text-[#B8D4F8] border-b border-[#241F30]">
        <div>{item.implicit.label}</div>
        {item.corruptedImplicit && (
          <div className="text-[#F87171] font-semibold mt-0.5">
            Corrupted: {item.corruptedImplicit.label}
          </div>
        )}
      </div>

      {/* Unique Mechanic */}
      {item.uniqueEffectLabel && (
        <div className="px-3 py-1.5 text-[11px] text-[#F5B971] leading-snug border-b border-[#241F30]">
          {item.uniqueEffectLabel}
        </div>
      )}

      {/* Affixes */}
      {item.affixes.length > 0 && (
        <div className="px-3 py-2 space-y-0.5 text-[11px] font-mono tabular-nums">
          {item.affixes.map((a, idx) => (
            <div
              key={`${a.affixId}_${idx}`}
              className={
                a.slammed
                  ? 'text-[#F59E0B] font-semibold'
                  : a.tier >= 6
                  ? 'text-[#C084FC] font-semibold'
                  : a.fractured
                  ? 'text-[#34D399]'
                  : 'text-[#93C5FD]'
              }
            >
              {a.fractured ? '[Fractured] ' : a.slammed ? '[Slammed] ' : ''}
              {formatAffixLine(a)}{' '}
              <span className="text-[9px] text-[#7D748D]">(T{a.tier})</span>
            </div>
          ))}
        </div>
      )}

      {item.corrupted && (
        <div className="py-1 text-[11px] font-display font-bold text-[#EF4444] border-t border-[#241F30]">
          Corrupted
        </div>
      )}

      {priceBar && (
        <div className="px-3 py-1.5 bg-[#15111B] border-t border-[#3A2F22] text-[11px] font-mono font-bold tabular-nums">
          <span className="text-[#A89E8E]">Cost: </span>
          <span className={priceBar.canAfford ? 'text-[#FDE68A]' : 'text-[#F87171]'}>
            {priceBar.goldCost.toLocaleString()} Gold
          </span>
        </div>
      )}

      {hintLines && hintLines.length > 0 && (
        <div className="px-3 py-1.5 bg-[#120F1A] border-t border-[#241F30] text-[10px] font-mono text-[#8E859A] space-y-0.5">
          {hintLines.map((h, i) => (
            <div key={i}>{h}</div>
          ))}
        </div>
      )}
    </div>
  );
};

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

      <div className="text-[11px] text-[#BDB4A6] border-t border-[#231F2D] pt-1">
        {item.implicit.label}
        {item.corruptedImplicit && (
          <div className="text-[#F87171] font-medium">Corrupted: {item.corruptedImplicit.label}</div>
        )}
      </div>

      {item.uniqueEffectLabel && (
        <div className="text-[11px] text-[#F5C07A] leading-snug pt-0.5">{item.uniqueEffectLabel}</div>
      )}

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
