import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/StoreContext';

const CELL = 24;
const COLS = 20;
const ROWS = 20;
const FP_PER_APPLE = 25;

interface Pt { x: number; y: number; }

export default function Snake() {
  const { addFp, recordWin } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [dead, setDead] = useState(false);
  const [apples, setApples] = useState(0);
  const [fpEarned, setFpEarned] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('teamfolk.snake.best') || 0));
  const dir = useRef<Pt>({ x: 1, y: 0 });
  const queuedDir = useRef<Pt>({ x: 1, y: 0 });
  const snake = useRef<Pt[]>([]);
  const food = useRef<Pt>({ x: 5, y: 5 });
  const tickRef = useRef(0);

  function placeFood() {
    while (true) {
      const f = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
      if (!snake.current.some((s) => s.x === f.x && s.y === f.y)) {
        food.current = f;
        return;
      }
    }
  }

  const start = useCallback(() => {
    snake.current = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    dir.current = { x: 1, y: 0 };
    queuedDir.current = { x: 1, y: 0 };
    placeFood();
    setApples(0);
    setFpEarned(0);
    setDead(false);
    setRunning(true);
    tickRef.current = 0;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      const cur = dir.current;
      if ((k === 'ArrowUp' || k === 'w') && cur.y === 0) queuedDir.current = { x: 0, y: -1 };
      if ((k === 'ArrowDown' || k === 's') && cur.y === 0) queuedDir.current = { x: 0, y: 1 };
      if ((k === 'ArrowLeft' || k === 'a') && cur.x === 0) queuedDir.current = { x: -1, y: 0 };
      if ((k === 'ArrowRight' || k === 'd') && cur.x === 0) queuedDir.current = { x: 1, y: 0 };
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // loop
  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let acc = 0;
    let last = 0;
    let alive = true;
    let applesLocal = 0;

    const step = () => {
      dir.current = queuedDir.current;
      const head = { x: snake.current[0].x + dir.current.x, y: snake.current[0].y + dir.current.y };

      // wall / self collision
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS ||
          snake.current.some((s) => s.x === head.x && s.y === head.y)) {
        alive = false;
        setRunning(false);
        setDead(true);
        const total = applesLocal * FP_PER_APPLE;
        setBest((b) => {
          if (applesLocal > b) {
            localStorage.setItem('teamfolk.snake.best', String(applesLocal));
            return applesLocal;
          }
          return b;
        });
        void total;
        return;
      }

      snake.current.unshift(head);
      if (head.x === food.current.x && head.y === food.current.y) {
        applesLocal++;
        setApples(applesLocal);
        addFp(FP_PER_APPLE);
        setFpEarned((f) => f + FP_PER_APPLE);
        placeFood();
        if (applesLocal === 10) recordWin('snake');
      } else {
        snake.current.pop();
      }

      // draw
      ctx.fillStyle = '#06080f';
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      // grid dots
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(x * CELL + 10, y * CELL + 10, 2, 2);
      // food
      ctx.fillStyle = '#ff4d6a';
      ctx.shadowColor = '#ff4d6a';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(food.current.x * CELL + CELL / 2, food.current.y * CELL + CELL / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // snake
      snake.current.forEach((s, i) => {
        const t = 1 - i / (snake.current.length + 4);
        ctx.fillStyle = i === 0 ? '#7dfbff' : `rgba(34,255,156,${0.35 + t * 0.6})`;
        ctx.shadowColor = '#22ff9c';
        ctx.shadowBlur = i === 0 ? 12 : 4;
        ctx.fillRect(s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4);
      });
      ctx.shadowBlur = 0;
    };

    const loop = (ts: number) => {
      if (!alive) return;
      const dt = last ? (ts - last) / 1000 : 0;
      last = ts;
      acc += dt;
      const speed = Math.max(0.07, 0.16 - applesLocal * 0.005);
      if (acc >= speed) {
        acc = 0;
        step();
      }
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, addFp, recordWin]);

  if (!running && !dead) {
    return (
      <div className="p-8 text-center">
        <div className="text-6xl mb-4">🐍</div>
        <h3 className="font-display text-2xl font-bold text-white mb-2">Neon Snake</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto mb-2 leading-relaxed">
          A community classic remade in neon. Eat apples, grow long, don't bite yourself.
          <span className="text-neon-green font-bold"> +{FP_PER_APPLE} FP</span> per apple.
        </p>
        <p className="text-xs text-slate-500 mb-6">Arrow keys / WASD · Best: {best} apples</p>
        <button onClick={start} className="btn-neon !px-8 !py-3 text-base"><Play size={18} /> Start</button>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="relative mx-auto" style={{ width: 'min(100%, 480px)' }}>
        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          className="w-full h-auto block rounded-xl border border-ink-600"
        />
        {dead && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-xl">
            <div className="text-4xl mb-2">💀</div>
            <h3 className="font-display text-xl font-bold text-white">Game Over</h3>
            <p className="text-xs text-neon-green font-bold mb-4">{apples} apples · +{fpEarned} FP</p>
            <button onClick={start} className="btn-neon"><RotateCcw size={14} /> Play Again</button>
          </div>
        )}
      </div>
      <div className="mt-3 flex justify-center gap-4 text-xs text-slate-500">
        <span>Apples: <span className="text-white font-bold">{apples}</span></span>
        <span>Earned: <span className="text-neon-green font-bold">+{fpEarned} FP</span></span>
        <span>Best: <span className="text-neon-cyan font-bold">{best}</span></span>
      </div>
    </div>
  );
}
