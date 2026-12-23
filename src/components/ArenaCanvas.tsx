import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Skull,
  Bot,
  Hand,
  Zap,
  Wind,
  Settings,
  Users,
  Crown,
  Send,
  Flame,
  Snowflake,
  Hammer,
  Home,
  RotateCcw,
} from 'lucide-react';
import { ActiveRunTarget, BuildSnapshot, CombatHudSnapshot, DropLogEntry, MovementMode } from '../game/types';
import { CoopChatMessage, CoopRoomSnapshot } from '../game/coopTypes';
import { ACT_BOSS_META } from '../game/data/atlas';
import { ORIGINS } from '../game/data/passiveWeb';
import { ArpgCombatEngine, CombatEvents } from '../game/engine/combatEngine';
import { IsometricThreeRenderer } from '../game/engine/isometricRenderer';
import { arpgAudio } from '../game/engine/audio';

export type DrawerPanelId = 'skills' | 'passives' | 'gear' | 'forge' | 'atlas' | 'coop' | null;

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
  movementMode: MovementMode;
  activeDrawer: DrawerPanelId;
  escapeMenuOpen: boolean;
  availableSkillPoints: number;
  availablePassivePoints: number;
  onToggleDrawer: (panel: Exclude<DrawerPanelId, null>) => void;
  onEscapeKey: () => void;
  onOpenEscapeMenu: () => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onEngineReady: (engine: ArpgCombatEngine) => void;
  combatEvents: CombatEvents;
  coopRoom: CoopRoomSnapshot | null;
  localClientId: string | null;
  chatMessages: CoopChatMessage[];
  onSendChat: (text: string) => void;
  onTownPortal: () => void;
  onReturnFromTown: () => void;
  canReturnFromTown: boolean;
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
  movementMode,
  activeDrawer,
  escapeMenuOpen,
  availableSkillPoints,
  availablePassivePoints,
  onToggleDrawer,
  onEscapeKey,
  onOpenEscapeMenu,
  onTogglePause,
  onToggleSpeed,
  onToggleMute,
  onEngineReady,
  combatEvents,
  coopRoom,
  localClientId,
  chatMessages,
  onSendChat,
  onTownPortal,
  onReturnFromTown,
  canReturnFromTown,
}) => {
  const webglMountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArpgCombatEngine | null>(null);
  const isoRef = useRef<IsometricThreeRenderer | null>(null);
  const eventsRef = useRef<CombatEvents>(combatEvents);
  eventsRef.current = combatEvents;

  const escapeRef = useRef<boolean>(escapeMenuOpen);
  escapeRef.current = escapeMenuOpen;
  const onEscapeRef = useRef(onEscapeKey);
  onEscapeRef.current = onEscapeKey;
  const onTownPortalRef = useRef(onTownPortal);
  onTownPortalRef.current = onTownPortal;

  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [quickChat, setQuickChat] = useState('');

  // Initialize Three.js Isometric 3D Renderer + ARPG Simulation once in isolated ref container
  useEffect(() => {
    const mountEl = webglMountRef.current;
    if (!mountEl) return;

    const proxyEvents: CombatEvents = {
      onMonsterKilled: (info) => eventsRef.current.onMonsterKilled(info),
      onZoneCleared: (run) => eventsRef.current.onZoneCleared(run),
      onEnterPortal: (run) => eventsRef.current.onEnterPortal?.(run),
      onMapPortalsExhausted: (run) => eventsRef.current.onMapPortalsExhausted?.(run),
      onInteractableOpened: (info) => eventsRef.current.onInteractableOpened?.(info),
      onHudUpdate: (snapshot) => eventsRef.current.onHudUpdate(snapshot),
    };

    const eng = new ArpgCombatEngine(build, activeRun, proxyEvents, movementMode);
    engineRef.current = eng;
    onEngineReady(eng);

    const iso = new IsometricThreeRenderer(mountEl);
    isoRef.current = iso;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = iso.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      eng.step(dt);

      const rect = mountEl.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width));
      const cssH = Math.max(240, Math.round(rect.height));
      iso.resize(cssW, cssH);

      let overlayCtx: CanvasRenderingContext2D | null = null;
      const ov = overlayCanvasRef.current;
      if (ov) {
        const dpr = iso.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (ov.width !== targetW || ov.height !== targetH) {
          ov.width = targetW;
          ov.height = targetH;
        }
        overlayCtx = ov.getContext('2d');
        if (overlayCtx) overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      iso.renderFrame(eng.getRenderSnapshot(), dt, overlayCtx);

      if (iso.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      iso.dispose();
      isoRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global ARPG Keyboard Bindings
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        onEscapeRef.current();
        return;
      }

      // Block gameplay hotkeys while Escape Pause Menu is open
      if (escapeRef.current) return;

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
      if (e.code === 'KeyM') {
        e.preventDefault();
        onToggleDrawer('atlas');
        return;
      }
      if (e.code === 'KeyO') {
        e.preventDefault();
        onToggleDrawer('coop');
        return;
      }
      if (e.code === 'KeyT') {
        e.preventDefault();
        onTownPortalRef.current();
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
  }, [onToggleDrawer]);

  useEffect(() => {
    engineRef.current?.updateBuild(build);
  }, [build]);

  const runSignature = `${activeRun.mode}:${activeRun.zoneId || activeRun.waystone?.id || 'pinnacle'}:${activeRun.areaLevel}:${activeRun.isTown ? 'T' : 'C'}:${activeRun.isHideout ? 'H' : ''}:${activeRun.nextZoneLabel || ''}`;
  useEffect(() => {
    engineRef.current?.setRun(activeRun);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignature]);

  useEffect(() => {
    // Keep simulation live in Online Co-op so allies stay synchronized
    engineRef.current?.setControls(!coopRoom && (paused || escapeMenuOpen), speedMultiplier);
  }, [paused, escapeMenuOpen, speedMultiplier, coopRoom]);

  useEffect(() => {
    engineRef.current?.setMovementMode(movementMode);
  }, [movementMode]);

  useEffect(() => {
    arpgAudio.setMuted(muted);
  }, [muted]);

  const getLocalCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const hpPct = hud.maxHp > 0 ? Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100)) : 100;
  const esPct = hud.maxWard > 0 ? Math.max(0, Math.min(100, (hud.ward / hud.maxWard) * 100)) : 0;
  const manaPct = hud.maxMana > 0 ? Math.max(0, Math.min(100, (hud.mana / hud.maxMana) * 100)) : 0;
  const dashCdRatio = hud.dashMaxCd > 0 ? Math.max(0, Math.min(1, hud.dashCdRemaining / hud.dashMaxCd)) : 0;
  const bossPct = hud.bossMaxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;
  const progressPct = hud.killsToBoss > 0 ? Math.min(100, (hud.killsInZone / hud.killsToBoss) * 100) : 0;
  const xpPct = xpToNext > 0 ? Math.min(100, (xp / xpToNext) * 100) : 0;

  return (
    <div className="relative w-full h-full bg-[#0B0A0D] overflow-hidden select-none">
      {/* FULL-SCREEN INTERACTIVE 3D ISOMETRIC VIEWPORT */}
      <div
        className={`relative w-full h-full ${hoverInteractive ? 'cursor-pointer' : 'cursor-crosshair'}`}
        onMouseMove={(e) => {
          const iso = isoRef.current;
          const eng = engineRef.current;
          if (!iso || !eng) return;
          const { x, y } = getLocalCoords(e);
          const { wx, wy } = iso.screenToWorld(x, y);
          eng.setMouseWorld(wx, wy);
          const hitLabel = iso.pickScreenLabel(x, y);
          setHoverInteractive(Boolean(hitLabel));
        }}
        onMouseDown={(e) => {
          const iso = isoRef.current;
          const eng = engineRef.current;
          if (!iso || !eng || escapeMenuOpen) return;
          const { x, y } = getLocalCoords(e);
          const { wx, wy } = iso.screenToWorld(x, y);
          const hit = iso.pickScreenLabel(x, y);
          eng.handleWorldMouseDown(
            e.button,
            wx,
            wy,
            e.shiftKey,
            hit?.kind === 'loot' ? hit.id : null,
            hit?.kind === 'interactable' ? hit.id : null,
            hit?.kind === 'portal'
          );
        }}
        onMouseUp={(e) => engineRef.current?.handleMouseUp(e.button)}
        onMouseLeave={() => {
          engineRef.current?.handleMouseUp(0);
          setHoverInteractive(false);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Dedicated empty WebGL mount container */}
        <div ref={webglMountRef} className="w-full h-full" />

        {/* Projected 2D HUD Layer (Damage numbers, HP bars, Clickable Loot/Interactable Tags, Minimap) */}
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      </div>

      {/* TOP-LEFT: Zone Title, Boss Progress & Recent Drops */}
      <div className="absolute top-3.5 left-4 pointer-events-none space-y-2 max-w-sm">
        <div
          className={`rounded-md px-3.5 py-2 border ${
            hud.isTown || activeRun.isTown
              ? 'bg-[#131018]/94 border-[#6B5432]'
              : 'bg-[#0E0C14]/92 border-[#2F293D]'
          }`}
        >
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[#F5E6C8]">{activeRun.name}</h2>
            <span className="text-[11px] font-mono text-[#D4A853]">
              {hud.isHideout || activeRun.isHideout
                ? 'Hideout Sanctuary'
                : hud.isTown || activeRun.isTown
                ? `Act ${activeRun.townAct || 1} Town`
                : `Lv ${activeRun.areaLevel}`}
            </span>
          </div>

          {hud.isTown || activeRun.isTown ? (
            <div className="mt-1 space-y-1.5">
              <div className="text-[11px] font-mono text-[#D4A853]/90">
                Safe Sanctuary · Life, ES, Mana &amp; Flasks Refilled
              </div>
              <div className="text-[10px] font-mono text-[#9E9589]">
                Click physical Stash, Forge, Vendors, or Waypoint in courtyard
              </div>
              {canReturnFromTown && (
                <div className="flex items-center gap-1.5 flex-wrap pointer-events-auto pt-0.5">
                  <button
                    onClick={onReturnFromTown}
                    className="px-2.5 py-1 rounded bg-[#102436] border border-[#38BDF8]/80 text-[#E0F2FE] hover:bg-[#17334C] text-[11px] font-semibold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3 text-[#38BDF8]" />
                    <span>{activeRun.nextZoneLabel || 'Return Portal'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#9E9589] mt-0.5">
                <span>IIQ +{activeRun.iiq + build.itemQuantity}%</span>
                <span>·</span>
                <span>IIR +{activeRun.iir + build.itemRarity}%</span>
                <span>·</span>
                <span>DPS {hud.liveDps.toLocaleString()}</span>
                {hud.portalsRemaining !== null && (
                  <>
                    <span>·</span>
                    <span className={hud.portalsRemaining <= 2 ? 'text-[#F87171] font-semibold' : 'text-[#38BDF8]'}>
                      {hud.portalsRemaining}/6 Portals
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-[#221D16] rounded-xs overflow-hidden">
                  <div className="h-full bg-[#D4A853] transition-all duration-150" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[#D4A853]">
                  {hud.bossActive ? 'Boss Spawned' : `${hud.killsInZone}/${hud.killsToBoss} Boss`}
                </span>
              </div>
            </>
          )}
        </div>

        {recentDrops.length > 0 && (
          <div className="space-y-1">
            {recentDrops.slice(0, 3).map((d) => (
              <div
                key={d.id}
                className={`inline-block mr-2 px-2 py-0.5 rounded bg-[#0E0C13]/88 border border-[#2B2636] text-[11px] ${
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

        {/* POEXILE-STYLE CO-OP PARTY SIDEBAR & COMPACT LIVE CHAT */}
        {coopRoom && (
          <div className="pointer-events-auto w-[248px] bg-[#0E0C15]/92 border border-[#32435C] rounded-md p-2.5 space-y-2 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#232033] pb-1.5">
              <button
                onClick={() => onToggleDrawer('coop')}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#38BDF8] hover:text-[#7DD3FC]"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Party {coopRoom.members.length}/4</span>
              </button>
              <span className="text-[10px] font-mono text-[#D4A853]">
                {coopRoom.roomCode} · +{coopRoom.partyLootBonusPct}% Loot
              </span>
            </div>

            <div className="space-y-1.5">
              {coopRoom.members.map((m) => {
                const meta = ORIGINS[m.origin] || ORIGINS.vanguard;
                const mHpPct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                const mWardPct = m.maxWard > 0 ? Math.max(0, Math.min(100, (m.ward / m.maxWard) * 100)) : 0;
                const isSelf = m.clientId === localClientId;
                return (
                  <div key={m.clientId} className="flex items-center gap-2">
                    <img
                      src={meta.portrait}
                      alt={meta.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded object-cover border shrink-0"
                      style={{ borderColor: m.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-[#F5E6C8] truncate flex items-center gap-1">
                          {m.isHost && <Crown className="w-2.5 h-2.5 text-[#D4A853] shrink-0" />}
                          {m.name}
                          {isSelf ? ' (You)' : ''}
                        </span>
                        <span className="font-mono text-[#9E9589]">Lv {m.level}</span>
                      </div>
                      <div className="h-1.5 bg-[#1B1622] rounded-xs overflow-hidden relative mt-0.5">
                        <div className="h-full bg-[#DC2626]" style={{ width: `${mHpPct}%` }} />
                        {mWardPct > 0 && (
                          <div className="absolute top-0 left-0 h-[2px] bg-[#38BDF8]" style={{ width: `${mWardPct}%` }} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Live Party Chat */}
            <div className="pt-1.5 border-t border-[#232033] space-y-1.5">
              <div className="max-h-[72px] overflow-y-auto space-y-0.5 text-[10px] leading-snug">
                {chatMessages.slice(-4).map((msg) => (
                  <div key={msg.id} className={msg.system ? 'text-[#D4A853] italic' : 'text-[#EDE7DA]'}>
                    {!msg.system && <span className="font-semibold text-[#38BDF8] mr-1">{msg.senderName}:</span>}
                    <span>{msg.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickChat.trim()) return;
                  onSendChat(quickChat);
                  setQuickChat('');
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={quickChat}
                  onChange={(e) => setQuickChat(e.target.value)}
                  maxLength={200}
                  placeholder="Party chat..."
                  className="flex-1 min-w-0 px-2 py-1 text-[10px] rounded bg-[#09080E] border border-[#2C263B] text-[#EDE7DA] placeholder-[#6E667A] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  className="p-1 rounded bg-[#1E293B] border border-[#38BDF8]/60 text-[#E0F2FE] hover:bg-[#273852]"
                  title="Send party chat"
                >
                  <Send className="w-3 h-3" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* TOP-CENTER: Boss Health Bar (Themed per Unique Act Boss) */}
      {hud.bossActive && (() => {
        const bMeta = hud.bossVariant ? ACT_BOSS_META[hud.bossVariant] : null;
        const borderCol = bMeta?.borderColor || '#C82828';
        const barGrad = bMeta?.barGradient || 'from-[#991B1B] via-[#DC2626] to-[#F59E0B]';
        const accentCol = bMeta?.accentColor || '#EF4444';
        const maxPhases = bMeta?.phases || 2;
        return (
          <div
            className="absolute top-3.5 left-1/2 -translate-x-1/2 w-[min(500px,56vw)] bg-[#110C15]/95 border rounded-md px-4 py-2.5 pointer-events-none shadow-2xl"
            style={{ borderColor: borderCol }}
          >
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeRun.mode === 'pinnacle' ? (
                  <img
                    src="/src/assets/images/boss_ashen_sovereign_1797960593893.jpg"
                    alt="The Ashen Sovereign"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded object-cover border border-[#D4A853] shrink-0"
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded border flex items-center justify-center shrink-0 bg-[#18121F]"
                    style={{ borderColor: borderCol }}
                  >
                    {hud.bossVariant === 'act1_prelate' ? (
                      <Flame className="w-4 h-4" style={{ color: accentCol }} />
                    ) : hud.bossVariant === 'act2_archlich' ? (
                      <Snowflake className="w-4 h-4" style={{ color: accentCol }} />
                    ) : hud.bossVariant === 'act3_forgetitan' ? (
                      <Hammer className="w-4 h-4" style={{ color: accentCol }} />
                    ) : hud.bossVariant === 'act4_herald' ? (
                      <Crown className="w-4 h-4" style={{ color: accentCol }} />
                    ) : (
                      <Skull className="w-4 h-4 text-[#EF4444]" />
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#F5E6C8] truncate">{hud.bossName}</span>
                    {(bMeta || hud.bossPhase > 1) && (
                      <span
                        className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#1B1424] border shrink-0"
                        style={{ color: accentCol, borderColor: `${borderCol}88` }}
                      >
                        Phase {hud.bossPhase}/{maxPhases}
                      </span>
                    )}
                  </div>
                  {(bMeta?.title || hud.bossTitle) && (
                    <div className="text-[10px] font-mono text-[#B7AFA2] truncate">
                      {bMeta?.title || hud.bossTitle}
                    </div>
                  )}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#F2E9D8] shrink-0">
                {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
              </span>
            </div>
            <div className="h-2.5 bg-[#1E141B] rounded-xs overflow-hidden relative">
              <div
                className={`h-full bg-gradient-to-r ${barGrad} transition-all duration-100`}
                style={{ width: `${bossPct}%` }}
              />
              {/* Phase Threshold Tick Markers */}
              {bMeta && maxPhases === 3 ? (
                <>
                  <div className="absolute top-0 bottom-0 left-[35%] w-px bg-[#0B0A0D]/80" />
                  <div className="absolute top-0 bottom-0 left-[65%] w-px bg-[#0B0A0D]/80" />
                </>
              ) : bMeta ? (
                <div
                  className="absolute top-0 bottom-0 w-px bg-[#0B0A0D]/80"
                  style={{ left: hud.bossVariant === 'act3_forgetitan' ? '50%' : '55%' }}
                />
              ) : null}
            </div>
            {hud.bossAbilityBanner && (
              <div
                className="mt-1.5 text-center text-[11px] font-display font-semibold tracking-wide"
                style={{ color: accentCol }}
              >
                {hud.bossAbilityBanner}
              </div>
            )}
          </div>
        );
      })()}

      {/* TOP-RIGHT (Below Minimap): Auto-Farm, Pause, Audio & Menu */}
      <div className="absolute top-[148px] right-4 flex items-center gap-1.5">
        <button
          onClick={() => {
            const eng = engineRef.current;
            if (eng) eng.setAutoPilot(!eng.isAutoPilot());
          }}
          className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors flex items-center gap-1 whitespace-nowrap ${
            hud.autoPilot
              ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15]'
              : 'bg-[#120F18]/94 border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]'
          }`}
          title="Toggle Auto-Farm Assist (Tab)"
        >
          {hud.autoPilot ? <Bot className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5 text-[#D4A853]" />}
          <span>{hud.autoPilot ? 'Auto: ON' : movementMode === 'wasd' ? 'WASD' : 'Mouse'}</span>
        </button>

        {hud.autoPilot && (
          <button
            onClick={onToggleSpeed}
            className="px-2 py-1 text-[11px] font-mono rounded bg-[#120F18]/94 border border-[#342D44] text-[#D4A853] hover:border-[#D4A853]"
            title="Auto-Farm Speed"
          >
            {speedMultiplier}x
          </button>
        )}

        <button
          onClick={onTogglePause}
          className="p-1.5 rounded bg-[#120F18]/94 border border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]"
          title={paused ? 'Resume' : 'Pause'}
          aria-label={paused ? 'Resume' : 'Pause'}
        >
          {paused ? <Play className="w-3.5 h-3.5 text-[#D4A853]" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 rounded bg-[#120F18]/94 border border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]"
          title={muted ? 'Unmute' : 'Mute'}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-[#8E859A]" /> : <Volume2 className="w-3.5 h-3.5 text-[#D4A853]" />}
        </button>

        <button
          onClick={onOpenEscapeMenu}
          className="p-1.5 rounded bg-[#120F18]/94 border border-[#342D44] text-[#EDE7DA] hover:border-[#D4A853]"
          title="Menu & Settings (Esc)"
          aria-label="Menu and Settings"
        >
          <Settings className="w-3.5 h-3.5 text-[#D4A853]" />
        </button>
      </div>

      {/* PATH OF EXILE BOTTOM HUD: LIFE + ENERGY SHIELD GLOBE · FLASKS · SKILLS · MENUS · MANA GLOBE */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-end gap-3 max-w-[98vw] px-2">
        {/* LEFT: Blood Crimson Life Globe with Path of Exile Energy Shield Crescent Overlay */}
        <div
          className={`relative w-[90px] h-[90px] rounded-full bg-[#160B0E] border-2 shadow-2xl overflow-hidden shrink-0 ${
            hud.ward > 0 ? 'border-[#7DD3FC] shadow-[0_0_16px_rgba(56,189,248,0.45)]' : 'border-[#D4A853]/80'
          }`}
          title={`Life: ${hud.hp}/${hud.maxHp} · Energy Shield: ${hud.ward}/${hud.maxWard}`}
        >
          {/* Crimson Life Fill */}
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#7F1D1D] via-[#B91C1C] to-[#EF4444] transition-all duration-100"
            style={{ height: `${hpPct}%` }}
          />

          {/* PoE-Style Energy Shield Luminous Cyan Overlay Shell (Left/Outer Crescent) */}
          {hud.maxWard > 0 && (
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <clipPath id="poe_es_fill_clip">
                  <rect x="0" y={100 - esPct} width="100" height={esPct} />
                </clipPath>
                <linearGradient id="poe_es_grad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.82" />
                  <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.88" />
                </linearGradient>
              </defs>
              {/* Crescent shell hugging left/outer arc of the Life globe */}
              <path
                d="M 50 2 A 48 48 0 1 0 50 98 A 34 48 0 1 1 50 2 Z"
                fill="url(#poe_es_grad)"
                clipPath="url(#poe_es_fill_clip)"
              />
              {esPct > 0 && (
                <path
                  d="M 50 3 A 47 47 0 1 0 50 97"
                  fill="none"
                  stroke="#E0F2FE"
                  strokeWidth="2.4"
                  strokeOpacity="0.85"
                  clipPath="url(#poe_es_fill_clip)"
                />
              )}
            </svg>
          )}

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)] pointer-events-none" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none leading-tight">
            <span className="text-[9px] font-semibold text-[#FDE68A] drop-shadow tracking-wide">LIFE</span>
            <span className="text-xs font-mono font-bold tabular-nums text-white drop-shadow">
              {hud.hp}
              <span className="text-[9px] font-normal text-[#FECACA]/90">/{hud.maxHp}</span>
            </span>
            {hud.maxWard > 0 && (
              <span className="text-[9px] font-mono font-semibold tabular-nums text-[#E0F2FE] drop-shadow mt-0.5">
                ES {hud.ward}/{hud.maxWard}
              </span>
            )}
          </div>
        </div>

        {/* CENTER HUD DOCK */}
        <div className="bg-[#120F18]/95 border border-[#342C44] rounded-lg px-3 py-2 space-y-2 shadow-2xl">
          <div className="flex items-center justify-between gap-4 text-[10px] font-mono text-[#9E9589] border-b border-[#252031] pb-1.5">
            <span className="truncate">
              {hud.isTown || activeRun.isTown
                ? `Safe Sanctuary · Click Stash, Vendors, Waypoint, Forge${hud.isHideout || activeRun.isHideout ? ', or Map Device' : ''} · ${movementMode === 'wasd' ? 'WASD to Walk' : 'LMB to Walk'} · T: ${canReturnFromTown ? 'Return Portal' : 'Town'}`
                : movementMode === 'wasd'
                ? `WASD: Move · LMB / Q: ${build.primarySkill.name} · RMB / E: ${build.secondarySkill.name} · T: ${activeRun.mode === 'campaign' ? 'Town Portal' : 'Hideout Portal'} · Space: Dash`
                : `LMB: Move & Interact · Shift+LMB / Q: ${build.primarySkill.name} · RMB / E: ${build.secondarySkill.name} · T: ${activeRun.mode === 'campaign' ? 'Town Portal' : 'Hideout Portal'}`}
            </span>
            <span className="text-[#D4A853] shrink-0 tabular-nums">
              {gold.toLocaleString()}g · Lv {level}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {/* 5 PoE Belt Flasks (Keys 1-5) */}
            <div className="flex items-center gap-1">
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
                    className={`relative w-8 h-12 rounded-sm border overflow-hidden transition-transform active:scale-95 ${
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

            {/* Active Skill Bar (PoE-style: Weapon Restrictions, Righteous Fire Toggle, Mana Cost; Dash keeps cooldown) */}
            <div className="flex items-center gap-1.5">
              {(() => {
                const pSkill = build.primarySkill;
                const sSkill = build.secondarySkill;
                const pOom = hud.mana < pSkill.manaCost;
                const sOom = hud.mana < sSkill.manaCost;
                const pRfOn = Boolean(pSkill.isToggleAura && hud.righteousFireActive);
                const sRfOn = Boolean(sSkill.isToggleAura && hud.righteousFireActive);
                return (
                  <>
                    <button
                      onClick={() => {
                        if (pSkill.isToggleAura && pSkill.usable && !hud.isTown) {
                          engineRef.current?.toggleRighteousFire();
                        } else {
                          onToggleDrawer('skills');
                        }
                      }}
                      className={`relative w-12 h-12 rounded border flex flex-col items-center justify-center overflow-hidden hover:brightness-110 transition-all ${
                        !pSkill.usable
                          ? 'border-[#EF4444]/85 bg-[#261116] opacity-80'
                          : pRfOn
                          ? 'border-[#FDE047] bg-[#2D180A] ring-1 ring-[#F97316] shadow-[0_0_12px_rgba(249,115,22,0.55)]'
                          : pOom
                          ? 'border-[#3B82F6]/45 bg-[#121321] opacity-75'
                          : 'border-[#D4A853]/80 bg-[#1A1624]'
                      }`}
                      title={
                        !pSkill.usable
                          ? `Primary ${pSkill.name} — UNUSABLE: ${pSkill.unusableReason}`
                          : pSkill.isToggleAura
                          ? `Primary Toggle Aura: ${pSkill.name} (${movementMode === 'wasd' ? 'LMB / Q' : 'Q'} or Click to Toggle ${pRfOn ? 'OFF' : 'ON'}) · ${pSkill.rfBurnDps?.toLocaleString()} Burn DPS · +${pSkill.rfSpellDamageBonusPct}% More Spell Damage`
                          : `Primary ${pSkill.isSpell ? 'Spell' : 'Attack'}: ${pSkill.name} (${movementMode === 'wasd' ? 'LMB / Q' : 'Q / Click Enemy'}) · ${pSkill.castsPerSec} ${pSkill.isSpell ? 'CPS' : 'APS'} · ${pSkill.manaCost} Mana · Requires: ${pSkill.requirementLabel}`
                      }
                    >
                      {pSkill.isToggleAura ? (
                        <Flame className="w-4 h-4" style={{ color: pSkill.usable ? pSkill.color : '#F87171' }} />
                      ) : (
                        <Zap className="w-4 h-4" style={{ color: pSkill.usable ? pSkill.color : '#F87171' }} />
                      )}
                      <span className="text-[9px] font-mono text-[#F5E6C8] mt-0.5 truncate max-w-[44px]">
                        {pSkill.name.split(' ')[0]}
                      </span>
                      <span className="absolute top-0.5 left-1 text-[8px] font-mono text-[#D4A853]">
                        {movementMode === 'wasd' ? 'LMB' : 'Q'}
                      </span>
                      {!pSkill.usable ? (
                        <span className="absolute top-0.5 right-0.5 text-[7px] font-mono font-bold text-[#FCA5A5] bg-[#7F1D1D]/90 px-0.5 rounded-xs">
                          REQ
                        </span>
                      ) : pSkill.isToggleAura ? (
                        <span
                          className={`absolute top-0.5 right-0.5 text-[7px] font-mono font-bold px-0.5 rounded-xs ${
                            pRfOn ? 'text-[#FEF08A] bg-[#9A3412]/90' : 'text-[#9E9589]'
                          }`}
                        >
                          {pRfOn ? 'ON' : 'OFF'}
                        </span>
                      ) : (
                        <span
                          className={`absolute top-0.5 right-1 text-[8px] font-mono font-bold ${
                            pOom ? 'text-[#F87171]' : 'text-[#60A5FA]'
                          }`}
                        >
                          {pSkill.manaCost}
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        if (sSkill.isToggleAura && sSkill.usable && !hud.isTown) {
                          engineRef.current?.toggleRighteousFire();
                        } else {
                          onToggleDrawer('skills');
                        }
                      }}
                      className={`relative w-12 h-12 rounded border flex flex-col items-center justify-center overflow-hidden hover:brightness-110 transition-all ${
                        !sSkill.usable
                          ? 'border-[#EF4444]/85 bg-[#261116] opacity-80'
                          : sRfOn
                          ? 'border-[#FDE047] bg-[#2D180A] ring-1 ring-[#F97316] shadow-[0_0_12px_rgba(249,115,22,0.55)]'
                          : sOom
                          ? 'border-[#3B82F6]/45 bg-[#121321] opacity-75'
                          : 'border-[#60A5FA]/75 bg-[#161926]'
                      }`}
                      title={
                        !sSkill.usable
                          ? `Secondary ${sSkill.name} — UNUSABLE: ${sSkill.unusableReason}`
                          : sSkill.isToggleAura
                          ? `Secondary Toggle Aura: ${sSkill.name} (RMB / E or Click to Toggle ${sRfOn ? 'OFF' : 'ON'}) · ${sSkill.rfBurnDps?.toLocaleString()} Burn DPS · +${sSkill.rfSpellDamageBonusPct}% More Spell Damage`
                          : `Secondary ${sSkill.isSpell ? 'Spell' : 'Attack'}: ${sSkill.name} (RMB / E) · ${sSkill.castsPerSec} ${sSkill.isSpell ? 'CPS' : 'APS'} · ${sSkill.manaCost} Mana · Requires: ${sSkill.requirementLabel}`
                      }
                    >
                      {sSkill.isToggleAura ? (
                        <Flame className="w-4 h-4" style={{ color: sSkill.usable ? sSkill.color : '#F87171' }} />
                      ) : (
                        <Zap className="w-4 h-4" style={{ color: sSkill.usable ? sSkill.color : '#F87171' }} />
                      )}
                      <span className="text-[9px] font-mono text-[#DBEAFE] mt-0.5 truncate max-w-[44px]">
                        {sSkill.name.split(' ')[0]}
                      </span>
                      <span className="absolute top-0.5 left-1 text-[8px] font-mono text-[#93C5FD]">RMB</span>
                      {!sSkill.usable ? (
                        <span className="absolute top-0.5 right-0.5 text-[7px] font-mono font-bold text-[#FCA5A5] bg-[#7F1D1D]/90 px-0.5 rounded-xs">
                          REQ
                        </span>
                      ) : sSkill.isToggleAura ? (
                        <span
                          className={`absolute top-0.5 right-0.5 text-[7px] font-mono font-bold px-0.5 rounded-xs ${
                            sRfOn ? 'text-[#FEF08A] bg-[#9A3412]/90' : 'text-[#9E9589]'
                          }`}
                        >
                          {sRfOn ? 'ON' : 'OFF'}
                        </span>
                      ) : (
                        <span
                          className={`absolute top-0.5 right-1 text-[8px] font-mono font-bold ${
                            sOom ? 'text-[#F87171]' : 'text-[#60A5FA]'
                          }`}
                        >
                          {sSkill.manaCost}
                        </span>
                      )}
                    </button>
                  </>
                );
              })()}

              <button
                onClick={() => engineRef.current?.triggerDash()}
                className={`relative w-12 h-12 rounded border flex flex-col items-center justify-center overflow-hidden ${
                  hud.dashCdRemaining <= 0
                    ? 'border-[#34D399]/75 bg-[#11201D] hover:brightness-110'
                    : 'border-[#2D273A] bg-[#14111B]'
                }`}
                title={`Dash (Spacebar — Invulnerable Evade · ${hud.dashMaxCd}s Cooldown)`}
              >
                <Wind className="w-4 h-4 text-[#34D399]" />
                <span className="relative z-10 text-[9px] font-mono text-[#A7F3D0] mt-0.5">
                  {hud.dashCdRemaining > 0 ? `${hud.dashCdRemaining}s` : 'Dash'}
                </span>
                <span className="relative z-10 absolute top-0.5 left-1 text-[8px] font-mono text-[#6EE7B7]">SPC</span>
                {dashCdRatio > 0.02 && (
                  <div
                    className="absolute inset-0 bg-black/60 origin-bottom pointer-events-none"
                    style={{ transform: `scaleY(${dashCdRatio})` }}
                  />
                )}
              </button>
            </div>

            <div className="h-10 w-px bg-[#2D273A]" />

            {/* Overlay Panel Buttons */}
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'skills', label: availableSkillPoints > 0 ? `Skills (${availableSkillPoints})` : 'Skills', key: 'K' },
                  { id: 'passives', label: availablePassivePoints > 0 ? `Passives (${availablePassivePoints})` : 'Passives', key: 'P' },
                  { id: 'gear', label: 'Gear', key: 'I' },
                  { id: 'atlas', label: 'Atlas', key: 'M' },
                  { id: 'coop', label: coopRoom ? `Co-op (${coopRoom.members.length}/4)` : 'Co-op', key: 'O' },
                ] as { id: Exclude<DrawerPanelId, null>; label: string; key: string }[]
              ).map((btn) => {
                const open = activeDrawer === btn.id;
                const isCoopActive = btn.id === 'coop' && Boolean(coopRoom);
                return (
                  <button
                    key={btn.id}
                    onClick={() => onToggleDrawer(btn.id)}
                    className={`px-2.5 py-2 rounded border text-[11px] font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
                      open
                        ? 'bg-[#D4A853] border-[#FDE68A] text-[#110F15] font-semibold'
                        : isCoopActive
                        ? 'bg-[#122030] border-[#38BDF8] text-[#E0F2FE] hover:border-[#7DD3FC]'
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
                onClick={onTownPortal}
                title={
                  hud.isTown || activeRun.isTown
                    ? canReturnFromTown
                      ? 'Take Return Portal back to combat zone (T)'
                      : 'Open Waypoint / World Map (T)'
                    : activeRun.mode === 'campaign'
                    ? 'Open Portal to current Act Town (T)'
                    : 'Open Portal to Ashen Hideout (T)'
                }
                className={`px-2.5 py-2 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap flex items-center gap-1 ${
                  (hud.isTown || activeRun.isTown) && canReturnFromTown
                    ? 'bg-[#10263A] border-[#38BDF8] text-[#E0F2FE] hover:bg-[#173652]'
                    : 'bg-[#1E1A2A] border-[#6B5432] text-[#FDE68A] hover:border-[#D4A853]'
                }`}
              >
                {(hud.isTown || activeRun.isTown) && canReturnFromTown ? (
                  <RotateCcw className="w-3 h-3 text-[#38BDF8]" />
                ) : (
                  <Home className="w-3 h-3 text-[#D4A853]" />
                )}
                <span>
                  {hud.isTown || activeRun.isTown
                    ? canReturnFromTown
                      ? 'Return'
                      : 'Town'
                    : activeRun.mode === 'campaign'
                    ? 'Town'
                    : 'Hideout'}
                </span>
                <span className="text-[9px] font-mono text-[#B7AFA2]">[T]</span>
              </button>

              <button
                onClick={onOpenEscapeMenu}
                className="px-2.5 py-2 rounded border border-[#332C44] bg-[#191622] text-[11px] text-[#C8C0B4] hover:border-[#D4A853] whitespace-nowrap"
              >
                Menu [Esc]
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Deep Sapphire Mana Globe */}
        <div
          className="relative w-[90px] h-[90px] rounded-full bg-[#091024] border-2 border-[#3B82F6]/85 shadow-2xl overflow-hidden shrink-0"
          title={`Mana: ${hud.mana}/${hud.maxMana} · Regen: ${build.manaRegen}/s`}
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#172554] via-[#1D4ED8] to-[#3B82F6] transition-all duration-100"
            style={{ height: `${manaPct}%` }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)] pointer-events-none" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none leading-tight">
            <span className="text-[9px] font-semibold text-[#DBEAFE] drop-shadow tracking-wide">MANA</span>
            <span className="text-xs font-mono font-bold tabular-nums text-white drop-shadow">{hud.mana}</span>
            <span className="text-[9px] font-mono tabular-nums text-[#BFDBFE]/90 drop-shadow">/{hud.maxMana}</span>
          </div>
          <img
            src={originPortrait}
            alt={originName}
            referrerPolicy="no-referrer"
            className="absolute bottom-1 right-1 w-6 h-6 rounded-full object-cover border border-[#D4A853] opacity-90 pointer-events-none"
          />
        </div>
      </div>

      {/* FULL-WIDTH BOTTOM EXPERIENCE BAR */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#120F17] border-t border-[#2A2535]">
        <div
          className="h-full bg-gradient-to-r from-[#A16207] via-[#D4A853] to-[#FDE68A] transition-all duration-150"
          style={{ width: `${xpPct}%` }}
        />
      </div>
    </div>
  );
};
