import React, { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { ACTIVE_SKILLS, ACTIVE_SKILL_LIST, SUPPORT_GEMS, SUPPORT_GEM_LIST } from '../game/data/skills';
import { BuildSnapshot, GameState, GemColor, SkillId, SkillSpecNode, SupportGemId } from '../game/types';

interface SkillsPanelProps {
  state: GameState;
  build: BuildSnapshot;
  onSelectPrimary: (id: SkillId) => void;
  onSelectSecondary: (id: SkillId) => void;
  onAllocateSkillNode: (skillId: SkillId, nodeId: string) => void;
  onResetSkillTree: (skillId: SkillId) => void;
  onSetSupportGem: (skillId: SkillId, slotIndex: number, gemId: SupportGemId | null) => void;
}

const GEM_COLORS: Record<GemColor, { fill: string; stroke: string; text: string }> = {
  crimson: { fill: '#991B1B', stroke: '#F87171', text: '#FCA5A5' },
  viridian: { fill: '#065F46', stroke: '#34D399', text: '#6EE7B7' },
  sapphire: { fill: '#1E3A8A', stroke: '#60A5FA', text: '#93C5FD' },
};

// Custom faceted SVG icon for each Support Gem
export const SupportGemIcon: React.FC<{ color: GemColor; code: string; size?: number }> = ({
  color,
  code,
  size = 34,
}) => {
  const c = GEM_COLORS[color];
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0">
      {color === 'crimson' ? (
        <polygon points="18,3 32,12 28,31 8,31 4,12" fill={c.fill} stroke={c.stroke} strokeWidth="1.6" />
      ) : color === 'viridian' ? (
        <polygon points="18,2 33,18 18,34 3,18" fill={c.fill} stroke={c.stroke} strokeWidth="1.6" />
      ) : (
        <polygon points="18,2 31,10 31,26 18,34 5,26 5,10" fill={c.fill} stroke={c.stroke} strokeWidth="1.6" />
      )}
      <polygon points="18,8 25,18 18,28 11,18" fill="rgba(255,255,255,0.14)" />
      <text
        x="18"
        y="21"
        textAnchor="middle"
        fill="#F8FAFC"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {code}
      </text>
    </svg>
  );
};

