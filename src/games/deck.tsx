export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

export class Deck {
  cards: Array<{ r: Rank; s: Suit }> = [];

  constructor(numDecks = 1) {
    for (let d = 0; d < numDecks; d++) {
      for (const s of SUITS) for (const r of RANKS) this.cards.push({ r, s });
    }
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw() {
    if (this.cards.length === 0) {
      const d = new Deck();
      d.shuffle();
      this.cards = d.cards;
    }
    return this.cards.pop()!;
  }
}

export function handValue(cards: Array<{ r: Rank }>): number {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.r === 'A') { aces++; total += 11; }
    else if (['J', 'Q', 'K'].includes(c.r)) total += 10;
    else total += Number(c.r);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

export function Card({ r, s }: { r: Rank; s: Suit }) {
  const red = s === 'H' || s === 'D';
  return (
    <div className={`playing-card bg-white border border-slate-300 ${red ? 'text-red-600' : 'text-slate-900'}`}>
      <span className="text-sm leading-none">{r}{SUIT_SYMBOL[s]}</span>
      <span className="text-2xl leading-none self-center font-bold">{SUIT_SYMBOL[s]}</span>
      <span className="text-sm leading-none self-end rotate-180">{r}{SUIT_SYMBOL[s]}</span>
    </div>
  );
}
