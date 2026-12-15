import { useEffect, useState } from 'react';
import { Play, Lock, Sparkles, Gamepad2, X, Info } from 'lucide-react';
import { useProfile } from '@/store/StoreContext';
import TicTacToe from '@/games/TicTacToe';
import Blackjack from '@/games/Blackjack';
import Uno from '@/games/Uno';
import Slope from '@/games/Slope';
import Game2048 from '@/games/Game2048';
import Snake from '@/games/Snake';
import type { ReactNode } from 'react';

export interface GameMeta {
  id: string;
  name: string;
  category: 'Puzzle' | 'Cards' | 'Board' | 'Arcade' | 'Community';
  desc: string;
  reward: string;
  accent: string; // tailwind text color class
  glow: string;
  emoji: string;
  featured?: boolean;
  community?: boolean;
  component: ReactNode;
}

const GAMES: GameMeta[] = [
  {
    id: 'slope', name: 'Slope', category: 'Arcade', featured: true,
    desc: 'Steer a neon ball down an endless 3D slope. Dodge the red blocks, survive the drops, bank FP per checkpoint.',
    reward: '+15 FP per 500m', accent: 'text-neon-cyan', glow: 'hover:shadow-neon-cyan', emoji: '🌀',
    component: <Slope />,
  },
  {
    id: 'uno', name: 'Uno', category: 'Cards', featured: true,
    desc: 'Classic card chaos vs 3 bot opponents. Skips, Reverses, Wilds and those dreaded Draw Fours.',
    reward: '+400 FP on win', accent: 'text-neon-amber', glow: 'hover:shadow-neon-amber', emoji: '🎴',
    component: <Uno />,
  },
  {
    id: 'tictactoe', name: 'Tic-Tac-Toe', category: 'Board',
    desc: 'The classic vs a smart AI. Pick Easy or Hard — Hard plays perfect minimax, so a draw is a win of pride.',
    reward: '+100 FP on win', accent: 'text-neon-green', glow: 'hover:shadow-neon-green', emoji: '⭕',
    component: <TicTacToe />,
  },
  {
    id: 'blackjack', name: 'Blackjack', category: 'Cards',
    desc: 'Full deck, dealer stands on 17. Hit, Stand or Double Down. Bet your Folk Points to win 2x.',
    reward: 'Win 2x your bet', accent: 'text-neon-red', glow: 'hover:shadow-neon-red', emoji: '🃏',
    component: <Blackjack />,
  },
  {
    id: '2048', name: '2048', category: 'Community', community: true,
    desc: 'The legendary tile-slider by the community. Merge tiles, chase the 2048 tile, earn FP per merge.',
    reward: '+1 FP per merge', accent: 'text-neon-amber', glow: 'hover:shadow-neon-amber', emoji: '🔢',
    component: <Game2048 />,
  },
  {
    id: 'snake', name: 'Snake', category: 'Community', community: true,
    desc: 'Neon Snake — a community classic remade. Eat, grow, don’t bite yourself. FP per apple.',
    reward: '+25 FP per apple', accent: 'text-neon-green', glow: 'hover:shadow-neon-green', emoji: '🐍',
    component: <Snake />,
  },
];

const CATEGORY_STYLES: Record<string, string> = {
  Puzzle: 'bg-neon-cyan/10 text-neon-cyan border-neon-cyan/30',
  Cards: 'bg-neon-amber/10 text-neon-amber border-neon-amber/30',
  Board: 'bg-neon-green/10 text-neon-green border-neon-green/30',
  Arcade: 'bg-neon-red/10 text-neon-red border-neon-red/30',
  Community: 'bg-neon-pink/10 text-neon-pink border-neon-pink/30',
};

function GameModal({ game, onClose }: { game: GameMeta; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6" onClick={onClose}>
      <div
        className="panel w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-ink-700 bg-ink-900/60">
          <span className="text-2xl">{game.emoji}</span>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-white leading-tight">{game.name}</h2>
            <p className="text-xs text-slate-500">{game.reward}</p>
          </div>
          <button onClick={onClose} className="ml-auto p-2 rounded-xl text-slate-400 hover:text-white hover:bg-ink-700 transition-colors" title="Close (Esc)">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{game.component}</div>
      </div>
    </div>
  );
}

