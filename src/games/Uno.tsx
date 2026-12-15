import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, SkipForward, Trophy } from 'lucide-react';
import { useProfile } from '@/store/StoreContext';
import { CARD_BACKS } from '@/store/types';

export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export interface UnoCard {
  color: UnoColor | 'wild';
  value: '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';
  id: number;
}

const COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];
const WIN_FP = 400;
const PARTICIPATION_FP = 50;

let cardIdCounter = 0;
function buildDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  for (const color of COLORS) {
    deck.push({ color, value: '0', id: cardIdCounter++ });
    for (const v of ['1','2','3','4','5','6','7','8','9'] as const) {
      deck.push({ color, value: v, id: cardIdCounter++ });
      deck.push({ color, value: v, id: cardIdCounter++ });
    }
    for (const v of ['skip', 'reverse', 'draw2'] as const) {
      deck.push({ color, value: v, id: cardIdCounter++ });
      deck.push({ color, value: v, id: cardIdCounter++ });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ color: 'wild', value: 'wild', id: cardIdCounter++ });
    deck.push({ color: 'wild', value: 'wild4', id: cardIdCounter++ });
  }
  // shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const BOT_NAMES = ['NovaKing', 'PixelWitch', 'ZeroCool'];
const BOT_META = [
  { avatar: '👑', color: '#ffb545' },
  { avatar: '👻', color: '#33e1ff' },
  { avatar: '🤖', color: '#22ff9c' },
];

const COLOR_HEX: Record<UnoColor | 'wild', string> = {
  red: '#ff4d6a', yellow: '#ffb545', green: '#22ff9c', blue: '#33e1ff', wild: '#8b5cf6',
};

function cardLabel(c: UnoCard) {
  if (c.value === 'skip') return 'Skip';
  if (c.value === 'reverse') return 'Reverse';
  if (c.value === 'draw2') return 'Draw 2';
  if (c.value === 'wild') return 'Wild';
  if (c.value === 'wild4') return 'Wild +4';
  return c.value;
}

function canPlay(c: UnoCard, top: UnoCard, activeColor: UnoColor): boolean {
  if (c.color === 'wild') return true;
  if (c.color === activeColor) return true;
  if (c.value === top.value) return true;
  return false;
}

interface PlayerState {
  name: string;
  isHuman: boolean;
  hand: UnoCard[];
}

