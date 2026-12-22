import React, { useEffect, useRef } from 'react';
import { Pause, Play, Volume2, VolumeX, Skull, Bot, Hand, Zap, Wind } from 'lucide-react';
import { ActiveRunTarget, BuildSnapshot, CombatHudSnapshot, DropLogEntry } from '../game/types';
import { ArpgCombatEngine, CombatEvents } from '../game/engine/combatEngine';
import { arpgAudio } from '../game/engine/audio';

export type DrawerPanelId = 'skills' | 'passives' | 'gear' | 'forge' | 'atlas' | null;

interface ArenaCanvasProps {
  build: BuildSnapshot;
  activeRun: ActiveRunTarget;
  hud: CombatHudSnapshot;
  recentDrops: DropLogEntry[];
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  originPortrait: string;
  originName: string;
  paused: boolean;
  speedMultiplier: 1 | 2;
  muted: boolean;
  activeDrawer: DrawerPanelId;
  availableSkillPoints: number;
  availablePassivePoints: number;
  onToggleDrawer: (panel: Exclude<DrawerPanelId, null>) => void;
  onCloseDrawer: () => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onOpenSaveModal: () => void;
  onEngineReady: (engine: ArpgCombatEngine) => void;
  combatEvents: CombatEvents;
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  build,
  activeRun,
  hud,
  recentDrops,
  level,
  xp,
  xpToNext,
  gold,
  originPortrait,
  originName,
  paused,
  speedMultiplier,
  muted,
  activeDrawer,
  availableSkillPoints,
  availablePassivePoints,
  onToggleDrawer,
  onCloseDrawer,
  onTogglePause,
  onToggleSpeed,
  onToggleMute,
  onOpenSaveModal,
  onEngineReady,
  combatEvents,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArpgCombatEngine | null>(null);
  const eventsRef = useRef<CombatEvents>(combatEvents);
  eventsRef.current = combatEvents;

  const drawerRef = useRef<DrawerPanelId>(activeDrawer);
  drawerRef.current = activeDrawer;

  useEffect(() => {
    const proxyEvents: CombatEvents = {
      onMonsterKilled: (info) => eventsRef.current.onMonsterKilled(info),
      onZoneCleared: (run) => eventsRef.current.onZoneCleared(run),
      onHudUpdate: (snapshot) => eventsRef.current.onHudUpdate(snapshot),
    };
    const eng = new ArpgCombatEngine(build, activeRun, proxyEvents);
    engineRef.current = eng;
    onEngineReady(eng);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      eng.step(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(320, rect.width);
        const cssH = Math.max(240, rect.height);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          eng.render(ctx, cssW, cssH);
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global PoE Keyboard Controls (WASD, Q/E, Space Dash, 1-4 Flasks, S/P/I/C/M/Esc Menus)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      // Menu hotkeys (classic PoE bindings!)
      if (e.code === 'Escape') {
        if (drawerRef.current) onCloseDrawer();
        return;
      }
      if (e.code === 'KeyP') {
        e.preventDefault();
        onToggleDrawer('passives');
        return;
      }
      if (e.code === 'KeyI') {
        e.preventDefault();
        onToggleDrawer('gear');
        return;
      }
      if (e.code === 'KeyK') {
        e.preventDefault();
        onToggleDrawer('skills');
        return;
      }
      if (e.code === 'KeyC') {
        e.preventDefault();
        onToggleDrawer('forge');
        return;
      }
      if (e.code === 'KeyM') {
        e.preventDefault();
        onToggleDrawer('atlas');
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        const eng = engineRef.current;
        if (eng) eng.setAutoPilot(!eng.isAutoPilot());
        return;
      }

      if (e.code === 'Space') e.preventDefault();
      engineRef.current?.setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKey(e.code, false);
    };

    const onBlur = () => engineRef.current?.clearInputs();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onCloseDrawer, onToggleDrawer]);

  useEffect(() => {
    engineRef.current?.updateBuild(build);
  }, [build]);

