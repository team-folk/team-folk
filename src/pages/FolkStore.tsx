import { useState } from 'react';
import { Check, ShoppingBag, Sparkles } from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import { AVATARS, CARD_BACKS, STORE_ITEMS, USERNAME_COLORS } from '@/store/types';
import type { StoreItem } from '@/store/types';

const KIND_TABS: Array<{ id: StoreItem['kind'] | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'avatar', label: 'Avatars' },
  { id: 'color', label: 'Name Colors' },
  { id: 'title', label: 'Titles' },
  { id: 'cardback', label: 'Card Backs' },
];

function ItemPreview({ item }: { item: StoreItem }) {
  if (item.kind === 'avatar') return <span className="text-3xl">{AVATARS[item.value as keyof typeof AVATARS]}</span>;
  if (item.kind === 'color') return <span className="font-display font-bold text-lg" style={{ color: USERNAME_COLORS[item.value] }}>Aa</span>;
  if (item.kind === 'title') return <span className="px-2 py-1 rounded-md text-xs font-bold bg-neon-amber/15 text-neon-amber border border-neon-amber/30">{item.value}</span>;
  const back = CARD_BACKS.find((c) => c.id === item.value);
  return <div className={`w-12 h-16 rounded-lg border-2 ${back?.css ?? ''}`} />;
}

export default function FolkStore() {
  const { currentMember, buyItem, equip } = useStore();
  const [kind, setKind] = useState<StoreItem['kind'] | 'all'>('all');
  const [toast, setToast] = useState<string | null>(null);

  if (!currentMember) {
    return (
      <div className="panel p-8 text-center">
        <p className="text-sm text-slate-400">Log in as a member to browse the Folk Store.</p>
      </div>
    );
  }
  const profile = currentMember;

  const items = STORE_ITEMS.filter((i) => kind === 'all' || i.kind === kind);

  const handleBuy = (item: StoreItem) => {
    if (buyItem(item.id)) {
      equip(item.id);
      setToast(`Unlocked & equipped: ${item.name}`);
      setTimeout(() => setToast(null), 2200);
    }
  };

  const isEquipped = (item: StoreItem) => {
    if (item.kind === 'avatar') return profile.avatar === item.value;
    if (item.kind === 'color') return profile.color === USERNAME_COLORS[item.value];
    if (item.kind === 'title') return profile.title === item.value;
    if (item.kind === 'cardback') return profile.cardback === item.value;
    return false;
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingBag size={22} className="text-neon-cyan" /> Folk Store
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Spend Folk Dollars on avatars, colors, titles and card backs</p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-ink-800 border border-ink-600 flex items-center gap-2">
          <span className="text-neon-green font-bold">$</span>
          <span className="text-lg font-bold text-neon-green tabular-nums">{profile.fd.toLocaleString()}</span>
          <span className="text-[10px] text-slate-500 font-semibold">FD</span>
        </div>
      </div>

      {/* kind tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {KIND_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setKind(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              kind === t.id ? 'bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/40' : 'bg-ink-800 text-slate-400 border border-ink-600 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const owned = profile.ownedItems.includes(item.id);
          const equipped = isEquipped(item);
          return (
            <div key={item.id} className={`panel p-4 flex flex-col items-center text-center gap-2 ${equipped ? 'border-neon-green/50' : ''}`}>
              <div className="h-14 flex items-center justify-center"><ItemPreview item={item} /></div>
              <div>
                <div className="text-sm font-bold text-white">{item.name}</div>
                <div className="text-[10px] text-slate-500">{item.desc}</div>
              </div>
              {owned ? (
                equipped ? (
                  <span className="btn-neon w-full justify-center pointer-events-none !text-xs"><Check size={13} /> Equipped</span>
                ) : (
                  <button onClick={() => equip(item.id)} className="btn-cyan w-full justify-center !text-xs">Equip</button>
                )
              ) : (
                <button
                  onClick={() => handleBuy(item)}
                  disabled={profile.fd < item.price}
                  className="btn-amber w-full justify-center !text-xs"
                >
                  $ {item.price} FD
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <Sparkles size={12} className="text-neon-amber" /> Earn FD from the daily bonus. Equipped gear shows on the leaderboard and in chat.
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-neon-green text-ink-950 text-sm font-bold shadow-card animate-float-slow">
          {toast}
        </div>
      )}
    </div>
  );
}