export default function Games({ onNavigate }: { onNavigate: (t: 'games' | 'leaderboard' | 'store' | 'chat') => void }) {
  const { profile } = useProfile();
  const [active, setActive] = useState<GameMeta | null>(null);

  const featured = GAMES.filter((g) => g.featured);
  const mainline = GAMES.filter((g) => !g.featured && !g.community);
  const community = GAMES.filter((g) => g.community);

  const card = (g: GameMeta, big = false) => (
    <button
      key={g.id}
      onClick={() => setActive(g)}
      className={`panel group text-left p-5 hover:shadow-card ${g.glow} transition-all duration-200 hover:-translate-y-1 flex flex-col ${big ? 'md:col-span-2' : ''}`}
    >
      <div className="flex items-start justify-between mb-3">
        <span className={`text-4xl ${big ? 'text-5xl' : ''} group-hover:scale-110 transition-transform`}>{g.emoji}</span>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${CATEGORY_STYLES[g.category]}`}>
          {g.category.toUpperCase()}
        </span>
      </div>
      <h3 className={`font-display font-bold text-white mb-1 ${big ? 'text-xl' : 'text-lg'}`}>{g.name}</h3>
      <p className="text-xs text-slate-400 leading-relaxed mb-4 flex-1">{g.desc}</p>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-bold ${g.accent}`}>{g.reward}</span>
        <span className="btn-neon !py-1.5 !px-3 pointer-events-none">
          <Play size={13} /> Play Now
        </span>
      </div>
      {g.community && (
        <div className="mt-3 flex items-center gap-1 text-[10px] text-slate-500">
          <Sparkles size={10} className="text-neon-pink" /> Community & Classic Hits
        </div>
      )}
    </button>
  );

  return (
    <div className="space-y-8 max-w-5xl">
      {/* hero */}
      <section className="panel relative overflow-hidden p-6 md:p-10">
        <div className="absolute inset-0 bg-gradient-to-br from-neon-green/10 via-transparent to-neon-cyan/10" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ink-800 border border-ink-600 text-[11px] font-bold text-neon-green mb-4">
            <Gamepad2 size={12} /> {profile.fp.toLocaleString()} FP EARNED ALL-TIME
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight mb-2">
            Welcome back to <span className="text-neon-green">Team Folk</span>
          </h1>
          <p className="text-sm text-slate-400 max-w-lg leading-relaxed">
            Play games, stack Folk Points, climb the leaderboard, and flex your gear in the Folk Store.
          </p>
        </div>
      </section>

      {/* featured */}
      <section>
        <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Sparkles size={18} className="text-neon-amber" /> Featured Games
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featured.map((g) => card(g, g.id === 'slope'))}
        </div>
      </section>

      {/* mainline */}
      <section>
        <h2 className="font-display text-xl font-bold text-white mb-4">More Games</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mainline.map((g) => card(g))}
        </div>
      </section>

      {/* community */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Sparkles size={18} className="text-neon-pink" /> Community & Classic Hits
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {community.map((g) => card(g))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Info size={12} /> Community games are clones made by other creators — FP rewards are halved out of respect.
        </div>
      </section>

      {/* cross-link */}
      <section className="panel p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <span className="text-3xl">🛍️</span>
        <div className="flex-1">
          <h3 className="font-display font-bold text-white">Spend your Folk Dollars</h3>
          <p className="text-xs text-slate-400">You have {profile.fd.toLocaleString()} FD waiting — avatars, titles, colors and card backs are in the Folk Store.</p>
        </div>
        <button onClick={() => onNavigate('store')} className="btn-cyan">Open Folk Store</button>
      </section>

      {active && <GameModal game={active} onClose={() => setActive(null)} />}
    </div>
  );
}
