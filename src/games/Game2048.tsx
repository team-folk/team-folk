import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import { useStore } from '@/store/StoreContext';

type Grid = number[];
const SIZE = 4;
const WIN_TILE = 2048;

function emptyGrid(): Grid {
  return Array(SIZE * SIZE).fill(0);
}

function spawn(g: Grid): Grid {
  const empty = g.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return g;
  const idx = empty[Math.floor(Math.random() * empty.length)];
  const ng = [...g];
  ng[idx] = Math.random() < 0.9 ? 2 : 4;
  return ng;
}

function init(): Grid {
  return spawn(spawn(emptyGrid()));
}

function slide(row: number[]): { row: number[]; gained: number; merged: number } {
  const vals = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  let merges = 0;
  for (let i = 0; i < vals.length; i++) {
    if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
      const merged = vals[i] * 2;
      out.push(merged);
      gained += merged;
      merges++;
      i++;
    } else {
      out.push(vals[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { row: out, gained, merged: merges };
}

function move(g: Grid, dir: 'left' | 'right' | 'up' | 'down'): { grid: Grid; gained: number; merged: number; moved: boolean } {
  let gained = 0;
  let merged = 0;
  const ng = emptyGrid();
  for (let i = 0; i < SIZE; i++) {
    let line: number[] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx =
        dir === 'left' ? i * SIZE + j
        : dir === 'right' ? i * SIZE + (SIZE - 1 - j)
        : dir === 'up' ? j * SIZE + i
        : (SIZE - 1 - j) * SIZE + i;
      line.push(g[idx]);
    }
    const res = slide(line);
    gained += res.gained;
    merged += res.merged;
    for (let j = 0; j < SIZE; j++) {
      const idx =
        dir === 'left' ? i * SIZE + j
        : dir === 'right' ? i * SIZE + (SIZE - 1 - j)
        : dir === 'up' ? j * SIZE + i
        : (SIZE - 1 - j) * SIZE + i;
      ng[idx] = res.row[j];
    }
  }
  const moved = ng.some((v, i) => v !== g[i]);
  return { grid: ng, gained, merged, moved };
}

function canMove(g: Grid): boolean {
  return (['left', 'right', 'up', 'down'] as const).some((d) => move(g, d).moved);
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-ink-800 text-transparent',
  2: 'bg-slate-600 text-white',
  4: 'bg-slate-500 text-white',
  8: 'bg-neon-cyan/80 text-ink-950',
  16: 'bg-neon-cyan text-ink-950',
  32: 'bg-neon-green/80 text-ink-950',
  64: 'bg-neon-green text-ink-950',
  128: 'bg-neon-amber/90 text-ink-950',
  256: 'bg-neon-amber text-ink-950',
  512: 'bg-neon-red/90 text-white',
  1024: 'bg-neon-red text-white',
  2048: 'bg-neon-pink text-white shadow-neon-red',
};

export default function Game2048() {
  const { addFp, recordWin } = useStore();
  const [grid, setGrid] = useState(init);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const [fpEarned, setFpEarned] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('teamfolk.2048.best') || 0));

  const award = useCallback((gained: number) => {
    const fp = Math.floor(gained / 10);
    if (fp > 0) {
      addFp(fp);
      setFpEarned((f) => f + fp);
    }
  }, [addFp]);

  const doMove = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    if (over) return;
    setGrid((g) => {
      const res = move(g, dir);
      if (!res.moved) return g;
      const ng = spawn(res.grid);
      if (res.gained > 0) {
        setScore((s) => {
          const ns = s + res.gained;
          if (ns > best) { setBest(ns); localStorage.setItem('teamfolk.2048.best', String(ns)); }
          return ns;
        });
        award(res.gained);
      }
      if (ng.includes(WIN_TILE) && !won) { setWon(true); recordWin('2048'); addFp(200); setFpEarned((f) => f + 200); }
      if (!canMove(ng)) setOver(true);
      return ng;
    });
  }, [over, award, best, won, recordWin, addFp]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
        a: 'left', d: 'right', w: 'up', s: 'down',
      };
      const dir = map[e.key];
      if (dir) { e.preventDefault(); doMove(dir); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  const reset = () => {
    setGrid(init());
    setScore(0);
    setOver(false);
    setWon(false);
    setFpEarned(0);
  };

  // swipe support
  let touchStart: [number, number] | null = null;

  return (
    <div className="p-5 md:p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="panel px-3 py-1.5 text-xs">
          <span className="text-slate-500">Score</span>{' '}
          <span className="text-white font-bold tabular-nums">{score.toLocaleString()}</span>
        </div>
        <div className="panel px-3 py-1.5 text-xs">
          <span className="text-slate-500">FP earned</span>{' '}
          <span className="text-neon-green font-bold tabular-nums">+{fpEarned}</span>
        </div>
        <button onClick={reset} className="btn-neon !py-1.5 !px-3 text-xs ml-auto">
          <RotateCcw size={12} /> New Game
        </button>
      </div>

      <div
        className="mx-auto max-w-[360px] grid grid-cols-4 gap-2 panel p-2 touch-none"
        onTouchStart={(e) => { touchStart = [e.touches[0].clientX, e.touches[0].clientY]; }}
        onTouchEnd={(e) => {
          if (!touchStart) return;
          const dx = e.changedTouches[0].clientX - touchStart[0];
          const dy = e.changedTouches[0].clientY - touchStart[1];
          if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
            doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
          }
          touchStart = null;
        }}
      >
        {grid.map((v, i) => (
          <div
            key={i}
            className={`aspect-square rounded-xl flex items-center justify-center font-display font-bold transition-all duration-100 ${
              TILE_STYLES[v] ?? 'bg-neon-pink text-white shadow-neon-red'
            } ${v > 999 ? 'text-xl' : 'text-2xl'}`}
          >
            {v || ''}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500 mt-4">
        Arrow keys / WASD or swipe · every 10 points = 1 FP · reach 2048 for +200 FP
      </p>

      {(over || won) && (
        <div className="mt-4 panel p-4 text-center">
          {won && !over && <p className="text-neon-pink font-bold mb-2">🏆 You made the 2048 tile! +200 FP</p>}
          {over && <p className="text-neon-red font-bold mb-2">No moves left — final score {score.toLocaleString()}</p>}
          <button onClick={reset} className="btn-neon"><Play size={13} /> Play Again</button>
        </div>
      )}
    </div>
  );
}