  const runSignature = `${activeRun.mode}:${activeRun.zoneId || activeRun.waystone?.id || 'pinnacle'}:${activeRun.areaLevel}`;
  useEffect(() => {
    engineRef.current?.setRun(activeRun);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignature]);

  useEffect(() => {
    engineRef.current?.setControls(paused, speedMultiplier);
  }, [paused, speedMultiplier]);

  useEffect(() => {
    arpgAudio.setMuted(muted);
  }, [muted]);

  const getLocalCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const hpPct = hud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100)) : 100;
  const wardPct = hud.maxWard > 0 ? Math.max(0, Math.min(100, (hud.ward / hud.maxWard) * 100)) : 0;
  const bossPct = hud.bossMaxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;
  const progressPct = hud.killsToBoss > 0 ? Math.min(100, (hud.killsInZone / hud.killsToBoss) * 100) : 0;
  const xpPct = xpToNext > 0 ? Math.min(100, (xp / xpToNext) * 100) : 0;

  return (
    <div className="relative w-full h-full bg-[#0B0A0D] overflow-hidden select-none">
      {/* FULL-SCREEN INTERACTIVE ARPG CANVAS */}
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          const { x, y } = getLocalCoords(e);
          engineRef.current?.setPointerPosition(x, y);
        }}
        onMouseDown={(e) => {
          const { x, y } = getLocalCoords(e);
          engineRef.current?.handleMouseDown(e.button, x, y, e.shiftKey);
        }}
        onMouseUp={(e) => engineRef.current?.handleMouseUp(e.button)}
        onMouseLeave={() => engineRef.current?.handleMouseUp(0)}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block cursor-crosshair"
      />

      {/* TOP-LEFT: Zone Title, Boss Progress & Live Control Hints */}
      <div className="absolute top-3.5 left-4 pointer-events-none space-y-2 max-w-sm">
        <div className="bg-[#0E0C14]/82 border border-[#2F293D] rounded-md px-3.5 py-2 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[#F5E6C8]">{activeRun.name}</h2>
            <span className="text-[11px] font-mono text-[#D4A853]">Lv {activeRun.areaLevel}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#9E9589] mt-0.5">
            <span>IIQ +{activeRun.iiq + build.itemQuantity}%</span>
            <span>·</span>
            <span>IIR +{activeRun.iir + build.itemRarity}%</span>
            <span>·</span>
            <span>DPS {hud.liveDps.toLocaleString()}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-[#221D16] rounded-xs overflow-hidden">
              <div className="h-full bg-[#D4A853] transition-all duration-150" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="text-[10px] font-mono tabular-nums text-[#D4A853]">
              {hud.bossActive ? 'Boss Spawned' : `${hud.killsInZone}/${hud.killsToBoss} Boss`}
            </span>
          </div>
        </div>

        {/* Floating Recent Drops Feed */}
        {recentDrops.length > 0 && (
          <div className="space-y-1">
            {recentDrops.slice(0, 3).map((d) => (
              <div
                key={d.id}
                className={`inline-block mr-2 px-2 py-0.5 rounded bg-[#0E0C13]/75 border border-[#2B2636] text-[11px] ${
                  d.rarity === 'unique' || d.rarity === 'legendary'
                    ? 'text-[#F59E0B] font-semibold'
                    : d.rarity === 'exalted'
                    ? 'text-[#C084FC] font-semibold'
                    : d.rarity === 'slate'
                    ? 'text-[#38BDF8]'
                    : d.rarity === 'boss'
                    ? 'text-[#F87171]'
                    : 'text-[#C8C0B4]'
                }`}
              >
                {d.text}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TOP-CENTER: Boss Health Bar */}
      {hud.bossActive && (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 w-[min(460px,52vw)] bg-[#120D14]/92 border border-[#C82828]/80 rounded-md px-4 py-2.5 backdrop-blur-xs pointer-events-none">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              {activeRun.mode === 'pinnacle' ? (
                <img
                  src="/src/assets/images/boss_ashen_sovereign_1797960593893.jpg"
                  alt="The Ashen Sovereign"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded object-cover border border-[#D4A853]"
                />
              ) : (
                <Skull className="w-4 h-4 text-[#EF4444] shrink-0" />
              )}
              <span className="font-display text-sm font-bold text-[#F5E6C8] truncate">{hud.bossName}</span>
              {hud.bossPhase > 1 && <span className="text-xs font-mono text-[#F87171]">Phase {hud.bossPhase}</span>}
            </div>
            <span className="text-xs font-mono tabular-nums text-[#F2E9D8] shrink-0">
              {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
            </span>
          </div>
          <div className="h-2.5 bg-[#241418] rounded-xs overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#F59E0B] transition-all duration-100"
              style={{ width: `${bossPct}%` }}
            />
          </div>
        </div>
      )}

      {/* TOP-RIGHT (Below Canvas Minimap): Quick Simulation & Audio Controls */}
      <div className="absolute top-[156px] right-4 flex items-center gap-1.5">
        <button
          onClick={() => {
            const eng = engineRef.current;
            if (eng) eng.setAutoPilot(!eng.isAutoPilot());
          }}
          className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors flex items-center gap-1 whitespace-nowrap ${
            hud.autoPilot
              ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15]'
              : 'bg-[#120F18]/90 border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]'
          }`}
          title="Toggle Manual PoE Control vs Auto-Farm (Tab)"
        >
          {hud.autoPilot ? <Bot className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5 text-[#D4A853]" />}
          <span>{hud.autoPilot ? 'Auto-Farm: ON' : 'Manual Play'}</span>
        </button>

        {hud.autoPilot && (
          <button
            onClick={onToggleSpeed}
            className="px-2 py-1 text-[11px] font-mono rounded bg-[#120F18]/90 border border-[#342D44] text-[#D4A853] hover:border-[#D4A853]"
            title="Auto-Farm Speed"
          >
            {speedMultiplier}x
          </button>
        )}

        <button
          onClick={onTogglePause}
          className="p-1.5 rounded bg-[#120F18]/90 border border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]"
          title={paused ? 'Resume' : 'Pause'}
          aria-label={paused ? 'Resume' : 'Pause'}
        >
          {paused ? <Play className="w-3.5 h-3.5 text-[#D4A853]" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 rounded bg-[#120F18]/90 border border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]"
          title={muted ? 'Unmute' : 'Mute'}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-[#8E859A]" /> : <Volume2 className="w-3.5 h-3.5 text-[#D4A853]" />}
        </button>
      </div>

      {/* AUTHENTIC PATH OF EXILE BOTTOM HUD: LIFE GLOBE · FLASKS · SKILLS · MENUS · WARD GLOBE */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-end gap-3 max-w-[98vw] px-2">
        {/* LEFT: Iconic Blood Crimson Life Globe */}
        <div className="relative w-[88px] h-[88px] rounded-full bg-[#160B0E] border-2 border-[#D4A853]/80 shadow-2xl overflow-hidden shrink-0">
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#7F1D1D] via-[#B91C1C] to-[#EF4444] transition-all duration-100"
            style={{ height: `${hpPct}%` }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-[10px] font-semibold text-[#FDE68A] drop-shadow">LIFE</span>
            <span className="text-xs font-mono font-bold tabular-nums text-white drop-shadow">
              {hud.hp}
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#FECACA]/90 drop-shadow">
              /{hud.maxHp}
            </span>
          </div>
        </div>

        {/* CENTER HUD DOCK: Flasks + Active Skill Bar + Quick Menu Buttons */}
        <div className="bg-[#120F18]/92 border border-[#342C44] rounded-lg px-3 py-2 backdrop-blur-xs space-y-2 shadow-2xl">
          {/* Top Row inside Dock: Controls Hint + Active Mechanics */}
          <div className="flex items-center justify-between gap-4 text-[10px] font-mono text-[#9E9589] border-b border-[#252031] pb-1.5">
            <span className="truncate">
              WASD / Hold Click: Move · Click Enemy / Q: {build.primarySkill.name} · RMB / E: {build.secondarySkill.name} · Space: Dash · Tab: Auto
            </span>
            <span className="text-[#D4A853] shrink-0 tabular-nums">
              {gold.toLocaleString()}g · Lv {level}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {/* 4 PoE Flasks (Keys 1-4) */}
            <div className="flex items-center gap-1.5">
              {hud.flasks.map((fl, idx) => {
                const fillPct = fl.maxCharges > 0 ? (fl.charges / fl.maxCharges) * 100 : 0;
                const ready = fl.charges >= 20;
                const active = fl.activeRemaining > 0;
                return (
                  <button
                    key={fl.id}
                    onClick={() => engineRef.current?.useFlask(idx)}
                    disabled={!ready}
                    title={`${fl.name} [${fl.key}] — Charges: ${fl.charges}/${fl.maxCharges}`}
                    className={`relative w-9 h-12 rounded-sm border overflow-hidden transition-transform active:scale-95 ${
                      active
                        ? 'border-[#FDE68A] ring-1 ring-[#D4A853]'
                        : ready
                        ? 'border-[#4D4263] hover:border-[#D4A853]'
                        : 'border-[#272233] opacity-55'
                    } bg-[#0D0B12]`}
                  >
                    <div
                      className="absolute bottom-0 left-0 right-0 transition-all duration-150"
                      style={{ height: `${fillPct}%`, backgroundColor: `${fl.color}BB` }}
                    />
                    <span className="relative z-10 text-[10px] font-mono font-bold text-white drop-shadow block mt-0.5">
                      {fl.key}
                    </span>
                    {active && (
                      <span className="relative z-10 text-[9px] font-mono text-[#FEF3C7] block mt-2">
                        {fl.activeRemaining.toFixed(0)}s
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="h-10 w-px bg-[#2D273A]" />

            {/* Action Skill Bar (Primary Q/LMB, Secondary E/RMB, Dash Space) */}
            <div className="flex items-center gap-1.5">
              {/* Primary Skill */}
              <button
                onClick={() => onToggleDrawer('skills')}
                className="relative w-12 h-12 rounded border border-[#D4A853]/80 bg-[#1A1624] flex flex-col items-center justify-center overflow-hidden hover:brightness-110"
                title={`Primary Skill: ${build.primarySkill.name} (Q / Click Enemy)`}
              >
                <Zap className="w-4 h-4" style={{ color: build.primarySkill.color }} />
                <span className="text-[9px] font-mono text-[#F5E6C8] mt-0.5 truncate max-w-[44px]">
                  {build.primarySkill.name.split(' ')[0]}
                </span>
                <span className="absolute top-0.5 left-1 text-[9px] font-mono text-[#D4A853]">Q</span>
                {hud.primaryCdRatio > 0.05 && (
                  <div
                    className="absolute inset-0 bg-black/55 origin-bottom"
                    style={{ transform: `scaleY(${hud.primaryCdRatio})` }}
                  />
                )}
              </button>

              {/* Secondary Skill */}
              <button
                onClick={() => onToggleDrawer('skills')}
                className="relative w-12 h-12 rounded border border-[#60A5FA]/75 bg-[#161926] flex flex-col items-center justify-center overflow-hidden hover:brightness-110"
                title={`Secondary Skill: ${build.secondarySkill.name} (E / Right-Click)`}
              >
                <Zap className="w-4 h-4" style={{ color: build.secondarySkill.color }} />
                <span className="text-[9px] font-mono text-[#DBEAFE] mt-0.5 truncate max-w-[44px]">
                  {build.secondarySkill.name.split(' ')[0]}
                </span>
                <span className="absolute top-0.5 left-1 text-[9px] font-mono text-[#93C5FD]">RMB</span>
                {hud.secondaryCdRatio > 0.05 && (
                  <div
                    className="absolute inset-0 bg-black/55 origin-bottom"
                    style={{ transform: `scaleY(${hud.secondaryCdRatio})` }}
                  />
                )}
              </button>

              {/* Dash Skill (Space) */}
              <button
                onClick={() => engineRef.current?.triggerDash()}
                className={`relative w-12 h-12 rounded border flex flex-col items-center justify-center overflow-hidden ${
                  hud.dashCdRemaining <= 0
                    ? 'border-[#34D399]/75 bg-[#11201D] hover:brightness-110'
                    : 'border-[#2D273A] bg-[#14111B]'
                }`}
                title="Shadow / Flame Dash (Spacebar — Invulnerable Evade)"
              >
                <Wind className="w-4 h-4 text-[#34D399]" />
                <span className="text-[9px] font-mono text-[#A7F3D0] mt-0.5">
                  {hud.dashCdRemaining > 0 ? `${hud.dashCdRemaining}s` : 'Dash'}
                </span>
                <span className="absolute top-0.5 left-1 text-[8px] font-mono text-[#6EE7B7]">SPC</span>
              </button>
            </div>

            <div className="h-10 w-px bg-[#2D273A]" />

            {/* PoE Drawer Panel Buttons */}
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'skills', label: availableSkillPoints > 0 ? `Skills (${availableSkillPoints})` : 'Skills', key: 'K' },
                  { id: 'passives', label: availablePassivePoints > 0 ? `Passives (${availablePassivePoints})` : 'Passives', key: 'P' },
                  { id: 'gear', label: 'Gear', key: 'I' },
                  { id: 'forge', label: 'Forge', key: 'C' },
                  { id: 'atlas', label: 'Atlas', key: 'M' },
                ] as { id: Exclude<DrawerPanelId, null>; label: string; key: string }[]
              ).map((btn) => {
                const open = activeDrawer === btn.id;
                return (
                  <button
                    key={btn.id}
                    onClick={() => onToggleDrawer(btn.id)}
                    className={`px-2.5 py-2 rounded border text-[11px] font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
                      open
                        ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15] font-semibold'
                        : 'bg-[#191622] border-[#332C44] text-[#EDE7DA] hover:border-[#D4A853]'
                    }`}
                  >
                    <span>{btn.label}</span>
                    <span className={`text-[9px] font-mono ${open ? 'text-[#2B1F09]' : 'text-[#8E859A]'}`}>
                      [{btn.key}]
                    </span>
                  </button>
                );
              })}

              <button
                onClick={onOpenSaveModal}
                className="px-2.5 py-2 rounded border border-[#332C44] bg-[#191622] text-[11px] text-[#C8C0B4] hover:border-[#D4A853] whitespace-nowrap"
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Iconic Sapphire Ward Globe + Portrait Badge */}
        <div className="relative w-[88px] h-[88px] rounded-full bg-[#0C1324] border-2 border-[#60A5FA]/75 shadow-2xl overflow-hidden shrink-0">
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#1E3A8A] via-[#2563EB] to-[#60A5FA] transition-all duration-100"
            style={{ height: `${wardPct}%` }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-[10px] font-semibold text-[#DBEAFE] drop-shadow">WARD</span>
            <span className="text-xs font-mono font-bold tabular-nums text-white drop-shadow">
              {hud.ward}
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#BFDBFE]/90 drop-shadow">
              /{hud.maxWard}
            </span>
          </div>
          <img
            src={originPortrait}
            alt={originName}
            referrerPolicy="no-referrer"
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full object-cover border border-[#D4A853] opacity-90 pointer-events-none"
          />
        </div>
      </div>

      {/* FULL-WIDTH BOTTOM EXPERIENCE BAR (Classic PoE Style) */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#120F17] border-t border-[#2A2535]">
        <div className="h-full bg-gradient-to-r from-[#A16207] via-[#D4A853] to-[#FDE68A] transition-all duration-150" style={{ width: `${xpPct}%` }} />
      </div>
    </div>
  );
};
