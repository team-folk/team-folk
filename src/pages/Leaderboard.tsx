import { Crown, Medal, Award, Info, Lock } from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import { AvatarIcon, RankBadge, TitleBadge, UserName } from '@/components/ui';

const RANK_BADGES = [
  { icon: Crown, cls: 'text-neon-amber bg-neon-amber/10 border-neon-amber/40 shadow-neon-amber' },
  { icon: Medal, cls: 'text-slate-300 bg-slate-400/10 border-slate-400/40' },
  { icon: Award, cls: 'text-orange-400 bg-orange-400/10 border-orange-400/40' },
];

export default function Leaderboard() {
  const { leaderboard, currentMember, session } = useStore();

  if (leaderboard.length === 0) {
    return (
      <div className="max-w-4xl panel p-10 text-center">
        <Lock size={32} className="text-slate-600 mx-auto mb-3" />
        <h1 className="font-display text-xl font-bold text-white mb-1">No members yet</h1>
        <p className="text-xs text-slate-500">The leaderboard fills in as members are added by the admin.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Leaderboard</h1>
        <p className="text-xs text-slate-500 mt-0.5">Team Folk members ranked by Folk Points</p>
      </div>

      {leaderboard.length >= 3 && (
        <div className="grid grid-cols-3 gap-3">
          {leaderboard.slice(0, 3).map((p, i) => {
            const badge = RANK_BADGES[i];
            const Icon = badge.icon;
            return (
              <div
                key={p.id}
                className={`panel p-4 text-center ${p.id === currentMember?.id ? 'border-neon-green/50' : ''} ${i === 0 ? 'order-2 md:scale-105' : i === 1 ? 'order-1' : 'order-3'}`}
              >
                <div className={`w-8 h-8 mx-auto mb-2 rounded-full border flex items-center justify-center ${badge.cls}`}>
                  <Icon size={15} />
                </div>
                <AvatarIcon avatar={p.avatar} size="lg" />
                <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                  <UserName name={p.username} color={p.color} />
                  {p.id === currentMember?.id && session === 'member' && (
                    <span className="text-[9px] font-bold text-ink-950 bg-neon-green px-1.5 py-0.5 rounded">YOU</span>
                  )}
                </div>
                <div className="mt-1 flex justify-center"><RankBadge rank={p.rank} /></div>
                <div className="mt-2 text-lg font-display font-bold text-neon-amber tabular-nums">{p.fp.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500">FP · {p.gamesWon} wins</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-ink-700 bg-ink-900/50">
              <th className="px-4 py-3 font-bold">Rank</th>
              <th className="px-4 py-3 font-bold">Member</th>
              <th className="px-4 py-3 font-bold hidden sm:table-cell">Rank / Title</th>
              <th className="px-4 py-3 font-bold text-right">Wins</th>
              <th className="px-4 py-3 font-bold text-right">Folk Points</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((p, i) => {
              const rankBadge = i < 3 && leaderboard.length >= 3 ? RANK_BADGES[i] : null;
              const isMe = p.id === currentMember?.id && session === 'member';
              return (
                <tr key={p.id} className={`border-b border-ink-700/50 last:border-0 transition-colors ${isMe ? 'bg-neon-green/5' : 'hover:bg-ink-800/50'}`}>
                  <td className="px-4 py-3">
                    {rankBadge ? (
                      <span className={`inline-flex w-7 h-7 items-center justify-center rounded-full border ${rankBadge.cls}`}>
                        <rankBadge.icon size={13} />
                      </span>
                    ) : (
                      <span className="text-slate-500 font-bold tabular-nums">#{i + 1}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <AvatarIcon avatar={p.avatar} size="sm" />
                      <UserName name={p.username} color={p.color} />
                      {isMe && <span className="text-[9px] font-bold text-ink-950 bg-neon-green px-1.5 py-0.5 rounded">YOU</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <RankBadge rank={p.rank} />
                      <TitleBadge title={p.title} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-300">{p.gamesWon}</td>
                  <td className="px-4 py-3 text-right font-bold text-neon-amber tabular-nums">{p.fp.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <Info size={12} /> Only real added members appear here. Win games to earn FP and climb.
      </div>
    </div>
  );
}
