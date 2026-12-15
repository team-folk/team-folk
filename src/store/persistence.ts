import type { AppData, Member, RankDef } from './types';
import { DEFAULT_AVATAR } from './types';

const KEY = 'teamfolk.save.v2';
export const ADMIN_ID = 'admin';
export const DEFAULT_ADMIN_PIN = '1234';

export function defaultState(): AppData {
  const now = Date.now();
  const admin: Member = {
    id: ADMIN_ID,
    username: 'Admin',
    password: '',
    fp: 0,
    fd: 0,
    gamesWon: 0,
    avatar: 'crown',
    color: '#ffb545',
    title: 'Administrator',
    rankId: null,
    cardback: 'classic',
    ownedItems: [],
    dailyBonusAt: 0,
    createdAt: now,
    gameStats: {},
  };
  const starterRank: RankDef = {
    id: 'rank-member',
    name: 'Member',
    color: '#33e1ff',
    icon: '🛡️',
  };
  return {
    members: [admin],
    ranks: [starterRank],
    chat: [],
    adminPin: DEFAULT_ADMIN_PIN,
  };
}

export function loadState(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && Array.isArray(parsed.members)) {
        parsed.members.forEach((m) => {
          m.gameStats ??= {};
          m.ownedItems ??= [];
          m.password ??= '';
        });
        parsed.ranks ??= [];
        parsed.chat ??= [];
        parsed.adminPin ??= DEFAULT_ADMIN_PIN;
        if (!parsed.members.some((m) => m.id === ADMIN_ID)) {
          const d = defaultState();
          parsed.members.unshift(d.members[0]);
        }
        return parsed;
      }
    }
  } catch {
    // corrupted save falls through to defaults
  }
  const fresh = defaultState();
  saveState(fresh);
  return fresh;
}

export function saveState(s: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage full or unavailable; ignore
  }
}

export function newMember(username: string, password: string, fp: number, fd: number, rankId: string | null): Member {
  return {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username,
    password,
    fp,
    fd,
    gamesWon: 0,
    avatar: DEFAULT_AVATAR,
    color: '#e2e8f0',
    title: null,
    rankId,
    cardback: 'classic',
    ownedItems: [],
    dailyBonusAt: 0,
    createdAt: Date.now(),
    gameStats: {},
  };
}
