import React, { useState } from 'react';
import { Sword, Sparkles, Compass } from 'lucide-react';
import { ORIGINS } from '../game/data/passiveWeb';
import { ACTIVE_SKILLS, SUPPORT_GEMS } from '../game/data/skills';
import { OriginId } from '../game/types';

interface OriginSelectProps {
  onBeginExile: (origin: OriginId) => void;
}

export const OriginSelect: React.FC<OriginSelectProps> = ({ onBeginExile }) => {
  const [selected, setSelected] = useState<OriginId>('vanguard');
  const originList = Object.values(ORIGINS);
  const current = ORIGINS[selected];

  return (
    <div className="min-h-screen bg-[#0B0A0D] text-[#EDE7DA] flex flex-col">
      {/* Dramatic Atmospheric Gothic Backdrop Banner */}
      <div className="relative h-56 sm:h-64 w-full overflow-hidden border-b border-[#2A2535]">
        <img
          src="/src/assets/images/reliquary_art_preview_1797960590325.jpg"
          alt="Ashen Reliquary Gothic Cathedral Battle"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A0D] via-[#0B0A0D]/55 to-[#0B0A0D]/30" />
        <div className="absolute inset-0 max-w-6xl mx-auto px-6 flex flex-col justify-end pb-6">
          <div className="text-xs font-mono text-[#D4A853] tracking-wider mb-1">
            Gothic Dark-Fantasy Action RPG
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#F5E6C8] tracking-tight">
            Ashen Reliquary
          </h1>
          <p className="text-sm text-[#C8C0B4] max-w-2xl mt-2">
            Explore sprawling gothic cathedrals with WASD or Click-to-Move, aim skills at your cursor, dash through boss slams, drink charge-refilling flasks, and toggle Auto-Farm anytime while engineering your passive web, support gems, Exalted/LP gear, Divinity Slates, and Atlas Waystones.
          </p>
        </div>
      </div>

      {/* Origin Awakening Selection */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5E6C8]">Choose Your Starting Origin</h2>
            <p className="text-xs text-[#9E9589] mt-1">
              All origins share the exact same massive Passive Web, all 6 Active Skills, and all 18 Support Gems—your origin sets your starting hub and initial kit.
            </p>
          </div>
          <button
            onClick={() => onBeginExile(selected)}
            className="px-6 py-2.5 rounded-md bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Sword className="w-4 h-4" />
            <span>Enter Reliquary as {current.name}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {originList.map((o) => {
            const isSel = o.id === selected;
            const prim = ACTIVE_SKILLS[o.starterPrimary];
            const sec = ACTIVE_SKILLS[o.starterSecondary];
            const sup = SUPPORT_GEMS[o.starterSupport];

            return (
              <button
                key={o.id}
                onClick={() => setSelected(o.id)}
                className={`text-left rounded-lg border overflow-hidden transition-all flex flex-col ${
                  isSel
                    ? 'bg-[#181520] border-[#D4A853] ring-1 ring-[#D4A853]/40'
                    : 'bg-[#131119] border-[#292434] hover:border-[#4F4566]'
                }`}
              >
                <div className="relative aspect-square w-full bg-[#0E0C13] overflow-hidden">
                  <img
                    src={o.portrait}
                    alt={o.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#131119] via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-mono text-[#D4A853]">{o.title}</div>
                    <h3 className="font-display text-xl font-bold text-[#F5E6C8]">{o.name}</h3>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-[#C8C0B4] leading-relaxed">{o.tagline}</p>

                  <div className="pt-3 border-t border-[#252030] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8E859A]">Starter Primary</span>
                      <span className="font-medium text-[#F5E6C8]">{prim.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8E859A]">Starter Secondary</span>
                      <span className="font-medium text-[#C8C0B4]">{sec.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8E859A]">Starter Support</span>
                      <span className="font-mono text-[#D4A853]">{sup.name}</span>
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-[#9E9589] pt-1">
                      <span>Life {o.baseStats.life}</span>
                      <span>Ward {o.baseStats.ward}</span>
                      <span>Arm {o.baseStats.armor}</span>
                      <span>Eva {o.baseStats.evasion}</span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Core ARPG Pillars Footer Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#211D2B] text-xs text-[#9E9589]">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#D4A853] shrink-0 mt-0.5" />
            <div>
              <span className="text-[#EDE7DA] font-medium">Visible Build Physics:</span> Every extra projectile, pierce, chain, fork, AoE increase, Cast on Crit, and explode-on-death manifests live on screen.
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Sword className="w-4 h-4 text-[#C084FC] shrink-0 mt-0.5" />
            <div>
              <span className="text-[#EDE7DA] font-medium">Exalted & Eternity Slamming:</span> Craft with 10 orbs + Forging Potential, hunt T6/T7 Exalted drops, slam them into 1–4 LP Uniques, and socket Divinity Slates.
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Compass className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
            <div>
              <span className="text-[#EDE7DA] font-medium">Rollable Atlas Maps:</span> Progress from Acts 1–5 into T1–T16 craftable Waystones, specialize your Atlas tree, and challenge the Ashen Sovereign.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
