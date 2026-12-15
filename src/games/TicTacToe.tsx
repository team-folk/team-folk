import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trophy, Users } from 'lucide-react';
import { useStore } from '@/store/StoreContext';

type Cell = 'X' | 'O' | null;
type Diff = 'easy' | 'hard';

const WIN_FP = 100;
const DRAW_FP = 25;

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function winner(b: Cell[]): { player: Cell; line: number[] } | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line };
  }
  return null;
}

function minimax(b: Cell[], isAi: boolean, depth: number): { score: number; move: number } {
  const w = winner(b);
  if (w) return { score: w.player === 'O' ? 10 - depth : depth - 10, move: -1 };
  const moves = b.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
  if (moves.length === 0) return { score: 0, move: -1 };

  let best = { score: isAi ? -Infinity : Infinity, move: moves[0] };
  for (const m of moves) {
    b[m] = isAi ? 'O' : 'X';
    const { score } = minimax(b, !isAi, depth + 1);
    b[m] = null;
    if (isAi ? score > best.score : score < best.score) best = { score, move: m };
  }
  return best;
}

export default function TicTacToe() {
  const { addFp, recordWin } = useStore();
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [diff, setDiff] = useState<Diff>('easy');
  const [result, setResult] = useState<'win' | 'lose' | 'draw' | null>(null);
  const [score, setScore] = useState({ w: 0, l: 0, d: 0 });
  const [rewarded, setRewarded] = useState(false);

  const w = winner(board);
  const full = board.every((c) => c !== null);
  const over = Boolean(w) || full;

  const finish = useCallback((res: 'win' | 'lose' | 'draw') => {
    setResult(res);
    setScore((s) => ({ ...s, [res === 'win' ? 'w' : res === 'lose' ? 'l' : 'd']: s[res === 'win' ? 'w' : res === 'lose' ? 'l' : 'd'] + 1 }));
    if (!rewarded) {
      if (res === 'win') { addFp(WIN_FP); recordWin('tictactoe'); }
      else if (res === 'draw') addFp(DRAW_FP);
      setRewarded(true);
    }
  }, [addFp, recordWin, rewarded]);

  // resolve game over
  useEffect(() => {
    if (!over || result) return;
    if (w) finish(w.player === 'X' ? 'win' : 'lose');
    else finish('draw');
  }, [over, w, result, finish]);

  // AI move
  useEffect(() => {
    if (turn !== 'O' || over) return;
    const t = setTimeout(() => {
      const empty = board.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
      let move: number;
      if (diff === 'hard') {
        move = minimax([...board], true, 0).move;
      } else {
        // easy: mostly random, but blocks/wins sometimes
        const winNow = empty.find((i) => { const b = [...board]; b[i] = 'O'; return winner(b)?.player === 'O'; });
        const blockNow = empty.find((i) => { const b = [...board]; b[i] = 'X'; return winner(b)?.player === 'X'; });
        move = Math.random() < 0.65
          ? (winNow ?? blockNow ?? empty[Math.floor(Math.random() * empty.length)])
          : empty[Math.floor(Math.random() * empty.length)];
      }
      const nb = [...board];
      nb[move] = 'O';
      setBoard(nb);
      setTurn('X');
    }, 450);
    return () => clearTimeout(t);
  }, [turn, board, over, diff]);

  const reset = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setResult(null);
    setRewarded(false);
  };

  const play = (i: number) => {
    if (board[i] || turn !== 'X' || over) return;
    const nb = [...board];
    nb[i] = 'X';
    setBoard(nb);
    setTurn('O');
  };

  return (
    <div className="p-5 md:p-8">
      {/* controls */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex rounded-xl overflow-hidden border border-ink-600">
          {(['easy', 'hard'] as Diff[]).map((d) => (
            <button
              key={d}
              onClick={() => { setDiff(d); reset(); }}
              className={`px-4 py-2 text-xs font-bold capitalize transition-colors ${
                diff === d ? 'bg-neon-green/15 text-neon-green' : 'bg-ink-800 text-slate-400 hover:text-white'
              }`}
            >
              {d} AI
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400 ml-auto">
          <span className="flex items-center gap-1"><Trophy size={12} className="text-neon-green" /> {score.w}W</span>
          <span className="flex items-center gap-1"><Users size={12} className="text-neon-red" /> {score.l}L</span>
          <span>{score.d}D</span>
        </div>
      </div>

      <div className="flex flex-col items-center">
        {/* status */}
        <div className="h-8 mb-4 text-sm font-semibold">
          {result === 'win' && <span className="text-neon-green">You win! +{WIN_FP} FP 🎉</span>}
          {result === 'lose' && <span className="text-neon-red">AI takes it. Rematch?</span>}
          {result === 'draw' && <span className="text-neon-amber">Draw. +{DRAW_FP} FP for holding your ground.</span>}
          {!result && (
            <span className={turn === 'X' ? 'text-neon-green' : 'text-slate-400'}>
              {turn === 'X' ? 'Your move (X)' : 'AI is thinking…'}
            </span>
          )}
        </div>

        {/* board */}
        <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
          {board.map((c, i) => (
            <button
              key={i}
              onClick={() => play(i)}
              disabled={Boolean(c) || turn !== 'X' || over}
              className={`aspect-square rounded-2xl border font-display text-4xl font-bold transition-all duration-150
                ${w?.line.includes(i)
                  ? 'bg-neon-green/20 border-neon-green/60 text-neon-green shadow-neon-green'
                  : 'bg-ink-800 border-ink-600 hover:border-neon-green/40 hover:bg-ink-700/60'}
                ${!c && turn === 'X' && !over ? 'cursor-pointer' : 'cursor-default'}`}
            >
              {c && <span className={c === 'X' ? 'text-neon-green' : 'text-neon-red'}>{c}</span>}
            </button>
          ))}
        </div>

        {over && (
          <button onClick={reset} className="btn-neon mt-6">
            <RotateCcw size={14} /> {result === 'win' ? 'Go again' : 'Play again'}
          </button>
        )}
      </div>
    </div>
  );
}
