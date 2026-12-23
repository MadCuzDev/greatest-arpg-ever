import React, { useMemo, useRef, useState } from 'react';
import { Search, ZoomIn, ZoomOut, Compass, Gem } from 'lucide-react';
import {
  ORIGINS,
  PASSIVE_NODES,
  PASSIVE_NODE_MAP,
  PASSIVE_THEME_LIST,
  PassiveThemeId,
  PassiveThemeMeta,
  canAllocatePassive,
  canRefundPassive,
  getPassiveNodeTheme,
} from '../game/data/passiveWeb';
import { GameState, PassiveJewel, PassiveNodeDef } from '../game/types';

interface PassiveWebPanelProps {
  state: GameState;
  availablePassivePoints: number;
  onAllocatePassive: (nodeId: string) => void;
  onRefundPassive: (nodeId: string) => void;
  onSocketJewel: (nodeId: string, jewelId: string | null) => void;
}

export const PassiveWebPanel: React.FC<PassiveWebPanelProps> = ({
  state,
  availablePassivePoints,
  onAllocatePassive,
  onRefundPassive,
  onSocketJewel,
}) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.42);
  const [search, setSearch] = useState('');
  const [activeThemeFilter, setActiveThemeFilter] = useState<PassiveThemeId | null>(null);
  const [matchCursor, setMatchCursor] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(ORIGINS[state.origin].startNodeId);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const allocatedSet = useMemo(() => new Set(state.allocatedPassives), [state.allocatedPassives]);
  const originStartId = ORIGINS[state.origin].startNodeId;

  // Precompute theme metadata for every passive node once
  const nodeThemeMap = useMemo(() => {
    const map: Record<string, PassiveThemeMeta> = {};
    for (const n of PASSIVE_NODES) {
      map[n.id] = getPassiveNodeTheme(n);
    }
    return map;
  }, []);

  // Deduplicated edges for crisp rendering
  const edges = useMemo(() => {
    const out: [PassiveNodeDef, PassiveNodeDef][] = [];
    const seen = new Set<string>();
    for (const n of PASSIVE_NODES) {
      for (const cId of n.connections) {
        const key = [n.id, cId].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        const target = PASSIVE_NODE_MAP[cId];
        if (target) out.push([n, target]);
      }
    }
    return out;
  }, []);

  const searchLower = search.trim().toLowerCase();
  const matchingList = useMemo(() => {
    if (!searchLower) return [] as PassiveNodeDef[];
    return PASSIVE_NODES.filter((n) => {
      const theme = nodeThemeMap[n.id];
      const hay = `${n.name} ${n.description} ${n.downside || ''} ${n.cluster || ''} ${n.kind} ${theme?.label || ''}`.toLowerCase();
      return hay.includes(searchLower);
    });
  }, [searchLower, nodeThemeMap]);
  const matchingIds = useMemo(() => new Set(matchingList.map((n) => n.id)), [matchingList]);

  const jumpToNextMatch = () => {
    if (matchingList.length === 0) return;
    const idx = matchCursor % matchingList.length;
    const target = matchingList[idx];
    setSelectedNodeId(target.id);
    setPan({ x: -target.x, y: -target.y });
    setZoom((z) => Math.max(z, 0.82));
    setMatchCursor((c) => c + 1);
  };

  const selectedNode = PASSIVE_NODE_MAP[selectedNodeId] || PASSIVE_NODES[0];
  const selectedTheme = nodeThemeMap[selectedNode.id] || PASSIVE_THEME_LIST[0];
  const isSelectedAllocated = allocatedSet.has(selectedNode.id);
  const canAllocSelected = availablePassivePoints > 0 && canAllocatePassive(selectedNode.id, state.allocatedPassives);
  const canRefundSelected =
    isSelectedAllocated &&
    canRefundPassive(selectedNode.id, state.allocatedPassives, originStartId) &&
    (state.currencies.unmaking > 0 || state.gold >= 50);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-passive-node]')) return;
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current.active) return;
    const dx = (e.clientX - draggingRef.current.startX) / zoom;
    const dy = (e.clientY - draggingRef.current.startY) / zoom;
    setPan({ x: draggingRef.current.origX + dx, y: draggingRef.current.origY + dy });
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    setZoom((z) => Math.max(0.18, Math.min(2.2, z * (e.deltaY > 0 ? 0.9 : 1.11))));
  };

  const handleNodeClick = (node: PassiveNodeDef) => {
    setSelectedNodeId(node.id);
    if (availablePassivePoints > 0 && canAllocatePassive(node.id, state.allocatedPassives)) {
      onAllocatePassive(node.id);
    }
  };

  const viewW = 1480 / zoom;
  const viewH = 1140 / zoom;
  const viewX = -viewW / 2 - pan.x;
  const viewY = -viewH / 2 - pan.y;

  const socketedJewel: PassiveJewel | undefined =
    selectedNode.kind === 'jewel' ? state.socketedJewels[selectedNode.id] : undefined;

  return (
    <div className="flex flex-col h-full p-4 space-y-2.5 overflow-hidden">
      {/* Toolbar: Points, Search & Zoom Controls */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Shared Passive Web</h3>
          <span className="text-xs font-mono tabular-nums text-[#D4A853]">
            {availablePassivePoints} Points Available
          </span>
          <span className="text-xs text-[#8E859A] font-mono tabular-nums">
            · {state.allocatedPassives.length} / {PASSIVE_NODES.length} Allocated
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-[#8E859A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setMatchCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') jumpToNextMatch();
              }}
              placeholder="Search fire, crit, proj, jewel..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#110F17] border border-[#2C2738] rounded text-[#EDE7DA] placeholder-[#6F677D] focus:outline-none focus:border-[#D4A853] w-48"
            />
            {searchLower && (
              <button
                onClick={jumpToNextMatch}
                disabled={matchingList.length === 0}
                className="px-2 py-1.5 rounded bg-[#181520] border border-[#38BDF8]/60 text-[11px] font-mono text-[#7DD3FC] hover:bg-[#1E293B] disabled:opacity-40 whitespace-nowrap"
                title="Jump to matching node"
              >
                {matchingList.length} found
              </button>
            )}
          </div>
          <button
            onClick={() => setZoom((z) => Math.min(2.2, z * 1.25))}
            className="p-1.5 rounded bg-[#181520] border border-[#2C2738] text-[#C8C0B4] hover:border-[#D4A853]"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.18, z / 1.25))}
            className="p-1.5 rounded bg-[#181520] border border-[#2C2738] text-[#C8C0B4] hover:border-[#D4A853]"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const startNode = PASSIVE_NODE_MAP[originStartId];
              setPan(startNode ? { x: -startNode.x, y: -startNode.y } : { x: 0, y: 0 });
              setZoom(0.92);
            }}
            className="px-2.5 py-1.5 rounded bg-[#181520] border border-[#2C2738] text-xs text-[#C8C0B4] hover:border-[#D4A853] flex items-center gap-1 whitespace-nowrap"
            title="Center on your Origin Hub"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Origin</span>
          </button>
          <button
            onClick={() => {
              setPan({ x: 0, y: 0 });
              setZoom(0.42);
            }}
            className="px-2.5 py-1.5 rounded bg-[#181520] border border-[#2C2738] text-xs text-[#D4A853] hover:border-[#D4A853] whitespace-nowrap"
            title="Fit entire Passive Web"
          >
            Fit All
          </button>
        </div>
      </div>

      {/* Interactive Theme Color Legend (Click any theme to highlight those nodes) */}
      <div className="flex items-center gap-1.5 flex-wrap bg-[#120F18] border border-[#262133] rounded-md px-2.5 py-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E859A] mr-1">
          Themes:
        </span>
        {PASSIVE_THEME_LIST.map((theme) => {
          const active = activeThemeFilter === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => setActiveThemeFilter(active ? null : theme.id)}
              title={`Highlight ${theme.label} nodes`}
              className={`px-2 py-0.5 rounded text-[10px] font-mono flex items-center gap-1.5 border transition-all ${
                active
                  ? 'bg-[#221D2E] text-white shadow-sm'
                  : activeThemeFilter
                  ? 'bg-[#14111B] border-[#252030] text-[#7B738A] opacity-65 hover:opacity-100'
                  : 'bg-[#161320] border-[#2A2536] text-[#C8C0B4] hover:border-[#524869]'
              }`}
              style={
                active
                  ? { borderColor: theme.accent, boxShadow: `0 0 8px ${theme.edgeTint}` }
                  : undefined
              }
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border"
                style={{
                  backgroundColor: theme.allocFill,
                  borderColor: theme.accent,
                }}
              />
              <span>{theme.shortLabel}</span>
            </button>
          );
        })}
        {activeThemeFilter && (
          <button
            type="button"
            onClick={() => setActiveThemeFilter(null)}
            className="ml-auto px-2 py-0.5 rounded text-[10px] font-mono text-[#D4A853] hover:text-[#FDE68A]"
          >
            Clear Filter
          </button>
        )}
      </div>

      {/* Main Pan/Zoom SVG Web + Bottom Node Inspector */}
      <div className="flex-1 min-h-[300px] bg-[#0C0A11] border border-[#2A2535] rounded-lg relative overflow-hidden">
        <svg
          viewBox={`${viewX} ${viewY} ${viewW} ${viewH}`}
          className="w-full h-full cursor-grab active:cursor-grabbing select-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
        >
          {/* Decorative Concentric Astrolabe Rings */}
          <circle cx="0" cy="0" r="165" fill="none" stroke="rgba(212,168,83,0.09)" strokeWidth="2" />
          <circle cx="0" cy="0" r="295" fill="none" stroke="rgba(212,168,83,0.07)" strokeWidth="2" strokeDasharray="8 8" />
          <circle cx="0" cy="0" r="455" fill="none" stroke="rgba(200,40,40,0.08)" strokeWidth="2" />
          <ellipse cx="0" cy="0" rx="655" ry="545" fill="none" stroke="rgba(212,168,83,0.09)" strokeWidth="2.5" strokeDasharray="12 10" />
          <ellipse cx="0" cy="0" rx="895" ry="755" fill="none" stroke="rgba(200,40,40,0.10)" strokeWidth="2.5" />
          <ellipse cx="0" cy="0" rx="1120" ry="945" fill="none" stroke="rgba(212,168,83,0.12)" strokeWidth="3" strokeDasharray="16 12" />
          <ellipse cx="0" cy="0" rx="1425" ry="1202" fill="none" stroke="rgba(200,40,40,0.13)" strokeWidth="3" />

          {/* Inter-webbed Connections (Theme-tinted clusters + golden allocated paths) */}
          {edges.map(([a, b]) => {
            const bothAlloc = allocatedSet.has(a.id) && allocatedSet.has(b.id);
            const oneAlloc = allocatedSet.has(a.id) || allocatedSet.has(b.id);
            const themeA = nodeThemeMap[a.id];
            const themeB = nodeThemeMap[b.id];
            const sameTheme = themeA && themeB && themeA.id === themeB.id;
            const dimmed =
              Boolean(activeThemeFilter) &&
              themeA?.id !== activeThemeFilter &&
              themeB?.id !== activeThemeFilter &&
              !bothAlloc;

            const edgeStroke = bothAlloc
              ? '#D4A853'
              : oneAlloc
              ? 'rgba(212,168,83,0.46)'
              : sameTheme
              ? themeA.edgeTint
              : '#2B253A';

            return (
              <line
                key={`${a.id}-${b.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={edgeStroke}
                strokeWidth={bothAlloc ? 4.4 : sameTheme ? 2.4 : 2.0}
                opacity={dimmed ? 0.22 : 1}
              />
            );
          })}

          {/* Passive Nodes */}
          {PASSIVE_NODES.map((node) => {
            const theme = nodeThemeMap[node.id];
            const alloc = allocatedSet.has(node.id);
            const canAlloc = availablePassivePoints > 0 && canAllocatePassive(node.id, state.allocatedPassives);
            const isSelected = node.id === selectedNode.id;
            const isMatch = matchingIds.has(node.id);
            const isThemeMatch = Boolean(activeThemeFilter && theme.id === activeThemeFilter);
            const isDimmed = Boolean(activeThemeFilter && !isThemeMatch && !alloc && !isSelected);
            const hasJewel = node.kind === 'jewel' && Boolean(state.socketedJewels[node.id]);

            const r =
              node.kind === 'keystone'
                ? 22
                : node.kind === 'origin'
                ? 21
                : node.kind === 'notable'
                ? 16
                : node.kind === 'jewel'
                ? 15
                : 10;

            const fill = alloc ? theme.allocFill : theme.unallocFill;
            const stroke = isSelected
              ? '#FFFFFF'
              : isMatch
              ? '#38BDF8'
              : alloc
              ? theme.allocStroke
              : isThemeMatch
              ? theme.accent
              : theme.unallocStroke;

            return (
              <g
                key={node.id}
                data-passive-node="true"
                onClick={() => handleNodeClick(node)}
                onMouseEnter={() => setSelectedNodeId(node.id)}
                className="cursor-pointer"
                opacity={isDimmed ? 0.24 : 1}
              >
                {/* Search or Theme Filter Highlight Ring */}
                {(isMatch || isThemeMatch) && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 9}
                    fill={isMatch ? 'rgba(56,189,248,0.18)' : theme.edgeTint}
                    stroke={isMatch ? '#38BDF8' : theme.accent}
                    strokeWidth="2.2"
                  />
                )}

                {/* Allocatable Dashed Gold Halo */}
                {canAlloc && !alloc && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 5}
                    fill="none"
                    stroke="#D4A853"
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Allocated Golden Outer Aura Ring so allocated path stays unmistakable */}
                {alloc && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r + 3.6}
                    fill="none"
                    stroke="#D4A853"
                    strokeWidth="2.1"
                    opacity="0.88"
                  />
                )}

                {node.kind === 'jewel' ? (
                  <polygon
                    points={`${node.x},${node.y - r} ${node.x + r},${node.y} ${node.x},${node.y + r} ${node.x - r},${node.y}`}
                    fill={hasJewel ? '#0F766E' : fill}
                    stroke={hasJewel ? '#99F6E4' : stroke}
                    strokeWidth={isSelected ? 3.5 : 2.6}
                  />
                ) : (
                  <>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={r}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={node.kind === 'keystone' || node.kind === 'origin' || isSelected ? 3.6 : 2.5}
                    />
                    {/* Inner thematic emblem details to distinguish Keystones, Notables, Origins & Smalls */}
                    {(node.kind === 'keystone' || node.kind === 'origin') && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r - 6}
                        fill="none"
                        stroke={alloc ? '#FFFBEB' : theme.accent}
                        strokeWidth="1.5"
                        opacity={alloc ? 0.85 : 0.65}
                      />
                    )}
                    {node.kind === 'notable' && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r - 5}
                        fill="none"
                        stroke={theme.accent}
                        strokeWidth="1.3"
                        opacity={alloc ? 0.9 : 0.55}
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === 'small' ? 3.4 : 4.6}
                      fill={alloc ? '#FFFBEB' : theme.accent}
                      opacity={alloc ? 0.92 : 0.72}
                    />
                  </>
                )}

                {(node.kind === 'origin' ||
                  (node.kind === 'keystone' && (zoom >= 0.25 || isSelected || isMatch || isThemeMatch)) ||
                  (node.kind === 'notable' && (zoom >= 0.56 || isSelected || isMatch || isThemeMatch))) && (
                  <text
                    x={node.x}
                    y={node.y + r + 16}
                    textAnchor="middle"
                    fill={alloc ? '#FFFBEB' : theme.accent}
                    fontSize={node.kind === 'keystone' ? '13.5' : '11'}
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Controls Hint Strip */}
        <div className="absolute top-2.5 left-3 bg-[#110F17]/90 border border-[#282334] rounded px-2.5 py-1 text-[11px] text-[#9E9589] pointer-events-none">
          Drag to pan · Scroll to zoom · Click theme above to filter · Gold halo = Allocated
        </div>
      </div>

      {/* Selected Passive Node Inspector & Jewel Socketing */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="font-display font-bold text-sm text-[#F5E6C8]">{selectedNode.name}</span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono border"
              style={{
                backgroundColor: selectedTheme.unallocFill,
                borderColor: selectedTheme.unallocStroke,
                color: selectedTheme.accent,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: selectedTheme.accent }}
              />
              {selectedTheme.label}
            </span>
            <span className="text-[#8E859A]">·</span>
            <span className="font-mono text-[11px] text-[#D4A853] capitalize">{selectedNode.kind}</span>
            {selectedNode.cluster && (
              <>
                <span className="text-[#8E859A]">·</span>
                <span className="text-[11px] text-[#9E9589]">{selectedNode.cluster}</span>
              </>
            )}
          </div>
          <p className="text-xs text-[#C8C0B4]">{selectedNode.description}</p>
          {selectedNode.downside && (
            <p className="text-xs text-[#F87171]">Trade-off: {selectedNode.downside}</p>
          )}
          {selectedNode.kind === 'jewel' && socketedJewel && (
            <div className="text-xs text-[#93C5FD] pt-1">
              Socketed: <span className="font-semibold">{socketedJewel.name}</span> — {socketedJewel.lines.join(' · ')}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {canAllocSelected && (
            <button
              onClick={() => onAllocatePassive(selectedNode.id)}
              className="px-3.5 py-2 text-xs font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] transition-colors whitespace-nowrap"
            >
              Allocate Point
            </button>
          )}
          {canRefundSelected && (
            <button
              onClick={() => onRefundPassive(selectedNode.id)}
              className="px-3 py-2 text-xs font-medium rounded bg-[#231820] border border-[#7F1D1D] text-[#FCA5A5] hover:bg-[#331E26] transition-colors whitespace-nowrap"
            >
              Refund ({state.currencies.unmaking > 0 ? '1 Unmaking' : '50g'})
            </button>
          )}

          {/* Jewel Socket Controls when inspecting an allocated Jewel Socket */}
          {selectedNode.kind === 'jewel' && isSelectedAllocated && (
            <div className="flex items-center gap-2">
              {socketedJewel && (
                <button
                  onClick={() => onSocketJewel(selectedNode.id, null)}
                  className="px-2.5 py-1.5 text-xs rounded bg-[#1E1A27] border border-[#3B334D] text-[#FCA5A5] hover:border-[#F87171] whitespace-nowrap"
                >
                  Remove Jewel
                </button>
              )}
              {state.jewelStash.length > 0 ? (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) onSocketJewel(selectedNode.id, e.target.value);
                  }}
                  className="px-2.5 py-1.5 text-xs rounded bg-[#1A1724] border border-[#60A5FA] text-[#EDE7DA]"
                >
                  <option value="">Socket Jewel ({state.jewelStash.length})...</option>
                  {state.jewelStash.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name} ({j.lines[0]})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] text-[#8E859A] flex items-center gap-1">
                  <Gem className="w-3.5 h-3.5" /> Farm packs for Jewels
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
