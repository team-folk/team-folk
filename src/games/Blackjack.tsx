import { useEffect, useRef, useState } from 'react';
import { RotateCcw, User, Bot } from 'lucide-react';
import { useProfile } from '@/store/StoreContext';
import { CARD_BACKS } from '@/store/types';
import { Card, Deck, handValue, type Rank, type Suit } from './deck';

type Phase = 'betting' | 'player' | 'dealer' | 'done';

interface Hand { cards: Array<{ r: Rank; s: Suit }>; }

export default function Blackjack() {
  const { profile, addFp, recordWin } = useProfile();
  const [deck, setDeck] = useState<Deck>(() => new Deck());
  const [phase, setPhase] = useState<Phase>('betting');
  const [bet, setBet] = useState(50);
  const [player, setPlayer] = useState<Hand>({ cards: [] });
  const [dealer, setDealer] = useState<Hand>({ cards: [] });
  const [message, setMessage] = useState('');
  const cardBack = CARD_BACKS.find((c) => c.id === profile.cardback) ?? CARD_BACKS[0];
  const busy = useRef(false);

  const pv = handValue(player.cards);
  const dv = handValue(dealer.cards);

  function startRound() {
    if (bet < 10 || bet > profile.fp) return;
    const d = new Deck();
    d.shuffle();
    const pCards = [d.draw(), d.draw()];
    const dCards = [d.draw(), d.draw()];
    setDeck(d);
    setPlayer({ cards: pCards });
    setDealer({ cards: dCards });
    setMessage('');
    // deduct bet in FP
    spendFpBet(bet);
    // check naturals
    const pNat = handValue(pCards) === 21;
    const dNat = handValue(dCards) === 21;
    if (pNat || dNat) {
      setPhase('done');
      if (pNat && dNat) { settle('push'); setMessage('Both blackjack — push. Bet returned.'); }
      else if (pNat) { settle('blackjack'); setMessage('BLACKJACK! Paid 2.5x!'); }
      else { setMessage('Dealer blackjack. Bet lost.'); }
      return;
    }
    setPhase('player');
  }

  function spendFpBet(amount: number) {
    // spending FP: use addFp with negative
    addFp(-amount);
  }

  function settle(kind: 'win' | 'lose' | 'push' | 'blackjack' | 'double-lose' | 'double-win' | 'double-push') {
    if (kind === 'win') { addFp(bet * 2); recordWin('blackjack'); }
    if (kind === 'blackjack') { addFp(Math.floor(bet * 2.5)); recordWin('blackjack'); }
    if (kind === 'double-win') { addFp(bet * 4); recordWin('blackjack'); }
    if (kind === 'push') addFp(bet);
    if (kind === 'double-push') addFp(bet * 2);
  }

  function hit(double = false) {
    if (phase !== 'player' || busy.current) return;
    const card = deck.draw();
    const cards = [...player.cards, card];
    setPlayer({ cards });
    const v = handValue(cards);
    if (double) {
      addFp(-bet); // double the bet
      if (v > 21) { setPhase('done'); settle('double-lose'); setMessage(`Doubled down and busted with ${v}. Ouch.`); }
      else dealerTurn([...cards], bet * 2);
    } else if (v > 21) {
      setPhase('done');
      setMessage(`Bust with ${v}. Bet lost.`);
    }
  }

  function stand() {
    if (phase !== 'player') return;
    dealerTurn(player.cards, bet);
  }

  function dealerTurn(pCards: Array<{ r: Rank; s: Suit }>, totalBet: number) {
    setPhase('dealer');
    busy.current = true;
    const d = deck;
    const dCards = [...dealer.cards];
    const step = () => {
      const v = handValue(dCards);
      if (v < 17) {
        dCards.push(d.draw());
        setDealer({ cards: [...dCards] });
        setTimeout(step, 600);
      } else {
        busy.current = false;
        setPhase('done');
        const pv2 = handValue(pCards);
        const doubled = totalBet > bet;
        if (v > 21) {
          setMessage(`Dealer busts with ${v}! You win ${totalBet * 2} FP.`);
          settle(doubled ? 'double-win' : 'win');
        } else if (pv2 > v) {
          setMessage(`You win ${totalBet * 2} FP! (${pv2} vs ${v})`);
          settle(doubled ? 'double-win' : 'win');
        } else if (pv2 === v) {
          setMessage(`Push at ${v}. Bet returned.`);
          settle(doubled ? 'double-push' : 'push');
        } else {
          setMessage(`Dealer wins ${v} vs your ${pv2}.`);
        }
      }
    };
    setTimeout(step, 500);
  }

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'player') {
        if (e.key === 'h') hit();
        if (e.key === 's') stand();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function newRound() {
    setPhase('betting');
    setPlayer({ cards: [] });
    setDealer({ cards: [] });
    setMessage('');
  }

  const canDouble = phase === 'player' && player.cards.length === 2 && profile.fp >= bet;

  return (
    <div className="p-5 md:p-8">
      {/* felt */}
      <div className="rounded-2xl bg-gradient-to-b from-emerald-950/60 to-ink-900 border border-ink-600 p-5 md:p-8 min-h-[380px] flex flex-col">
        {/* dealer */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
          <Bot size={14} className="text-neon-red" /> DEALER {phase !== 'betting' && `· ${dealer.cards.length > 0 ? (phase === 'player' ? handValue([dealer.cards[0]]) : dv) : ''}`}
        </div>
        <div className="flex gap-2 min-h-[104px] mb-6">
          {dealer.cards.map((c, i) => (
            phase === 'player' && i === 1
              ? <div key={i} className={`playing-card border-2 ${cardBack.css}`} />
              : <Card key={i} r={c.r} s={c.s} />
          ))}
          {phase === 'betting' && <div className={`playing-card border-2 ${cardBack.css}`} />}
        </div>

        <div className="flex-1" />

        {/* player */}
        <div className="flex gap-2 min-h-[104px] mb-3">
          {player.cards.map((c, i) => <Card key={i} r={c.r} s={c.s} />)}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
          <User size={14} className="text-neon-green" /> YOU {player.cards.length > 0 && `· ${pv}`}
        </div>

        {/* message */}
        {message && (
          <div className={`text-sm font-bold text-center py-2 rounded-xl mb-4 ${
            message.includes('win') || message.includes('BLACKJACK') ? 'text-neon-green bg-neon-green/10' : 'text-neon-amber bg-neon-amber/10'
          }`}>
            {message}
          </div>
        )}

        {/* controls */}
        {phase === 'betting' ? (
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bet (Folk Points)</label>
              <input
                type="number"
                min={10}
                max={profile.fp}
                step={10}
                value={bet}
                onChange={(e) => setBet(Math.max(10, Math.min(profile.fp || 10, Number(e.target.value) || 10)))}
                className="input-dark w-32"
              />
            </div>
            <div className="flex gap-1">
              {[50, 100, 250].map((q) => (
                <button key={q} onClick={() => setBet(q)} disabled={profile.fp < q} className="px-2.5 py-2 rounded-lg text-xs font-bold bg-ink-700 border border-ink-600 text-slate-300 hover:text-white disabled:opacity-30">
                  {q}
                </button>
              ))}
            </div>
            <button onClick={startRound} disabled={profile.fp < 10} className="btn-neon ml-auto">
              Deal <span className="opacity-60">({bet} FP)</span>
            </button>
          </div>
        ) : phase === 'player' ? (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => hit()} className="btn-neon">Hit <span className="opacity-50">(H)</span></button>
            <button onClick={stand} className="btn-cyan">Stand <span className="opacity-50">(S)</span></button>
            <button onClick={() => hit(true)} disabled={!canDouble} className="btn-amber">Double Down</button>
          </div>
        ) : (
          <button onClick={newRound} className="btn-neon mx-auto flex items-center gap-2">
            <RotateCcw size={14} /> New Round
          </button>
        )}
      </div>

      <div className="mt-4 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
        <span>Dealer stands on 17</span>
        <span>Blackjack pays 2.5x bet</span>
        <span>Win pays 2x bet</span>
        <span>Balance: <span className="text-neon-amber font-bold">{profile.fp.toLocaleString()} FP</span></span>
      </div>
    </div>
  );
}