export default function Uno() {
  const { profile, addFp, recordWin } = useProfile();
  const cardBack = CARD_BACKS.find((c) => c.id === profile.cardback) ?? CARD_BACKS[0];

  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [drawPile, setDrawPile] = useState<UnoCard[]>([]);
  const [discard, setDiscard] = useState<UnoCard[]>([]);
  const [activeColor, setActiveColor] = useState<UnoColor>('red');
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const [phase, setPhase] = useState<'menu' | 'playing' | 'over'>('menu');
  const [winner, setWinner] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [chooseColor, setChooseColor] = useState(false);
  const [handsVersion, setHandsVersion] = useState(0);
  const aiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addLog = useCallback((s: string) => {
    setLog((l) => [s, ...l].slice(0, 30));
  }, []);

  function startGame() {
    const deck = buildDeck();
    const ps: PlayerState[] = [
      { name: profile.name, isHuman: true, hand: [] },
      ...BOT_NAMES.map((n) => ({ name: n, isHuman: false, hand: [] })),
    ];
    for (let i = 0; i < 7; i++) for (const p of ps) p.hand.push(deck.pop()!);
    let first = deck.pop()!;
    while (first.color === 'wild') { deck.unshift(first); first = deck.pop()!; }
    setPlayers(ps);
    setDrawPile(deck);
    setDiscard([first]);
    setActiveColor(first.color as UnoColor);
    setCurrent(0);
    setDirection(1);
    setPhase('playing');
    setWinner(null);
    setChooseColor(false);
    setLog([`Game started. Top card: ${cardLabel(first)}`]);
  }

  useEffect(() => () => { if (aiTimer.current) clearTimeout(aiTimer.current); }, []);

  const drawCards = useCallback((playerIdx: number, count: number, pile: UnoCard[]) => {
    const newPile = [...pile];
    const ps = [...players];
    for (let i = 0; i < count; i++) {
      if (newPile.length === 0) {
        // reshuffle from discard (keep top)
        const top = discard[discard.length - 1];
        const rest = discard.slice(0, -1);
        const reshuffled = [...rest];
        for (let j = reshuffled.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [reshuffled[j], reshuffled[k]] = [reshuffled[k], reshuffled[j]];
        }
        newPile.push(...reshuffled);
        setDiscard([top]);
      }
      const c = newPile.pop();
      if (c) ps[playerIdx].hand.push(c);
    }
    setDrawPile(newPile);
    setPlayers(ps);
    setHandsVersion((v) => v + 1);
  }, [players, discard]);

  const nextTurn = useCallback((steps = 1) => {
    setCurrent((c) => (c + direction * steps + players.length * 4) % players.length);
  }, [direction, players.length]);

  // core turn processor — plays a card for player idx
  const playCard = useCallback((idx: number, card: UnoCard, chosenColor?: UnoColor) => {
    const ps = players.map((p) => ({ ...p, hand: [...p.hand] }));
    const p = ps[idx];
    p.hand = p.hand.filter((c) => c.id !== card.id);
    const newDiscard = [...discard, card];
    setDiscard(newDiscard);
    setPlayers(ps);
    addLog(`${p.name} played ${cardLabel(card)}${card.color === 'wild' ? ` → ${chosenColor}` : ''}`);

    let newColor = card.color === 'wild' ? (chosenColor as UnoColor) : (card.color as UnoColor);
    setActiveColor(newColor);

    let skip = 1;
    let drawCount = 0;
    if (card.value === 'skip') { skip = 2; addLog(`${ps[(idx + direction + ps.length) % ps.length].name} is skipped`); }
    if (card.value === 'reverse') {
      if (ps.length === 2) skip = 2;
      else { setDirection((d) => -d); skip = 0; }
      addLog('Direction reversed');
    }
    if (card.value === 'draw2') { drawCount = 2; skip = 2; }
    if (card.value === 'wild4') { drawCount = 4; skip = 2; }

    // win check
    if (p.hand.length === 0) {
      setPhase('over');
      setWinner(p.name);
      if (p.isHuman) { addFp(WIN_FP); recordWin('uno'); }
      else addFp(PARTICIPATION_FP);
      return;
    }

    // handle draws for next victim
    if (drawCount > 0) {
      const victim = (idx + direction + ps.length) % ps.length;
      const victim2 = ps[victim];
      const pile = [...drawPile];
      for (let i = 0; i < drawCount; i++) {
        if (pile.length === 0) break;
        victim2.hand.push(pile.pop()!);
      }
      setDrawPile(pile);
      setPlayers(ps);
      setHandsVersion((v) => v + 1);
      addLog(`${victim2.name} drew ${drawCount} cards`);
      setCurrent(victim);
      setTimeout(() => setCurrent((victim + direction + ps.length) % ps.length), 800);
      return;
    }

    const next = (idx + direction * skip + ps.length * 4) % ps.length;
    setCurrent(next);
  }, [players, discard, direction, drawPile, addLog, addFp, recordWin]);

  // forced draw when player has no playable card (auto-draw on click Draw)
  const humanDraw = useCallback(() => {
    if (current !== 0 || phase !== 'playing' || chooseColor) return;
    const top = discard[discard.length - 1];
    const playable = players[0].hand.some((c) => canPlay(c, top, activeColor));
    if (playable) return; // must play if possible
    drawCards(0, 1, drawPile);
    addLog('You drew a card');
    // after drawing, if the drawn card is playable the player may use it next turn; pass turn
    setTimeout(() => nextTurn(), 400);
  }, [current, phase, chooseColor, discard, players, activeColor, drawCards, drawPile, addLog, nextTurn]);

  // AI turns
  useEffect(() => {
    if (phase !== 'playing') return;
    const idx = current;
    if (players.length === 0 || players[idx]?.isHuman) return;

    aiTimer.current = setTimeout(() => {
      const top = discard[discard.length - 1];
      const bot = players[idx];
      const playable = bot.hand.filter((c) => canPlay(c, top, activeColor));
      if (playable.length > 0) {
        // prefer action cards, then numbers, keep wilds for later
        const priority = (c: UnoCard) =>
          c.color !== 'wild' && ['skip', 'reverse', 'draw2'].includes(c.value) ? 0
          : c.color !== 'wild' ? 1
          : c.value === 'wild' ? 2 : 3;
        const sorted = [...playable].sort((a, b) => priority(a) - priority(b));
        const pick = sorted[0];
        let chosenColor: UnoColor | undefined;
        if (pick.color === 'wild') {
          const counts: Record<UnoColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
          for (const c of bot.hand) if (c.color !== 'wild') counts[c.color]++;
          chosenColor = COLORS.reduce((a, b) => (counts[a] >= counts[b] ? a : b));
        }
        playCard(idx, pick, chosenColor);
      } else {
        drawCards(idx, 1, drawPile);
        addLog(`${bot.name} drew a card`);
        setTimeout(() => nextTurn(), 500);
      }
    }, 900);
    return () => { if (aiTimer.current) clearTimeout(aiTimer.current); };
  }, [current, phase, handsVersion, players, discard, activeColor, playCard, drawCards, nextTurn, addLog]);

  const humanPlay = (c: UnoCard) => {
    if (phase !== 'playing' || current !== 0 || chooseColor) return;
    const top = discard[discard.length - 1];
    if (!canPlay(c, top, activeColor)) return;
    if (c.color === 'wild') {
      setChooseColor(true);
      setPendingWild(c);
      return;
    }
    playCard(0, c);
  };

  const [pendingWild, setPendingWild] = useState<UnoCard | null>(null);

  const pickWildColor = (color: UnoColor) => {
    if (!pendingWild) return;
    setChooseColor(false);
    playCard(0, pendingWild, color);
    setPendingWild(null);
  };

  if (phase === 'menu') {
    return (
      <div className="p-8 text-center">
        <div className="text-6xl mb-4">🎴</div>
        <h3 className="font-display text-2xl font-bold text-white mb-2">Uno vs 3 Bots</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
          Match the top card by color or number. Skips, Reverses, Draw 2s, Wilds and Wild Draw 4s included.
          First to empty their hand wins <span className="text-neon-amber font-bold">+{WIN_FP} FP</span>.
        </p>
        <button onClick={startGame} className="btn-neon !px-8 !py-3 text-base">Deal Me In</button>
      </div>
    );
  }

  const top = discard[discard.length - 1];
  const myTurn = current === 0 && phase === 'playing';

  return (
    <div className="p-4 md:p-6 select-none">
      {/* opponents */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {players.slice(1).map((p, i) => {
          const idx = i + 1;
          const activeTurn = current === idx && phase === 'playing';
          return (
            <div key={p.name} className={`panel p-2.5 text-center transition-all ${activeTurn ? 'border-neon-amber/60 shadow-neon-amber' : ''}`}>
              <div className="text-lg">{BOT_META[i].avatar}</div>
              <div className="text-[11px] font-bold truncate" style={{ color: BOT_META[i].color }}>{p.name}</div>
              <div className="text-[10px] text-slate-500">{p.hand.length} cards</div>
            </div>
          );
        })}
      </div>

      {/* table center */}
      <div className="panel p-4 mb-4 flex items-center justify-center gap-6 bg-gradient-to-b from-ink-800/60 to-ink-900">
        {/* draw pile */}
        <div className="text-center">
          <div className={`playing-card border-2 ${cardBack.css} mx-auto`} />
          <div className="text-[10px] text-slate-500 mt-1">{drawPile.length} left</div>
        </div>
        {/* top card */}
        <div className="text-center">
          <UnoCardView card={top} />
          <div className="text-[10px] text-slate-500 mt-1">
            {top.color === 'wild' ? `Color: ${activeColor}` : ''}
          </div>
        </div>
        {/* direction */}
        <div className="text-center text-2xl text-slate-500" title="Direction">
          {direction === 1 ? '↻' : '↺'}
        </div>
      </div>

      {/* color picker */}
      {chooseColor && (
        <div className="panel p-4 mb-4">
          <p className="text-xs font-bold text-slate-300 mb-2 text-center">Choose a color for your Wild</p>
          <div className="flex justify-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => pickWildColor(c)}
                className="w-12 h-12 rounded-xl border-2 transition-transform hover:scale-110"
                style={{ backgroundColor: COLOR_HEX[c], borderColor: 'rgba(255,255,255,0.2)' }}
                title={c}
              />
            ))}
          </div>
        </div>
      )}

      {/* status bar */}
      <div className="flex items-center gap-3 mb-3">
        <div className={`text-xs font-bold ${myTurn ? 'text-neon-green' : 'text-slate-500'}`}>
          {phase === 'over' ? (winner === profile.name ? '🏆 You win!' : `${winner} wins — better luck next time`) : myTurn ? 'Your turn' : `${players[current]?.name}'s turn…`}
        </div>
        <div className="ml-auto flex gap-2">
          {phase === 'playing' && myTurn && (
            <button onClick={humanDraw} className="btn-cyan !py-1.5 !px-3 text-xs">
              Draw
            </button>
          )}
          <button onClick={startGame} className="btn-neon !py-1.5 !px-3 text-xs">
            <RotateCcw size={12} /> New Game
          </button>
        </div>
      </div>

      {/* hand */}
      <div className="flex flex-wrap gap-2 justify-center min-h-[108px] items-end pb-2">
        {players[0]?.hand.map((c) => {
          const playable = myTurn && canPlay(c, top, activeColor);
          return (
            <button
              key={c.id}
              onClick={() => humanPlay(c)}
              disabled={!playable}
              className={`transition-all duration-150 ${playable ? 'hover:-translate-y-2 cursor-pointer' : 'opacity-45 cursor-default'}`}
            >
              <UnoCardView card={c} />
            </button>
          );
        })}
      </div>

      {/* log */}
      <div className="mt-4 panel p-3 h-24 overflow-y-auto text-[11px] text-slate-400 space-y-0.5">
        {log.map((l, i) => <div key={i} className={i === 0 ? 'text-slate-200 font-semibold' : ''}>{l}</div>)}
      </div>

      {phase === 'over' && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4" onClick={startGame}>
          <div className="panel p-8 text-center max-w-xs" onClick={(e) => e.stopPropagation()}>
            <Trophy size={40} className={winner === profile.name ? 'text-neon-amber mx-auto' : 'text-slate-500 mx-auto'} />
            <h3 className="font-display text-xl font-bold text-white mt-3 mb-1">
              {winner === profile.name ? 'You win!' : `${winner} wins`}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              {winner === profile.name ? `+${WIN_FP} FP added to your balance` : `+${PARTICIPATION_FP} FP for playing`}
            </p>
            <button onClick={startGame} className="btn-neon w-full justify-center">Play Again</button>
          </div>
        </div>
      )}
    </div>
  );
}

function UnoCardView({ card }: { card: UnoCard }) {
  const hex = COLOR_HEX[card.color];
  const isWild = card.color === 'wild';
  const label = cardLabel(card);
  return (
    <div
      className="playing-card !w-16 !h-[92px] relative justify-center items-center text-center border-2 border-white/70"
      style={{
        background: isWild
          ? 'conic-gradient(#ff4d6a, #ffb545, #22ff9c, #33e1ff, #ff4d6a)'
          : `linear-gradient(135deg, ${hex}, ${hex}cc)`,
        color: card.color === 'green' || card.color === 'yellow' ? '#0a0e1a' : '#fff',
      }}
    >
      <span className="font-display font-bold text-sm leading-tight px-1 drop-shadow">{label}</span>
      {card.color !== 'wild' && card.value !== 'skip' && card.value !== 'reverse' && card.value !== 'draw2' && (
        <span className="text-3xl font-bold absolute opacity-25">{card.value}</span>
      )}
    </div>
  );
}
