import { useState } from 'react';
import { Gamepad2, Trophy, ShoppingBag, MessageSquare, Coins, Zap, Menu, X, MessageCircle, Gift, Timer, LogOut, Settings2 } from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import type { Tab } from '@/tab';

const MEMBER_TABS: Array<{ id: Tab; label: string; icon: typeof Gamepad2 }> = [
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'store', label: 'Folk Store', icon: ShoppingBag },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
];

function fmtCooldown(ms: number) {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

export default function Header({ tab, onTab, onToggleChat, chatOpen }: {
  tab: Tab; onTab: (t: Tab) => void; onToggleChat: () => void; chatOpen: boolean;
}) {
  const { session, currentMember, claimDaily, dailyRemaining, logout } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);
  const isAdmin = session === 'admin';
  const ready = dailyRemaining <= 0;

  const tabs: Array<{ id: Tab; label: string; icon: typeof Gamepad2 }> = isAdmin
    ? [{ id: 'manage', label: 'Manage / Ranks', icon: Settings2 }, { id: 'leaderboard', label: 'Leaderboard', icon: Trophy }]
    : MEMBER_TABS;

  const claim = () => {
    if (claimDaily()) {
      setJustClaimed(true);
      setTimeout(() => setJustClaimed(false), 2500);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-ink-900/85 backdrop-blur-md border-b border-ink-700">
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 h-16 flex items-center gap-3">
        <button onClick={() => onTab(isAdmin ? 'manage' : 'games')} className="flex items-center gap-2 shrink-0 group">
          <span className="w-9 h-9 rounded-xl bg-neon-green/15 border border-neon-green/40 flex items-center justify-center text-neon-green group-hover:shadow-neon-green transition-shadow">
            <Zap size={18} />
          </span>
          <span className="font-display text-lg tracking-tight hidden sm:block">
            <span className="text-white font-bold">Team</span> <span className="text-neon-green font-bold">Folk</span>
          </span>
        </button>

        <nav className="hidden lg:flex items-center gap-1 ml-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                tab === id
                  ? 'bg-neon-green/10 text-neon-green border border-neon-green/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-ink-700/50 border border-transparent'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
          {isAdmin && (
            <span className="ml-2 px-2 py-1 rounded-md text-[10px] font-bold bg-neon-amber/15 text-neon-amber border border-neon-amber/40">
              ⚠️ ADMIN MODE
            </span>
          )}
        </nav>

        <div className="flex-1" />

        {session === 'member' && currentMember && (
          <>
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink-800 border border-ink-600" title="Folk Points">
                <Coins size={14} className="text-neon-amber" />
                <span className="text-sm font-bold text-neon-amber tabular-nums">{currentMember.fp.toLocaleString()}</span>
                <span className="text-[10px] text-slate-500 font-semibold">FP</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink-800 border border-ink-600" title="Folk Dollars">
                <span className="text-neon-green text-sm font-bold">$</span>
                <span className="text-sm font-bold text-neon-green tabular-nums">{currentMember.fd.toLocaleString()}</span>
                <span className="text-[10px] text-slate-500 font-semibold">FD</span>
              </div>
            </div>

            <div className="relative hidden sm:block">
              <button onClick={claim} disabled={!ready} className="btn-amber !px-3 !py-1.5 relative overflow-hidden">
                <Gift size={15} />
                <span className="hidden xl:inline">{ready ? 'Daily Bonus' : fmtCooldown(dailyRemaining)}</span>
                {ready && <span className="absolute inset-0 animate-pulse-glow rounded-xl" />}
              </button>
              {justClaimed && (
                <div className="absolute top-full right-0 mt-2 px-3 py-1.5 rounded-lg bg-neon-green text-ink-950 text-xs font-bold whitespace-nowrap shadow-card animate-float-slow z-50">
                  +250 FP · +50 FD claimed!
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pl-1">
              <div className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-ink-800 border border-ink-600">
                <span className="hidden sm:block text-sm font-semibold max-w-[90px] truncate" style={{ color: currentMember.color }}>
                  {currentMember.username}
                </span>
              </div>
              <button
                onClick={onToggleChat}
                className={`p-2 rounded-xl border transition-colors ${
                  chatOpen ? 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan' : 'bg-ink-800 border-ink-600 text-slate-400 hover:text-slate-100'
                }`}
                title="Toggle chat"
              >
                <MessageCircle size={16} />
              </button>
            </div>
          </>
        )}

        {isAdmin && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:block text-xs font-bold text-neon-amber">Admin</span>
            <button onClick={logout} className="btn-red !px-3 !py-1.5 !text-xs">
              <LogOut size={13} /> Exit
            </button>
          </div>
        )}

        {session === 'member' && (
          <button onClick={logout} className="hidden sm:inline-flex p-2 rounded-xl bg-ink-800 border border-ink-600 text-slate-400 hover:text-neon-red" title="Log out">
            <LogOut size={15} />
          </button>
        )}

        <button onClick={() => setMenuOpen((v) => !v)} className="lg:hidden p-2 text-slate-300">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* mobile currencies strip */}
      {session === 'member' && currentMember && (
        <div className="md:hidden flex items-center gap-2 px-4 pb-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-800 border border-ink-600">
            <Coins size={12} className="text-neon-amber" />
            <span className="text-xs font-bold text-neon-amber tabular-nums">{currentMember.fp.toLocaleString()} FP</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-800 border border-ink-600">
            <span className="text-xs font-bold text-neon-green">$</span>
            <span className="text-xs font-bold text-neon-green tabular-nums">{currentMember.fd.toLocaleString()} FD</span>
          </div>
          <button onClick={claim} disabled={!ready} className="btn-amber !px-2.5 !py-1 !text-xs flex-1 max-w-[160px]">
            <Gift size={12} />
            {ready ? 'Claim +250FP +50FD' : fmtCooldown(dailyRemaining)}
          </button>
        </div>
      )}

      {menuOpen && (
        <nav className="lg:hidden border-t border-ink-700 bg-ink-900 px-4 py-3 flex flex-col gap-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { onTab(id); setMenuOpen(false); }}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                tab === id ? 'bg-neon-green/10 text-neon-green' : 'text-slate-300'
              }`}
            >
              <Icon size={16} />
              {label}
              {isAdmin && id === 'manage' && <span className="ml-auto text-[9px] font-bold text-neon-amber">ADMIN</span>}
            </button>
          ))}
          <button onClick={() => { logout(); setMenuOpen(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-neon-red">
            <LogOut size={16} /> Log out
          </button>
        </nav>
      )}
    </header>
  );
}
