import type { RankDef } from '@/store/types';

export function AvatarIcon({ avatar, size = 'md' }: { avatar: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'sm' ? 'w-7 h-7 text-base' : size === 'lg' ? 'w-12 h-12 text-2xl' : 'w-9 h-9 text-lg';
  return (
    <span className={`${cls} inline-flex items-center justify-center rounded-full bg-ink-700 border border-ink-600 shrink-0`}>
      {avatar}
    </span>
  );
}

export function RankBadge({ rank }: { rank: RankDef | null }) {
  if (!rank) return null;
  return (
    <span
      className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap"
      style={{ color: rank.color, borderColor: `${rank.color}55`, backgroundColor: `${rank.color}18` }}
    >
      {rank.icon} {rank.name}
    </span>
  );
}

export function TitleBadge({ title }: { title: string | null }) {
  if (!title) return null;
  return (
    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-neon-amber/15 text-neon-amber border border-neon-amber/30 whitespace-nowrap">
      {title}
    </span>
  );
}

export function UserName({ name, color }: { name: string; color: string }) {
  return <span className="font-semibold" style={{ color }}>{name}</span>;
}
