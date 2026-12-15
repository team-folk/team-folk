import { useState } from 'react';
import {
  Users, Tags, Wallet, KeyRound, Plus, Trash2, ArrowUp, ArrowDown, LogIn,
  Pencil, Check, X, ShieldCheck, Eraser,
} from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import { ADMIN_ID } from '@/store/persistence';
import { AvatarIcon, RankBadge } from '@/components/ui';
import { RANK_COLORS, RANK_ICONS } from '@/store/types';

type Section = 'members' | 'ranks' | 'points' | 'passwords';

const SECTIONS: Array<{ id: Section; label: string; icon: typeof Users }> = [
  { id: 'members', label: 'Member Manager', icon: Users },
  { id: 'ranks', label: 'Custom Ranks Builder', icon: Tags },
  { id: 'points', label: 'Points & Currency', icon: Wallet },
  { id: 'passwords', label: 'Passwords & Access', icon: KeyRound },
];

function SectionCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5">
      <h2 className="font-display font-bold text-white">{title}</h2>
      <p className="text-xs text-slate-500 mb-4">{subtitle}</p>
      {children}
    </div>
  );
}

export default function ManageRanks() {
  const {
    members, ranks, chat, adminPin, leaderboard,
    adminAddMember, adminRemoveMember, adminSwitchTo, adminAdjust, adminSetPassword, adminRenameMember,
    rankCreate, rankRename, rankStyle, rankMove, rankDelete, rankAssign,
    setAdminPin, clearChat, logout,
  } = useStore();

  const [section, setSection] = useState<Section>('members');

  // member manager state
  const [nuName, setNuName] = useState('');
  const [nuPass, setNuPass] = useState('');
  const [nuFp, setNuFp] = useState(0);
  const [nuFd, setNuFd] = useState(0);
  const [nuRank, setNuRank] = useState<string>(ranks[0]?.id ?? '');
  const [nuError, setNuError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  // rank builder state
  const [nrName, setNrName] = useState('');
  const [nrColor, setNrColor] = useState(RANK_COLORS[0]);
  const [nrIcon, setNrIcon] = useState(RANK_ICONS[0]);
  const [editingRank, setEditingRank] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // points state
  const [ptMember, setPtMember] = useState('');
  const [fpDelta, setFpDelta] = useState(100);
  const [fdDelta, setFdDelta] = useState(10);

  // password state
  const [pwEdits, setPwEdits] = useState<Record<string, string>>({});
  const [newPin, setNewPin] = useState('');

  const realMembers = members.filter((m) => m.id !== ADMIN_ID);

  const addMember = () => {
    if (!adminAddMember(nuName, nuPass, nuFp, nuFd, nuRank || null)) {
      setNuError('That username is taken or empty.');
      return;
    }
    setNuError('');
    setNuName(''); setNuPass(''); setNuFp(0); setNuFd(0);
  };

  const quickAward = (id: string, fp: number) => adminAdjust(id, fp, 0);

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <ShieldCheck size={22} className="text-neon-amber" /> Manage / Ranks
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Admin-only dashboard: members, ranks, currencies and access codes</p>
        </div>
        <button onClick={logout} className="btn-red !text-xs">Exit Admin</button>
      </div>

      {/* section tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
              section === id ? 'bg-neon-amber/15 text-neon-amber border border-neon-amber/40' : 'bg-ink-800 text-slate-400 border border-ink-600 hover:text-white'
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {/* ---------- MEMBER MANAGER ---------- */}
      {section === 'members' && (
        <SectionCard title="Member Manager" subtitle="Add members with starting balances and a rank, remove them, or view the portal as them">
          {/* add form */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-2">
            <input value={nuName} onChange={(e) => { setNuName(e.target.value); setNuError(''); }} placeholder="Username" className="input-dark col-span-2" />
            <input value={nuPass} onChange={(e) => setNuPass(e.target.value)} placeholder="Access code" className="input-dark" />
            <input type="number" value={nuFp} min={0} onChange={(e) => setNuFp(Number(e.target.value) || 0)} placeholder="Start FP" className="input-dark" />
            <input type="number" value={nuFd} min={0} onChange={(e) => setNuFd(Number(e.target.value) || 0)} placeholder="Start FD" className="input-dark" />
            <select value={nuRank} onChange={(e) => setNuRank(e.target.value)} className="input-dark">
              <option value="">No rank</option>
              {ranks.map((r) => <option key={r.id} value={r.id}>{r.icon} {r.name}</option>)}
            </select>
          </div>
          {nuError && <p className="text-xs text-neon-red mb-2">{nuError}</p>}
          <button onClick={addMember} className="btn-neon !text-xs mb-5"><Plus size={13} /> Add Member</button>

          {/* member list */}
          <div className="space-y-2">
            {leaderboard.map((v, i) => {
              const isSelfAdmin = v.id === ADMIN_ID;
              return (
                <div key={v.id} className="flex items-center gap-3 bg-ink-800/60 border border-ink-600 rounded-xl px-3 py-2.5">
                  <span className="text-xs text-slate-500 font-bold w-7 tabular-nums">#{i + 1}</span>
                  <AvatarIcon avatar={v.avatar} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold" style={{ color: v.color }}>{v.username}</span>
                      <RankBadge rank={v.rank} />
                      {isSelfAdmin && <span className="text-[9px] font-bold text-ink-950 bg-neon-amber px-1.5 py-0.5 rounded">ADMIN</span>}
                    </div>
                    <div className="text-[10px] text-slate-500 tabular-nums">{v.fp.toLocaleString()} FP · {v.fd.toLocaleString()} FD · {v.gamesWon} wins</div>
                  </div>
                  {!isSelfAdmin && (
                    <>
                      <button
                        onClick={() => { adminSwitchTo(v.id); }}
                        className="btn-cyan !px-2.5 !py-1 !text-[10px]"
                        title="View portal as this member"
                      >
                        <LogIn size={11} /> View As
                      </button>
                      {confirmRemove === v.id ? (
                        <span className="flex gap-1">
                          <button onClick={() => { adminRemoveMember(v.id); setConfirmRemove(null); }} className="btn-red !px-2 !py-1 !text-[10px]">Confirm</button>
                          <button onClick={() => setConfirmRemove(null)} className="btn-neon !px-2 !py-1 !text-[10px]"><X size={11} /></button>
                        </span>
                      ) : (
                        <button onClick={() => setConfirmRemove(v.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-neon-red" title="Remove member">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
            {realMembers.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No members yet — add the first one above.</p>
            )}
          </div>
        </SectionCard>
      )}

      {/* ---------- RANKS BUILDER ---------- */}
      {section === 'ranks' && (
        <SectionCard title="Custom Ranks Builder" subtitle="Create, rename, restyle, reorder and assign ranks — they display next to names in the Leaderboard and Chat">
          {/* create */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <input value={nrName} onChange={(e) => setNrName(e.target.value)} placeholder="New rank name" className="input-dark w-44" />
            <div className="flex gap-1">
              {RANK_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setNrColor(c)}
                  className={`w-6 h-6 rounded-md border-2 ${nrColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex gap-1">
              {RANK_ICONS.map((ic) => (
                <button
                  key={ic}
                  onClick={() => setNrIcon(ic)}
                  className={`w-7 h-7 rounded-md text-sm ${nrIcon === ic ? 'bg-ink-600 ring-1 ring-neon-green' : 'bg-ink-800'}`}
                >{ic}</button>
              ))}
            </div>
            <button
              onClick={() => { rankCreate(nrName, nrColor, nrIcon); setNrName(''); }}
              className="btn-neon !text-xs"
            >
              <Plus size={13} /> Create Rank
            </button>
          </div>

          {/* rank list */}
          <div className="space-y-2 mb-6">
            {ranks.map((r, i) => (
              <div key={r.id} className="flex flex-wrap items-center gap-2 bg-ink-800/60 border border-ink-600 rounded-xl px-3 py-2.5">
                {editingRank === r.id ? (
                  <>
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-dark !py-1 w-40" autoFocus />
                    <button onClick={() => { rankRename(r.id, editName); setEditingRank(null); }} className="btn-neon !px-2 !py-1 !text-[10px]"><Check size={11} /></button>
                    <button onClick={() => setEditingRank(null)} className="btn-neon !px-2 !py-1 !text-[10px]"><X size={11} /></button>
                  </>
                ) : (
                  <span className="px-2 py-1 rounded-md text-xs font-bold border" style={{ color: r.color, borderColor: `${r.color}55`, backgroundColor: `${r.color}18` }}>
                    {r.icon} {r.name}
                  </span>
                )}
                {!editingRank && (
                  <>
                    <div className="flex gap-1">
                      {RANK_COLORS.map((c) => (
                        <button key={c} onClick={() => rankStyle(r.id, c, r.icon)} className={`w-4 h-4 rounded border ${r.color === c ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <select value={r.icon} onChange={(e) => rankStyle(r.id, r.color, e.target.value)} className="input-dark !py-1 !px-1.5 !text-xs w-14">
                      {RANK_ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                    </select>
                    <button onClick={() => { setEditingRank(r.id); setEditName(r.name); }} className="p-1.5 text-slate-500 hover:text-white" title="Rename"><Pencil size={13} /></button>
                    <button onClick={() => rankMove(r.id, -1)} disabled={i === 0} className="p-1.5 text-slate-500 hover:text-white disabled:opacity-25" title="Move up"><ArrowUp size={13} /></button>
                    <button onClick={() => rankMove(r.id, 1)} disabled={i === ranks.length - 1} className="p-1.5 text-slate-500 hover:text-white disabled:opacity-25" title="Move down"><ArrowDown size={13} /></button>
                    <button onClick={() => rankDelete(r.id)} className="p-1.5 text-slate-500 hover:text-neon-red ml-auto" title="Delete rank"><Trash2 size={13} /></button>
                  </>
                )}
              </div>
            ))}
            {ranks.length === 0 && <p className="text-xs text-slate-500">No ranks yet — create one above.</p>}
          </div>

          {/* assignment */}
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Assign Rank to Member</h3>
          <div className="space-y-2">
            {realMembers.map((m) => (
              <div key={m.id} className="flex items-center gap-3 bg-ink-800/60 border border-ink-600 rounded-xl px-3 py-2">
                <AvatarIcon avatar="🦊" size="sm" />
                <span className="text-sm font-semibold text-slate-200 flex-1">{m.username}</span>
                <select
                  value={m.rankId ?? ''}
                  onChange={(e) => rankAssign(m.id, e.target.value || null)}
                  className="input-dark !py-1 !text-xs"
                >
                  <option value="">No rank</option>
                  {ranks.map((r) => <option key={r.id} value={r.id}>{r.icon} {r.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* ---------- POINTS & CURRENCY ---------- */}
      {section === 'points' && (
        <SectionCard title="Points & Currency Controls" subtitle="Add or subtract FP/FD for any member, or fire quick awards — leaderboard updates instantly">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Member</label>
                <select value={ptMember} onChange={(e) => setPtMember(e.target.value)} className="input-dark w-full">
                  <option value="">Select member…</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.username}{m.id === ADMIN_ID ? ' (Admin)' : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Folk Points change (can be negative)</label>
                <input type="number" value={fpDelta} onChange={(e) => setFpDelta(Number(e.target.value) || 0)} className="input-dark w-full" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Folk Dollars change (can be negative)</label>
                <input type="number" value={fdDelta} onChange={(e) => setFdDelta(Number(e.target.value) || 0)} className="input-dark w-full" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[50, 100, 500].map((q) => (
                  <button
                    key={q}
                    disabled={!ptMember}
                    onClick={() => adminAdjust(ptMember, q, 0)}
                    className="btn-neon !text-xs"
                  >
                    +{q} FP
                  </button>
                ))}
                {[10, 25, 50].map((q) => (
                  <button
                    key={q}
                    disabled={!ptMember}
                    onClick={() => adminAdjust(ptMember, 0, q)}
                    className="btn-amber !text-xs"
                  >
                    +{q} FD
                  </button>
                ))}
              </div>
              <button
                disabled={!ptMember || (fpDelta === 0 && fdDelta === 0)}
                onClick={() => { adminAdjust(ptMember, fpDelta, fdDelta); }}
                className="btn-cyan w-full justify-center"
              >
                Apply Changes
              </button>
            </div>

            {/* live balances */}
            <div className="space-y-2">
              {members.map((m) => (
                <div
                  key={m.id}
                  onClick={() => setPtMember(m.id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 border cursor-pointer transition-colors ${
                    ptMember === m.id ? 'border-neon-green/50 bg-neon-green/5' : 'border-ink-600 bg-ink-800/60'
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-200 flex-1">{m.username}</span>
                  <span className="text-xs font-bold text-neon-amber tabular-nums">{m.fp.toLocaleString()} FP</span>
                  <span className="text-xs font-bold text-neon-green tabular-nums">{m.fd.toLocaleString()} FD</span>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      {/* ---------- PASSWORDS & ACCESS ---------- */}
      {section === 'passwords' && (
        <SectionCard title="Passwords & Access" subtitle="Set each member's access code, change the admin PIN, and manage the chat">
          <div className="space-y-2 mb-6">
            {members.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-2 bg-ink-800/60 border border-ink-600 rounded-xl px-3 py-2.5">
                <span className="text-sm font-semibold text-slate-200 w-32 truncate">{m.username}</span>
                <input
                  type="text"
                  value={pwEdits[m.id] ?? m.password}
                  onChange={(e) => setPwEdits((p) => ({ ...p, [m.id]: e.target.value }))}
                  placeholder={m.id === ADMIN_ID ? 'Admin uses PIN below' : 'Access code'}
                  disabled={m.id === ADMIN_ID}
                  className="input-dark flex-1 min-w-[140px] !py-1.5"
                />
                {m.id !== ADMIN_ID && (
                  <button
                    onClick={() => { adminSetPassword(m.id, pwEdits[m.id] ?? m.password); setPwEdits((p) => { const n = { ...p }; delete n[m.id]; return n; }); }}
                    className="btn-neon !px-2.5 !py-1 !text-[10px]"
                  >
                    <Check size={11} /> Save
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3 mb-6 p-4 rounded-xl border border-neon-amber/30 bg-neon-amber/5">
            <div>
              <label className="block text-[10px] font-bold text-neon-amber uppercase mb-1">Admin PIN</label>
              <input
                value={adminPin}
                readOnly
                className="input-dark w-28 tracking-[0.3em] font-bold text-center"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">New PIN</label>
              <input
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Digits only"
                className="input-dark w-32"
              />
            </div>
            <button
              onClick={() => { if (newPin.length >= 3) { setAdminPin(newPin); setNewPin(''); } }}
              disabled={newPin.length < 3}
              className="btn-amber !text-xs"
            >
              <KeyRound size={13} /> Update PIN
            </button>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 p-4 rounded-xl border border-ink-600 bg-ink-800/40">
            <div>
              <div className="text-sm font-bold text-white">Chat history ({chat.length} messages)</div>
              <div className="text-xs text-slate-500">Wipe the global chat for everyone.</div>
            </div>
            <button onClick={clearChat} className="btn-red !text-xs"><Eraser size={13} /> Clear Chat</button>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
