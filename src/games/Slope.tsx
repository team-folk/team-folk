import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/StoreContext';

const W = 720;
const H = 420;
const ROAD_HALF = 240; // half-width of road in world units
const SEG_LEN = 60;
const CHECKPOINT_M = 500;
const CHECKPOINT_FP = 15;

interface Obstacle { x: number; z: number; }
interface FpOrb { x: number; z: number; taken: boolean; }

interface Entity {
  x: number; z: number; speed: number; dist: number; steer: number;
  obstacles: Obstacle[]; orbs: FpOrb[]; nextSpawnZ: number; nextOrbZ: number;
}

export default function Slope() {
  const { addFp, recordWin } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [dead, setDead] = useState(false);
  const [dist, setDist] = useState(0);
  const [fpEarned, setFpEarned] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('teamfolk.slope.best') || 0));
  const keys = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const stateRef = useRef<Entity | null>(null);
  const rafRef = useRef(0);
  const lastTs = useRef(0);
  const awardedRef = useRef(0);

  function reset() {
    stateRef.current = {
      x: 0, z: 0, speed: 320, dist: 0, steer: 0,
      obstacles: [], orbs: [], nextSpawnZ: 500, nextOrbZ: 300,
    };
    awardedRef.current = 0;
    setDist(0);
    setFpEarned(0);
    setDead(false);
  }

  function start() {
    reset();
    setRunning(true);
    lastTs.current = 0;
  }

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = true;
      if (e.key === ' ' && !running) { e.preventDefault(); start(); }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  function die(finalDist: number) {
    setRunning(false);
    setDead(true);
    if (finalDist > best) {
      setBest(finalDist);
      localStorage.setItem('teamfolk.slope.best', String(finalDist));
    }
  }

  // game loop
  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const loop = (ts: number) => {
      const s = stateRef.current;
      if (!s) return;
      const dt = lastTs.current ? Math.min(0.05, (ts - lastTs.current) / 1000) : 0.016;
      lastTs.current = ts;

      // physics
      s.speed = Math.min(700, s.speed + 14 * dt);
      s.steer += ((keys.current.left ? -1 : 0) + (keys.current.right ? 1 : 0)) * 900 * dt;
      s.steer = Math.max(-420, Math.min(420, s.steer));
      s.x += s.steer * dt;
      s.z += s.speed * dt;
      s.dist += s.speed * dt * 0.06;

      // spawn obstacles + orbs
      while (s.nextSpawnZ < s.z + 3000) {
        const count = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          s.obstacles.push({ x: (Math.random() * 2 - 1) * ROAD_HALF * 0.85, z: s.nextSpawnZ + Math.random() * 200 });
        }
        s.nextSpawnZ += 260 + Math.random() * 260;
      }
      while (s.nextOrbZ < s.z + 3000) {
        s.orbs.push({ x: (Math.random() * 2 - 1) * ROAD_HALF * 0.7, z: s.nextOrbZ, taken: false });
        s.nextOrbZ += 180 + Math.random() * 260;
      }
      s.obstacles = s.obstacles.filter((o) => o.z > s.z - 200);
      s.orbs = s.orbs.filter((o) => o.z > s.z - 200 || !o.taken);

      // collisions
      for (const o of s.obstacles) {
        if (Math.abs(o.z - s.z) < 34 && Math.abs(o.x - s.x) < 36) {
          die(Math.floor(s.dist));
          return;
        }
      }
      for (const orb of s.orbs) {
        if (!orb.taken && Math.abs(orb.z - s.z) < 40 && Math.abs(orb.x - s.x) < 40) {
          orb.taken = true;
          setFpEarned((f) => f + 3);
          addFp(3);
        }
      }

      // checkpoint FP
      const checkpoints = Math.floor(s.dist / CHECKPOINT_M);
      if (checkpoints > awardedRef.current) {
        const gained = (checkpoints - awardedRef.current) * CHECKPOINT_FP;
        awardedRef.current = checkpoints;
        addFp(gained);
        setFpEarned((f) => f + gained);
      }

      setDist(Math.floor(s.dist));

      // ---- render ----
      ctx.fillStyle = '#06080f';
      ctx.fillRect(0, 0, W, H);

      const horizon = H * 0.28;
      const camH = 130;
      const proj = (wx: number, wz: number): [number, number, number] => {
        const dz = wz - s.z + 0.001;
        const scale = 300 / dz;
        const sx = W / 2 + (wx - s.x) * scale;
        const sy = horizon + camH * scale;
        return [sx, sy, scale];
      };

      // road
      const grads: Array<[number, number]> = [];
      for (let seg = Math.floor(s.z / SEG_LEN) * SEG_LEN; seg < s.z + 3000; seg += SEG_LEN) {
        grads.push([(seg / SEG_LEN) % 2 === 0 ? 1 : 0, seg]);
      }
      // draw road strips from far to near
      const strips = grads.slice().reverse();
      for (const [alt, seg] of strips) {
        const z1 = seg;
        const z2 = seg + SEG_LEN;
        if (z2 - s.z < 10) continue;
        const [ax, ay, as1] = proj(-ROAD_HALF, z1);
        const [, , as2raw] = proj(-ROAD_HALF, z2);
        const [bx2] = proj(ROAD_HALF, z1);
        const [, by2] = proj(ROAD_HALF, z2);
        const as2 = as2raw;
        if (ay < horizon - 1 || by2 < horizon - 1) continue;
        ctx.fillStyle = alt ? '#101a30' : '#0c1424';
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx2, ay);
        ctx.lineTo(proj(ROAD_HALF, z2)[0], by2);
        ctx.lineTo(proj(-ROAD_HALF, z2)[0], by2);
        ctx.closePath();
        ctx.fill();
        void as1; void as2;
      }

      // edge lines
      for (const side of [-ROAD_HALF, ROAD_HALF]) {
        ctx.strokeStyle = 'rgba(51,225,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        for (let seg = s.z; seg < s.z + 3000; seg += SEG_LEN) {
          const [px, py] = proj(side, seg);
          if (py < horizon) break;
          if (!started) { ctx.moveTo(px, py); started = true; }
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // orbs
      for (const orb of s.orbs.filter((o) => !o.taken)) {
        const [px, py, sc] = proj(orb.x, orb.z);
        if (py < horizon + 4) continue;
        const r = Math.max(2, 10 * sc * 30);
        ctx.fillStyle = '#22ff9c';
        ctx.shadowColor = '#22ff9c';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(px, py, Math.min(r, 26), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // obstacles (red blocks)
      for (const o of s.obstacles) {
        const [px, py, sc] = proj(o.x, o.z);
        if (py < horizon + 4) continue;
        const size = Math.max(4, 36 * sc * 30);
        ctx.fillStyle = '#ff4d6a';
        ctx.shadowColor = '#ff4d6a';
        ctx.shadowBlur = 10;
        ctx.fillRect(px - size / 2, py - size, size, size);
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(px - size / 2, py - size / 3, size, size / 3);
      }

      // player ball
      const [bx, by] = proj(0, 0);
      const grad = ctx.createRadialGradient(bx, by - 8, 2, bx, by, 16);
      grad.addColorStop(0, '#7dfbff');
      grad.addColorStop(1, '#0891b2');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // HUD
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px "Space Grotesk", sans-serif';
      ctx.fillText(`${Math.floor(s.dist)} m`, 16, 28);
      ctx.fillStyle = '#22ff9c';
      ctx.fillText(`+${fpEarned} FP`, 16, 50);

      if (running) rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  // touch / tilt steering zones
  const touch = (dir: 'left' | 'right', on: boolean) => () => { keys.current[dir] = on; };

  if (!running && !dead) {
    return (
      <div className="p-8 text-center">
        <div className="text-6xl mb-4">🌀</div>
        <h3 className="font-display text-2xl font-bold text-white mb-2">Slope</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto mb-2 leading-relaxed">
          Steer the neon ball down an endless slope. Dodge the red blocks, grab green orbs (+3 FP each),
          and bank <span className="text-neon-amber font-bold">+{CHECKPOINT_FP} FP</span> every {CHECKPOINT_M}m.
        </p>
        <p className="text-xs text-slate-500 mb-6">Arrow keys / A-D to steer · Best: {best.toLocaleString()}m</p>
        <button onClick={start} className="btn-cyan !px-8 !py-3 text-base"><Play size={18} /> Start Run</button>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="relative rounded-xl overflow-hidden border border-ink-600">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block bg-ink-950"
        />
        {/* touch controls */}
        <button
          onTouchStart={touch('left', true)} onTouchEnd={touch('left', false)}
          onMouseDown={touch('left', true)} onMouseUp={touch('left', false)}
          className="md:hidden absolute left-2 bottom-2 w-14 h-14 rounded-xl bg-ink-800/70 border border-ink-600 text-white text-xl"
        >◀</button>
        <button
          onTouchStart={touch('right', true)} onTouchEnd={touch('right', false)}
          onMouseDown={touch('right', true)} onMouseUp={touch('right', false)}
          className="md:hidden absolute right-2 bottom-2 w-14 h-14 rounded-xl bg-ink-800/70 border border-ink-600 text-white text-xl"
        >▶</button>

        {dead && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center">
            <div className="text-4xl mb-2">💥</div>
            <h3 className="font-display text-xl font-bold text-white">Crashed at {dist.toLocaleString()}m</h3>
            <p className="text-xs text-neon-green font-bold mb-4">Earned +{fpEarned} FP this run</p>
            <div className="flex gap-2">
              <button onClick={start} className="btn-cyan"><RotateCcw size={14} /> Run Again</button>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
        <span>Distance: <span className="text-white font-bold tabular-nums">{dist.toLocaleString()}m</span></span>
        <span>Earned: <span className="text-neon-green font-bold tabular-nums">+{fpEarned} FP</span></span>
        <span>Best: <span className="text-neon-cyan font-bold tabular-nums">{best.toLocaleString()}m</span></span>
        <button onClick={() => { setRunning(false); setDead(true); }} className="ml-auto text-neon-red hover:underline">
          End run
        </button>
      </div>
    </div>
  );
}
