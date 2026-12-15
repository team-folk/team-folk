export type Avatar = 'fox' | 'wolf' | 'dragon' | 'ghost' | 'robot' | 'alien' | 'ninja' | 'skull' | 'crown' | 'bolt' | 'star' | 'gem';

export interface RankDef {
  id: string;
  name: string;
  color: string; // hex badge color
  icon: string; // emoji
}

export interface Member {
  id: string;
  username: string;
  password: string;
  fp: number;
  fd: number;
  gamesWon: number;
  avatar: Avatar;
  color: string;
  title: string | null; // store-bought title
  rankId: string | null; // admin-assigned custom rank
  cardback: string;
  ownedItems: string[];
  dailyBonusAt: number;
  createdAt: number;
  gameStats: Record<string, number>;
}

export interface ChatMessage {
  id: string;
  memberId: string;
  username: string; // snapshot for safety if member removed
  text: string;
  time: number;
}

export interface AppData {
  members: Member[];
  ranks: RankDef[];
  chat: ChatMessage[];
  adminPin: string;
}

export interface StoreItem {
  id: string;
  name: string;
  kind: 'avatar' | 'color' | 'title' | 'cardback';
  price: number;
  desc: string;
  value: string; // avatar id, css color, title text, or cardback id
}

export interface MemberView {
  id: string;
  username: string;
  avatar: string; // emoji
  color: string;
  rank: RankDef | null;
  title: string | null;
  gamesWon: number;
  fp: number;
  fd: number;
  isAdmin: boolean;
}

// ---------- catalog ----------

export const AVATARS: Record<Avatar, string> = {
  fox: '🦊', wolf: '🐺', dragon: '🐲', ghost: '👻', robot: '🤖', alien: '👽',
  ninja: '🥷', skull: '💀', crown: '👑', bolt: '⚡', star: '⭐', gem: '💎',
};

export const DEFAULT_AVATAR: Avatar = 'fox';

export const RANK_ICONS = ['🛡️', '⭐', '⚡', '🔥', '💎', '👑', '🎮', '🕹️', '🥇', '🌙', '☄️', '🐺'];

export const RANK_COLORS = ['#22ff9c', '#33e1ff', '#ffb545', '#ff4d6a', '#ff5ca8', '#a3e635', '#e2e8f0'];

export const CARD_BACKS = [
  { id: 'classic', name: 'Classic Ink', css: 'bg-ink-700 border-ink-600' },
  { id: 'ember', name: 'Ember', css: 'bg-gradient-to-br from-orange-900 to-neon-red border-neon-red/50' },
  { id: 'frost', name: 'Frostbite', css: 'bg-gradient-to-br from-cyan-900 to-neon-cyan border-neon-cyan/50' },
  { id: 'volt', name: 'Voltage', css: 'bg-gradient-to-br from-emerald-900 to-neon-green border-neon-green/50' },
  { id: 'royal', name: 'Royal Violet', css: 'bg-gradient-to-br from-purple-900 to-fuchsia-400 border-fuchsia-400/50' },
];

export const USERNAME_COLORS: Record<string, string> = {
  'slate-200': '#e2e8f0',
  'neon-green': '#22ff9c',
  'neon-cyan': '#33e1ff',
  'neon-amber': '#ffb545',
  'neon-red': '#ff4d6a',
  'neon-pink': '#ff5ca8',
  'lime': '#a3e635',
};

export const STORE_ITEMS: StoreItem[] = [
  // avatars
  { id: 'av-wolf', name: 'Wolf', kind: 'avatar', price: 150, desc: 'Lone wolf avatar', value: 'wolf' },
  { id: 'av-dragon', name: 'Dragon', kind: 'avatar', price: 300, desc: 'Legendary dragon avatar', value: 'dragon' },
  { id: 'av-ghost', name: 'Ghost', kind: 'avatar', price: 100, desc: 'Spooky ghost avatar', value: 'ghost' },
  { id: 'av-robot', name: 'Robot', kind: 'avatar', price: 120, desc: 'Futuristic robot avatar', value: 'robot' },
  { id: 'av-alien', name: 'Alien', kind: 'avatar', price: 150, desc: 'Out-of-this-world avatar', value: 'alien' },
  { id: 'av-ninja', name: 'Ninja', kind: 'avatar', price: 200, desc: 'Silent but deadly', value: 'ninja' },
  { id: 'av-skull', name: 'Skull', kind: 'avatar', price: 250, desc: 'Fearless avatar', value: 'skull' },
  { id: 'av-crown', name: 'Crowned', kind: 'avatar', price: 400, desc: 'Royalty only', value: 'crown' },
  { id: 'av-gem', name: 'Gem', kind: 'avatar', price: 500, desc: 'Pure flex', value: 'gem' },
  // colors
  { id: 'col-green', name: 'Toxic Green', kind: 'color', price: 80, desc: 'Neon username color', value: 'neon-green' },
  { id: 'col-cyan', name: 'Ice Cyan', kind: 'color', price: 80, desc: 'Neon username color', value: 'neon-cyan' },
  { id: 'col-amber', name: 'Gold Amber', kind: 'color', price: 120, desc: 'Neon username color', value: 'neon-amber' },
  { id: 'col-red', name: 'Blood Red', kind: 'color', price: 120, desc: 'Neon username color', value: 'neon-red' },
  { id: 'col-pink', name: 'Hot Pink', kind: 'color', price: 120, desc: 'Neon username color', value: 'neon-pink' },
  { id: 'col-lime', name: 'Slime Lime', kind: 'color', price: 100, desc: 'Neon username color', value: 'lime' },
  // titles
  { id: 'ti-legend', name: 'Folk Legend', kind: 'title', price: 500, desc: 'The highest honor', value: 'Folk Legend' },
  { id: 'ti-cardshark', name: 'Card Shark', kind: 'title', price: 300, desc: 'Master of the deck', value: 'Card Shark' },
  { id: 'ti-tactician', name: 'Tactician', kind: 'title', price: 250, desc: 'Always three moves ahead', value: 'Tactician' },
  { id: 'ti-grinder', name: 'Grinder', kind: 'title', price: 150, desc: 'Never stops playing', value: 'The Grinder' },
  { id: 'ti-slope', name: 'Slope Slayer', kind: 'title', price: 350, desc: 'Neon slopes fear you', value: 'Slope Slayer' },
  // card backs
  { id: 'cb-ember', name: 'Ember Back', kind: 'cardback', price: 180, desc: 'Uno/Blackjack card back', value: 'ember' },
  { id: 'cb-frost', name: 'Frostbite Back', kind: 'cardback', price: 180, desc: 'Uno/Blackjack card back', value: 'frost' },
  { id: 'cb-volt', name: 'Voltage Back', kind: 'cardback', price: 180, desc: 'Uno/Blackjack card back', value: 'volt' },
  { id: 'cb-royal', name: 'Royal Back', kind: 'cardback', price: 350, desc: 'Uno/Blackjack card back', value: 'royal' },
];
