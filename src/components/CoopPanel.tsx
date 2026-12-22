import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  Copy,
  Crown,
  Globe,
  Link2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Send,
  Shield,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CoopChatMessage, CoopPartyListing, CoopRoomSnapshot } from '../game/coopTypes';
import { ORIGINS } from '../game/data/passiveWeb';
import { GameState } from '../game/types';

interface CoopPanelProps {
  state: GameState;
  user: User | null;
  cloudStatus: string;
  coopConnection: 'disconnected' | 'connecting' | 'connected';
  coopRoom: CoopRoomSnapshot | null;
  localClientId: string | null;
  coopError: string;
  chatMessages: CoopChatMessage[];
  publicParties: CoopPartyListing[];
  loadingParties: boolean;
  initialJoinCode?: string;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onSaveCloud: () => void;
  onLoadCloud: () => void;
  onCreateParty: (partyName: string, visibility: 'public' | 'private') => void;
  onJoinParty: (roomCode: string) => void;
  onLeaveParty: () => void;
  onRefreshParties: () => void;
  onSendChat: (text: string) => void;
}

export const CoopPanel: React.FC<CoopPanelProps> = ({
  state,
  user,
  cloudStatus,
  coopConnection,
  coopRoom,
  localClientId,
  coopError,
  chatMessages,
  publicParties,
  loadingParties,
  initialJoinCode,
  onSignInGoogle,
  onSignOut,
  onSaveCloud,
  onLoadCloud,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onRefreshParties,
  onSendChat,
}) => {
  const defaultTitle = `${user?.displayName?.split(' ')[0] || state.exileName || 'Exile'}'s ${
    state.activeRun.mode === 'atlas' ? 'Atlas Maps' : 'Campaign Run'
  }`;
  const [partyName, setPartyName] = useState(defaultTitle);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [joinCode, setJoinCode] = useState(initialJoinCode || '');
  const [chatInput, setChatInput] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialJoinCode) setJoinCode(initialJoinCode);
  }, [initialJoinCode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  useEffect(() => {
    if (!coopRoom) {
      onRefreshParties();
    }
  }, [coopRoom, user, onRefreshParties]);

  const copyRoomCode = () => {
    if (!coopRoom) return;
    void navigator.clipboard?.writeText(coopRoom.roomCode);
    setCopiedType('code');
    window.setTimeout(() => setCopiedType(null), 1600);
  };

  const copyInviteLink = () => {
    if (!coopRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?party=${encodeURIComponent(coopRoom.roomCode)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedType('link');
    window.setTimeout(() => setCopiedType(null), 1600);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  const isHost = Boolean(coopRoom && localClientId && coopRoom.hostClientId === localClientId);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#100E16]">
      {/* Top Bar: Firebase Google Account & Cloud Exile Sync */}
      <div className="px-4 py-3 bg-[#15121F] border-b border-[#2B2538] flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Cloud className="w-4 h-4 text-[#D4A853] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#F5E6C8] truncate">
              {user ? `Signed in as ${user.displayName || user.email}` : 'Cloud Account & Public Party Directory'}
            </div>
            <div className="text-[11px] text-[#9E9589] truncate">
              {cloudStatus || (user ? 'Exile cloud saves & public party listings active' : 'Sign in with Google to save your exile to the cloud & publish public lobbies')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {user ? (
            <>
              <button
                onClick={onSaveCloud}
                className="px-2.5 py-1.5 text-xs rounded bg-[#1F1A2C] border border-[#3B334D] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5 text-[#D4A853]" />
                <span>Save Cloud</span>
              </button>
              <button
                onClick={onLoadCloud}
                className="px-2.5 py-1.5 text-xs rounded bg-[#1F1A2C] border border-[#3B334D] text-[#EDE7DA] hover:border-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap"
              >
                <CloudDownload className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Load Cloud</span>
              </button>
              <button
                onClick={onSignOut}
                className="px-2.5 py-1.5 text-xs rounded bg-[#21151B] border border-[#5B2630] text-[#FCA5A5] hover:bg-[#311A22] flex items-center gap-1 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              onClick={onSignInGoogle}
              className="px-3.5 py-1.5 text-xs font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Notice */}
      {coopError && (
        <div className="mx-4 mt-3 px-3 py-2 rounded bg-[#2B1419] border border-[#991B1B] text-xs text-[#FCA5A5]">
          {coopError}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {coopRoom ? (
          /* ================= ACTIVE CO-OP PARTY VIEW ================= */
          <div className="space-y-4">
            {/* Active Party Banner */}
            <div className="p-4 rounded-lg bg-[#161321] border border-[#D4A853]/50 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-[#38BDF8]">
                      ONLINE CO-OP · {coopRoom.members.length}/4 EXILES
                    </span>
                    <span className="text-[11px] font-mono text-[#8E859A]">
                      ({coopRoom.visibility === 'public' ? 'Public' : 'Invite Only'})
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F5E6C8] mt-0.5">{coopRoom.partyName}</h3>
                  <div className="text-xs text-[#C8C0B4] mt-0.5">
                    Zone: <span className="text-[#D4A853] font-medium">{coopRoom.run.name}</span> · Area Lv{' '}
                    <span className="font-mono">{coopRoom.run.areaLevel}</span>
                    {coopRoom.portalsRemaining !== null && (
                      <span className="ml-2 font-mono text-[#38BDF8]">
                        · {coopRoom.portalsRemaining}/6 Portals
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="px-3 py-1.5 rounded bg-[#0E0C15] border border-[#3B334E] font-mono text-sm font-bold text-[#F5E6C8] tracking-widest">
                    {coopRoom.roomCode}
                  </div>
                  <button
                    onClick={copyRoomCode}
                    className="px-2.5 py-1.5 text-xs rounded bg-[#211C2E] border border-[#3E3554] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1 whitespace-nowrap"
                  >
                    {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'code' ? 'Copied' : 'Code'}</span>
                  </button>
                  <button
                    onClick={copyInviteLink}
                    className="px-2.5 py-1.5 text-xs rounded bg-[#211C2E] border border-[#3E3554] text-[#38BDF8] hover:border-[#38BDF8] flex items-center gap-1 whitespace-nowrap"
                  >
                    {copiedType === 'link' ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'link' ? 'Link Copied' : 'Invite Link'}</span>
                  </button>
                  <button
                    onClick={onLeaveParty}
                    className="px-3 py-1.5 text-xs rounded bg-[#2A151B] border border-[#7F1D1D] text-[#FCA5A5] hover:bg-[#3A1B23] font-medium whitespace-nowrap"
                  >
                    Leave Party
                  </button>
                </div>
              </div>

              {/* PoE Co-op Party Scaling Stats */}
              <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#282236] text-xs">
                <div className="p-2 rounded bg-[#100D17] border border-[#241F31]">
                  <div className="text-[10px] font-mono text-[#8E859A]">MONSTER LIFE SCALING</div>
                  <div className="font-mono font-bold text-[#FCA5A5] mt-0.5">
                    ×{coopRoom.partyLifeMult.toFixed(2)} ({Math.round((coopRoom.partyLifeMult - 1) * 100)}% more)
                  </div>
                </div>
                <div className="p-2 rounded bg-[#100D17] border border-[#241F31]">
                  <div className="text-[10px] font-mono text-[#8E859A]">PARTY LOOT BONUS</div>
                  <div className="font-mono font-bold text-[#D4A853] mt-0.5">
                    +{coopRoom.partyLootBonusPct}% IIQ & IIR
                  </div>
                </div>
                <div className="p-2 rounded bg-[#100D17] border border-[#241F31]">
                  <div className="text-[10px] font-mono text-[#8E859A]">ZONE CONTROL</div>
                  <div className="font-medium text-[#EDE7DA] mt-0.5">
                    {isHost ? 'You are Leader (Atlas [M])' : 'Following Party Leader'}
                  </div>
                </div>
              </div>
            </div>

            {/* Party Roster + Live Party Chat Split */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Roster */}
              <div className="p-3.5 rounded-lg bg-[#14111D] border border-[#2A2438] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5E6C8]">
                    <Users className="w-4 h-4 text-[#D4A853]" />
                    <span>Party Exiles ({coopRoom.members.length}/4)</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#34D399]">Personal Loot Enabled</span>
                </div>

                <div className="space-y-2">
                  {coopRoom.members.map((m) => {
                    const meta = ORIGINS[m.origin] || ORIGINS.vanguard;
                    const hpPct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                    const wardPct = m.maxWard > 0 ? Math.max(0, Math.min(100, (m.ward / m.maxWard) * 100)) : 0;
                    const isSelf = m.clientId === localClientId;
                    return (
                      <div
                        key={m.clientId}
                        className={`p-2.5 rounded border flex items-center gap-2.5 ${
                          isSelf ? 'bg-[#1B1726] border-[#D4A853]/50' : 'bg-[#110E19] border-[#252033]'
                        }`}
                      >
                        <img
                          src={meta.portrait}
                          alt={meta.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded object-cover border shrink-0"
                          style={{ borderColor: m.color }}
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {m.isHost && <Crown className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />}
                              <span className="text-xs font-semibold text-[#F5E6C8] truncate">
                                {m.name} {isSelf ? '(You)' : ''}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-[#C8C0B4] shrink-0">
                              Lv {m.level} {meta.name}
                            </span>
                          </div>
                          <div className="h-2 rounded-sm bg-[#0B0910] overflow-hidden relative">
                            <div
                              className="h-full bg-[#DC2626] transition-all"
                              style={{ width: `${hpPct}%` }}
                            />
                            {wardPct > 0 && (
                              <div
                                className="absolute top-0 left-0 h-[3px] bg-[#38BDF8]"
                                style={{ width: `${wardPct}%` }}
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-[#9E9589]">
                            <span>
                              Life {m.hp}/{m.maxHp}
                            </span>
                            {m.maxWard > 0 && <span className="text-[#38BDF8]">Ward {m.ward}/{m.maxWard}</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Party Chat */}
              <div className="p-3.5 rounded-lg bg-[#14111D] border border-[#2A2438] flex flex-col h-[290px]">
                <div className="text-xs font-semibold text-[#F5E6C8] mb-2">Live Party Chat</div>
                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className={msg.system ? 'text-[#D4A853] italic text-[11px]' : 'text-[#EDE7DA]'}>
                      {!msg.system && (
                        <span className="font-semibold text-[#38BDF8] mr-1.5">{msg.senderName}:</span>
                      )}
                      <span className="break-words">{msg.text}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleChatSubmit} className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    maxLength={200}
                    placeholder="Message your party..."
                    className="flex-1 px-2.5 py-1.5 text-xs rounded bg-[#0D0B13] border border-[#342D45] text-[#EDE7DA] placeholder-[#6E667A] focus:outline-none focus:border-[#D4A853]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          /* ================= HOST / JOIN / PUBLIC BROWSER VIEW ================= */
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Host Co-op Party */}
              <div className="p-4 rounded-lg bg-[#15121F] border border-[#2D263C] space-y-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#D4A853]" />
                  <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Host Online Co-op Party</h3>
                </div>
                <p className="text-xs text-[#9E9589]">
                  Open a live 4-player instance in your current zone (<span className="text-[#EDE7DA]">{state.activeRun.name}</span>). Friends see your 3D exile & skills, fight shared bosses, and earn personal loot with +35% IIQ/IIR per ally.
                </p>

                <div className="space-y-2">
                  <label className="block text-[11px] font-mono text-[#9E9589]">PARTY TITLE</label>
                  <input
                    type="text"
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    maxLength={48}
                    className="w-full px-3 py-2 text-xs rounded bg-[#0D0B13] border border-[#342D45] text-[#EDE7DA] focus:outline-none focus:border-[#D4A853]"
                    placeholder="e.g., Act 2 Boss Push / T8 Maps"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`px-3 py-2 text-xs rounded border flex items-center justify-center gap-1.5 ${
                      visibility === 'public'
                        ? 'bg-[#221C30] border-[#D4A853] text-[#F5E6C8]'
                        : 'bg-[#100D17] border-[#2A2438] text-[#9E9589]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Public Party</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`px-3 py-2 text-xs rounded border flex items-center justify-center gap-1.5 ${
                      visibility === 'private'
                        ? 'bg-[#221C30] border-[#D4A853] text-[#F5E6C8]'
                        : 'bg-[#100D17] border-[#2A2438] text-[#9E9589]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Invite Code</span>
                  </button>
                </div>

                <button
                  onClick={() => onCreateParty(partyName.trim() || defaultTitle, visibility)}
                  disabled={coopConnection === 'connecting'}
                  className="w-full py-2.5 px-4 rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] disabled:opacity-50 font-semibold text-xs transition-colors"
                >
                  {coopConnection === 'connecting' ? 'Opening Realm...' : 'Create Co-op Party'}
                </button>
              </div>

              {/* Join by Room Code */}
              <div className="p-4 rounded-lg bg-[#15121F] border border-[#2D263C] space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#38BDF8]" />
                    <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Join Party by Room Code</h3>
                  </div>
                  <p className="text-xs text-[#9E9589]">
                    Enter a friend&apos;s 6-character party code (or open their shared invite link) to teleport directly into their active 3D Campaign zone or Atlas Map.
                  </p>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-mono text-[#9E9589]">ROOM CODE</label>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                      placeholder="e.g., ASH7K2"
                      className="w-full px-3 py-2 text-sm font-mono tracking-widest rounded bg-[#0D0B13] border border-[#342D45] text-[#F5E6C8] placeholder-[#6E667A] focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <button
                  onClick={() => joinCode.length >= 4 && onJoinParty(joinCode)}
                  disabled={joinCode.length < 4 || coopConnection === 'connecting'}
                  className="w-full py-2.5 px-4 rounded bg-[#1E293B] border border-[#38BDF8] text-[#E0F2FE] hover:bg-[#273852] disabled:opacity-45 font-semibold text-xs transition-colors"
                >
                  Join Co-op Instance
                </button>
              </div>
            </div>

            {/* Public Online Party Board */}
            <div className="p-4 rounded-lg bg-[#14111D] border border-[#2A2438] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#D4A853]" />
                  <h3 className="font-display text-sm font-bold text-[#F5E6C8]">Public Online Co-op Noticeboard</h3>
                </div>
                <button
                  onClick={onRefreshParties}
                  className="px-2.5 py-1 text-xs rounded bg-[#1E192B] border border-[#38304B] text-[#EDE7DA] hover:border-[#D4A853] flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingParties ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {publicParties.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#8E859A] border border-dashed border-[#2A2438] rounded">
                  No open public parties right now. Create a Public Party above or share your Room Code with friends (you can also test live co-op by opening the app in a second browser tab!).
                </div>
              ) : (
                <div className="space-y-2">
                  {publicParties.map((p) => {
                    const meta = ORIGINS[p.hostOrigin] || ORIGINS.vanguard;
                    return (
                      <div
                        key={p.roomCode}
                        className="p-3 rounded bg-[#100D17] border border-[#282236] hover:border-[#493E61] flex items-center justify-between gap-3 flex-wrap"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#F5E6C8] truncate">{p.name}</span>
                            <span className="text-[10px] font-mono text-[#38BDF8]">{p.roomCode}</span>
                          </div>
                          <div className="text-[11px] text-[#9E9589] mt-0.5">
                            Leader: <span className="text-[#EDE7DA]">{p.hostName}</span> (Lv {p.hostLevel} {meta.name}) ·{' '}
                            <span className="text-[#D4A853]">{p.zoneName}</span> (Area Lv {p.areaLevel})
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-mono text-[#C8C0B4]">
                            {p.memberCount}/{p.maxMembers} Exiles
                          </span>
                          <button
                            onClick={() => onJoinParty(p.roomCode)}
                            className="px-3.5 py-1.5 text-xs font-semibold rounded bg-[#D4A853] text-[#110F15] hover:bg-[#E4BA66] whitespace-nowrap"
                          >
                            Join Party
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
