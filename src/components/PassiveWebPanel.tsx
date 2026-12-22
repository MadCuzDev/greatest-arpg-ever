import React, { useMemo, useRef, useState } from 'react';
import { Search, ZoomIn, ZoomOut, Compass, Gem } from 'lucide-react';
import {
  ORIGINS,
  PASSIVE_NODES,
  PASSIVE_NODE_MAP,
  canAllocatePassive,
  canRefundPassive,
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
  const [zoom, setZoom] = useState(0.88);
  const [search, setSearch] = useState('');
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
  const matchingIds = useMemo(() => {
    if (!searchLower) return new Set<string>();
    const s = new Set<string>();
    for (const n of PASSIVE_NODES) {
      const hay = `${n.name} ${n.description} ${n.downside || ''} ${n.cluster || ''}`.toLowerCase();
      if (hay.includes(searchLower)) s.add(n.id);
    }
    return s;
  }, [searchLower]);

  const selectedNode = PASSIVE_NODE_MAP[selectedNodeId] || PASSIVE_NODES[0];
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
    setZoom((z) => Math.max(0.45, Math.min(1.85, z - e.deltaY * 0.0009)));
  };

  const handleNodeClick = (node: PassiveNodeDef) => {
    setSelectedNodeId(node.id);
    if (availablePassivePoints > 0 && canAllocatePassive(node.id, state.allocatedPassives)) {
      onAllocatePassive(node.id);
    }
  };

  const viewW = 1220 / zoom;
  const viewH = 980 / zoom;
  const viewX = -viewW / 2 - pan.x;
  const viewY = -viewH / 2 - pan.y;

  const socketedJewel: PassiveJewel | undefined =
    selectedNode.kind === 'jewel' ? state.socketedJewels[selectedNode.id] : undefined;

  return (
    <div className="flex flex-col h-full p-4 space-y-3 overflow-hidden">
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
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8E859A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crit, chain, explode..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#110F17] border border-[#2C2738] rounded text-[#EDE7DA] placeholder-[#6F677D] focus:outline-none focus:border-[#D4A853] w-48"
            />
          </div>
          <button
            onClick={() => setZoom((z) => Math.min(1.85, z + 0.18))}
            className="p-1.5 rounded bg-[#181520] border border-[#2C2738] text-[#C8C0B4] hover:border-[#D4A853]"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.45, z - 0.18))}
            className="p-1.5 rounded bg-[#181520] border border-[#2C2738] text-[#C8C0B4] hover:border-[#D4A853]"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setPan({ x: 0, y: 0 });
              setZoom(0.88);
            }}
            className="px-2.5 py-1.5 rounded bg-[#181520] border border-[#2C2738] text-xs text-[#C8C0B4] hover:border-[#D4A853] flex items-center gap-1 whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Center</span>
          </button>
        </div>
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
          {/* Decorative Astrolabe Rings */}
          <circle cx="0" cy="0" r="165" fill="none" stroke="rgba(212,168,83,0.09)" strokeWidth="2" />
          <circle cx="0" cy="0" r="295" fill="none" stroke="rgba(212,168,83,0.07)" strokeWidth="2" strokeDasharray="8 8" />
          <circle cx="0" cy="0" r="445" fill="none" stroke="rgba(200,40,40,0.09)" strokeWidth="2" />

          {/* Inter-webbed Connections */}
          {edges.map(([a, b]) => {
            const bothAlloc = allocatedSet.has(a.id) && allocatedSet.has(b.id);
            const oneAlloc = allocatedSet.has(a.id) || allocatedSet.has(b.id);
            return (
              <line
                key={`${a.id}-${b.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={bothAlloc ? '#D4A853' : oneAlloc ? 'rgba(212,168,83,0.42)' : '#2B253A'}
                strokeWidth={bothAlloc ? 4.2 : 2.2}
              />
            );
          })}

          {/* Passive Nodes */}
          {PASSIVE_NODES.map((node) => {
            const alloc = allocatedSet.has(node.id);
            const canAlloc = availablePassivePoints > 0 && canAllocatePassive(node.id, state.allocatedPassives);
            const isSelected = node.id === selectedNode.id;
            const isMatch = matchingIds.has(node.id);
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

            const fill = alloc
              ? node.kind === 'keystone'
                ? '#7F1D1D'
                : node.kind === 'origin'
                ? '#422006'
                : node.kind === 'jewel'
                ? '#1E3A8A'
                : '#352A1B'
              : '#16131F';

            const stroke = isSelected
              ? '#FFFFFF'
              : isMatch
              ? '#38BDF8'
              : alloc
              ? node.kind === 'keystone'
                ? '#F87171'
                : '#D4A853'
              : canAlloc
              ? '#B8954F'
              : '#463E5B';

            return (
              <g
                key={node.id}
                data-passive-node="true"
                onClick={() => handleNodeClick(node)}
                onMouseEnter={() => setSelectedNodeId(node.id)}
                className="cursor-pointer"
              >
                {isMatch && (
                  <circle cx={node.x} cy={node.y} r={r + 10} fill="rgba(56,189,248,0.18)" stroke="#38BDF8" strokeWidth="2.2" />
                )}
                {canAlloc && !alloc && (
                  <circle cx={node.x} cy={node.y} r={r + 5} fill="none" stroke="#D4A853" strokeWidth="1.6" strokeDasharray="4 3" />
                )}

                {node.kind === 'jewel' ? (
                  <polygon
                    points={`${node.x},${node.y - r} ${node.x + r},${node.y} ${node.x},${node.y + r} ${node.x - r},${node.y}`}
                    fill={hasJewel ? '#1D4ED8' : fill}
                    stroke={hasJewel ? '#93C5FD' : stroke}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                  />
                ) : (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={node.kind === 'keystone' || isSelected ? 3.5 : 2.4}
                  />
                )}

                {(node.kind === 'keystone' || node.kind === 'origin' || node.kind === 'notable') && (
                  <text
                    x={node.x}
                    y={node.y + r + 15}
                    textAnchor="middle"
                    fill={alloc ? '#F5E6C8' : '#9E9589'}
                    fontSize={node.kind === 'keystone' ? '12' : '10.5'}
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

        {/* Legend Strip */}
        <div className="absolute top-2.5 left-3 bg-[#110F17]/90 border border-[#282334] rounded px-2.5 py-1 text-[11px] text-[#9E9589] pointer-events-none">
          Drag to pan · Scroll to zoom · Click glowing node to allocate
        </div>
      </div>

      {/* Selected Passive Node Inspector & Jewel Socketing */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-display font-bold text-sm text-[#F5E6C8]">{selectedNode.name}</span>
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