export const SkillsPanel: React.FC<SkillsPanelProps> = ({
  state,
  build,
  onSelectPrimary,
  onSelectSecondary,
  onAllocateSkillNode,
  onResetSkillTree,
  onSetSupportGem,
}) => {
  const [inspectSkillId, setInspectSkillId] = useState<SkillId>(state.primarySkillId);
  const [activeSocketIndex, setActiveSocketIndex] = useState<number | null>(null);
  const [hoveredNode, setHoveredNode] = useState<SkillSpecNode | null>(null);

  const skillDef = ACTIVE_SKILLS[inspectSkillId];
  const progress = state.skillProgress[inspectSkillId];
  const spentPoints = Object.values(progress.allocatedNodes).reduce((s, r) => s + r, 0);
  // Root is free (1 pt), then +1 point per skill level up to the full specialization tree
  const maxTreePoints = skillDef.tree.reduce((sum, node) => sum + node.maxRank, 0);
  const totalSkillPoints = Math.min(maxTreePoints, 1 + progress.level);
  const availablePoints = Math.max(0, totalSkillPoints - spentPoints);

  const compiled =
    inspectSkillId === state.primarySkillId
      ? build.primarySkill
      : inspectSkillId === state.secondarySkillId
      ? build.secondarySkill
      : null;

  const canAllocateNode = (node: SkillSpecNode): boolean => {
    const curRank = progress.allocatedNodes[node.id] || 0;
    if (curRank >= node.maxRank) return false;
    if (availablePoints <= 0) return false;
    if (node.isStart) return true;
    return node.connections.some((cid) => (progress.allocatedNodes[cid] || 0) > 0);
  };

  // Deduplicate tree edges for clean SVG rendering
  const edges: [SkillSpecNode, SkillSpecNode][] = [];
  const seenEdge = new Set<string>();
  const nodeMap = new Map(skillDef.tree.map((n) => [n.id, n]));
  for (const n of skillDef.tree) {
    for (const cId of n.connections) {
      const key = [n.id, cId].sort().join('|');
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      const target = nodeMap.get(cId);
      if (target) edges.push([n, target]);
    }
  }

  const displayedNode = hoveredNode || skillDef.tree[0];

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 space-y-4">
      {/* Skill Selector Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {ACTIVE_SKILL_LIST.map((sk) => {
            const isSelected = sk.id === inspectSkillId;
            const isPrimary = sk.id === state.primarySkillId;
            const isSecondary = sk.id === state.secondarySkillId;
            return (
              <button
                key={sk.id}
                onClick={() => {
                  setInspectSkillId(sk.id);
                  setActiveSocketIndex(null);
                  setHoveredNode(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#221D2D] border-[#D4A853] text-[#F5E6C8]'
                    : 'bg-[#16131E] border-[#2A2535] text-[#B8B0A4] hover:border-[#49405C]'
                }`}
              >
                <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: sk.color }} />
                <span>{sk.name}</span>
                {isPrimary && <span className="text-[10px] font-mono text-[#D4A853]">1st</span>}
                {isSecondary && <span className="text-[10px] font-mono text-[#60A5FA]">2nd</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Skill Header + Equip Controls */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-base font-bold text-[#F5E6C8]">{skillDef.name}</h3>
              <span className="text-xs font-mono tabular-nums text-[#D4A853]">
                Lv {progress.level}
              </span>
              <span className="text-xs text-[#9E9589]">· {skillDef.subtitle}</span>
            </div>
            <p className="text-xs text-[#A8A095] mt-1 leading-relaxed">{skillDef.description}</p>
            <div className="text-[11px] text-[#8E859A] mt-1 font-mono">
              Tags: {skillDef.tags.join(' · ')}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onSelectPrimary(inspectSkillId)}
              disabled={state.primarySkillId === inspectSkillId}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                state.primarySkillId === inspectSkillId
                  ? 'bg-[#D4A853]/20 border-[#D4A853] text-[#F5E6C8] cursor-default'
                  : 'bg-[#1C1826] border-[#383147] text-[#EDE7DA] hover:border-[#D4A853]'
              }`}
            >
              {state.primarySkillId === inspectSkillId ? 'Primary Active' : 'Set Primary'}
            </button>
            <button
              onClick={() => onSelectSecondary(inspectSkillId)}
              disabled={state.secondarySkillId === inspectSkillId}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                state.secondarySkillId === inspectSkillId
                  ? 'bg-[#3B82F6]/20 border-[#60A5FA] text-[#DBEAFE] cursor-default'
                  : 'bg-[#1C1826] border-[#383147] text-[#EDE7DA] hover:border-[#60A5FA]'
              }`}
            >
              {state.secondarySkillId === inspectSkillId ? 'Secondary / Trigger' : 'Set Secondary'}
            </button>
          </div>
        </div>

        {/* Live Compiled Skill Stats Strip */}
        {compiled && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2.5 border-t border-[#24202E] text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-[#8E859A]">Est. DPS</div>
              <div className="text-[#D4A853] font-semibold">{compiled.dps.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E859A]">Hit Range</div>
              <div className="text-[#EDE7DA]">{compiled.minHit}–{compiled.maxHit}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E859A]">Crit / Multi</div>
              <div className="text-[#EDE7DA]">{compiled.critChance}% / {compiled.critMulti}%</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E859A]">
                {compiled.isSpell ? 'Cast Rate / AoE' : 'Attack Rate / AoE'}
              </div>
              <div className="text-[#EDE7DA]">
                {compiled.castsPerSec} {compiled.isSpell ? 'CPS' : 'APS'} · {compiled.aoeRadius}px
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E859A]">Mana / Cooldown</div>
              <div className="text-[#60A5FA]">
                {compiled.manaCost} Mana · {compiled.hasCooldown ? 'CD' : 'No CD'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#8E859A]">Mechanics</div>
              <div className="text-[#93C5FD] truncate">
                P{compiled.projectiles} C{compiled.chain} F{compiled.fork} E{compiled.explodeOnDeathPct}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PoE-Style 5-Link Support Gem Bar */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">Linked Support Gems (5-Link)</h4>
            <p className="text-[11px] text-[#9E9589]">Click any socket below to link or swap Support Gems that reshape live combat.</p>
          </div>
          <span className="text-xs font-mono text-[#9E9589]">
            {progress.supports.filter(Boolean).length} / 5 Linked
          </span>
        </div>

        <div className="flex items-center gap-2">
          {progress.supports.map((gemId, idx) => {
            const gem = gemId ? SUPPORT_GEMS[gemId] : null;
            const isEditing = activeSocketIndex === idx;
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <div className="h-0.5 w-3 bg-[#D4A853]/50 shrink-0" />}
                <button
                  onClick={() => setActiveSocketIndex(isEditing ? null : idx)}
                  className={`flex-1 min-w-0 p-2 rounded border transition-colors flex items-center gap-2 text-left ${
                    isEditing
                      ? 'bg-[#251F33] border-[#D4A853]'
                      : gem
                      ? 'bg-[#1A1723] border-[#352E44] hover:border-[#6B5E85]'
                      : 'bg-[#121018] border-dashed border-[#332C42] hover:border-[#5D5275]'
                  }`}
                >
                  {gem ? (
                    <>
                      <SupportGemIcon color={gem.color} code={gem.shortCode} size={30} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#EDE7DA] truncate">{gem.name}</div>
                        <div className="text-[10px] text-[#9E9589] truncate">{gem.shortCode}</div>
                      </div>
                    </>
                  ) : (
                    <div className="w-full py-1 text-center text-[11px] text-[#787086]">Empty Socket</div>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Support Gem Picker Drawer when a socket is clicked */}
        {activeSocketIndex !== null && (
          <div className="pt-3 border-t border-[#262231] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#D4A853] font-medium">
                Select Support Gem for Socket #{activeSocketIndex + 1}
              </span>
              <div className="flex items-center gap-2">
                {progress.supports[activeSocketIndex] && (
                  <button
                    onClick={() => {
                      onSetSupportGem(inspectSkillId, activeSocketIndex, null);
                      setActiveSocketIndex(null);
                    }}
                    className="px-2.5 py-1 text-[11px] rounded bg-[#28171B] border border-[#7F1D1D] text-[#FCA5A5] hover:bg-[#3A1E24] whitespace-nowrap"
                  >
                    Unsocket
                  </button>
                )}
                <button
                  onClick={() => setActiveSocketIndex(null)}
                  className="px-2.5 py-1 text-[11px] rounded bg-[#1E1A27] border border-[#322B40] text-[#C8C0B4] hover:text-white whitespace-nowrap"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
              {SUPPORT_GEM_LIST.map((gem) => {
                const alreadyLinkedElsewhere = progress.supports.some(
                  (id, i) => id === gem.id && i !== activeSocketIndex
                );
                const isCurrent = progress.supports[activeSocketIndex] === gem.id;
                return (
                  <button
                    key={gem.id}
                    disabled={alreadyLinkedElsewhere}
                    onClick={() => {
                      onSetSupportGem(inspectSkillId, activeSocketIndex, gem.id);
                      setActiveSocketIndex(null);
                    }}
                    className={`p-2 rounded border text-left flex items-start gap-2.5 transition-colors ${
                      isCurrent
                        ? 'bg-[#272136] border-[#D4A853]'
                        : alreadyLinkedElsewhere
                        ? 'bg-[#121017] border-[#211D2B] opacity-45 cursor-not-allowed'
                        : 'bg-[#171420] border-[#2A2536] hover:border-[#6A5E82]'
                    }`}
                  >
                    <SupportGemIcon color={gem.color} code={gem.shortCode} size={30} />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#EDE7DA] truncate">{gem.name}</div>
                      <div className="text-[11px] text-[#9E9589] leading-snug mt-0.5">{gem.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Last Epoch-Style Interactive Skill Specialization Tree */}
      <div className="bg-[#15131B] border border-[#2A2535] rounded-lg p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-xs font-semibold text-[#F2E9D8]">
              {skillDef.name} Specialization Tree
            </h4>
            <p className="text-[11px] text-[#9E9589]">
              Allocate Skill Points earned from combat into branching mechanical mutators and Keystones.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono tabular-nums text-[#D4A853]">
              Points: {availablePoints} available ({spentPoints}/{totalSkillPoints})
            </span>
            <button
              onClick={() => onResetSkillTree(inspectSkillId)}
              className="px-2.5 py-1 text-[11px] font-medium rounded bg-[#1C1826] border border-[#322B40] text-[#C8C0B4] hover:border-[#D4A853] transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Respec</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Interactive SVG Node Graph */}
          <div className="lg:col-span-8 bg-[#0E0C13] border border-[#24202E] rounded-md relative overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-[290px] select-none">
              {/* Background concentric sacred geometry rings */}
              <circle cx="50" cy="50" r="20" fill="none" stroke="rgba(212,168,83,0.08)" strokeWidth="0.4" />
              <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(212,168,83,0.08)" strokeWidth="0.4" />

              {/* Connections */}
              {edges.map(([a, b]) => {
                const aRank = progress.allocatedNodes[a.id] || 0;
                const bRank = progress.allocatedNodes[b.id] || 0;
                const active = aRank > 0 && bRank > 0;
                const reachable = (aRank > 0 || bRank > 0) && !active;
                return (
                  <line
                    key={`${a.id}-${b.id}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={active ? skillDef.color : reachable ? 'rgba(212,168,83,0.45)' : '#2B2538'}
                    strokeWidth={active ? 1.15 : 0.65}
                  />
                );
              })}

              {/* Nodes */}
              {skillDef.tree.map((node) => {
                const rank = progress.allocatedNodes[node.id] || 0;
                const maxed = rank >= node.maxRank;
                const allocatable = canAllocateNode(node);
                const r = node.isStart ? 5.2 : node.isKeystone ? 5.0 : node.isNotable ? 4.3 : 3.6;

                return (
                  <g
                    key={node.id}
                    onClick={() => onAllocateSkillNode(inspectSkillId, node.id)}
                    onMouseEnter={() => setHoveredNode(node)}
                    className={allocatable ? 'cursor-pointer' : 'cursor-default'}
                  >
                    {allocatable && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r + 1.4}
                        fill="none"
                        stroke="#D4A853"
                        strokeWidth="0.55"
                        strokeDasharray="1.5 1"
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={r}
                      fill={
                        rank > 0
                          ? node.isKeystone
                            ? '#7C2D12'
                            : '#2B223B'
                          : '#15121D'
                      }
                      stroke={
                        maxed
                          ? skillDef.color
                          : rank > 0
                          ? '#D4A853'
                          : allocatable
                          ? '#A38B5A'
                          : '#3D354F'
                      }
                      strokeWidth={node.isKeystone ? 1.1 : 0.8}
                    />
                    <text
                      x={node.x}
                      y={node.y + 1.15}
                      textAnchor="middle"
                      fill={rank > 0 ? '#F8FAFC' : '#9E9589'}
                      fontSize="3.0"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {rank}/{node.maxRank}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Node Inspector Side Panel */}
          <div className="lg:col-span-4 bg-[#110F17] border border-[#24202E] rounded-md p-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#D4A853]">
                  {displayedNode.isKeystone
                    ? 'Skill Keystone'
                    : displayedNode.isNotable
                    ? 'Major Mutator'
                    : displayedNode.isStart
                    ? 'Skill Origin'
                    : 'Specialization Node'}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#9E9589]">
                  Rank {progress.allocatedNodes[displayedNode.id] || 0}/{displayedNode.maxRank}
                </span>
              </div>
              <h5 className="font-display text-sm font-bold text-[#F5E6C8]">{displayedNode.name}</h5>
              <p className="text-xs text-[#C8C0B4] leading-relaxed">{displayedNode.description}</p>
            </div>

            <div className="pt-3 border-t border-[#24202E] space-y-2">
              {canAllocateNode(displayedNode) ? (
                <button
                  onClick={() => onAllocateSkillNode(inspectSkillId, displayedNode.id)}
                  className="w-full py-2 px-3 rounded text-xs font-semibold bg-[#D4A853] text-[#110F15] hover:bg-[#E2B864] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Allocate Node</span>
                </button>
              ) : (
                <div className="text-[11px] text-[#8E859A]">
                  {(progress.allocatedNodes[displayedNode.id] || 0) >= displayedNode.maxRank
                    ? 'Maximum rank allocated.'
                    : availablePoints <= 0
                    ? 'Earn more Skill XP in combat to unlock points.'
                    : 'Allocate an adjacent connected node first.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
