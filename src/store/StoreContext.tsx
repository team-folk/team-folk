import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppData, ChatMessage, Member, MemberView, RankDef } from './types';
import { AVATARS, RANK_COLORS, RANK_ICONS, STORE_ITEMS, USERNAME_COLORS } from './types';
import { ADMIN_ID, loadState, newMember, saveState } from './persistence';

const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

interface Store {
  // session
  session: 'gate' | 'member' | 'admin';
  currentMember: Member | null;
  loginMember: (username: string, password: string) => boolean;
  loginAdmin: (pin: string) => boolean;
  logout: () => void;

  // data
  members: Member[];
  ranks: RankDef[];
  chat: ChatMessage[];
  adminPin: string;

  // active profile actions (member session)
  addFp: (n: number) => void;
  addFd: (n: number) => void;
  recordWin: (gameId: string) => void;
  buyItem: (itemId: string) => boolean;
  equip: (itemId: string) => void;
  claimDaily: () => boolean;
  dailyRemaining: number;
  sendChat: (text: string) => void;
  leaderboard: MemberView[];

  // admin actions
  adminAddMember: (username: string, password: string, fp: number, fd: number, rankId: string | null) => boolean;
  adminRemoveMember: (id: string) => void;
  adminSwitchTo: (id: string) => void;
  adminAdjust: (id: string, fpDelta: number, fdDelta: number) => void;
  adminSetPassword: (id: string, password: string) => void;
  adminRenameMember: (id: string, username: string) => void;

  rankCreate: (name: string, color: string, icon: string) => void;
  rankRename: (id: string, name: string) => void;
  rankStyle: (id: string, color: string, icon: string) => void;
  rankMove: (id: string, dir: -1 | 1) => void;
  rankDelete: (id: string) => void;
  rankAssign: (memberId: string, rankId: string | null) => void;

  setAdminPin: (pin: string) => void;
  clearChat: () => void;
}

const StoreCtx = createContext<Store | null>(null);

function view(m: Member, ranks: RankDef[]): MemberView {
  return {
    id: m.id,
    username: m.username,
    avatar: AVATARS[m.avatar] ?? '🦊',
    color: m.color,
    rank: ranks.find((r) => r.id === m.rankId) ?? null,
    title: m.title,
    gamesWon: m.gamesWon,
    fp: m.fp,
    fd: m.fd,
    isAdmin: m.id === ADMIN_ID,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadState);
  const [session, setSession] = useState<'gate' | 'member' | 'admin'>(() => {
    const saved = sessionStorage.getItem('teamfolk.session');
    return saved === 'member' || saved === 'admin' ? saved : 'gate';
  });
  const [currentId, setCurrentId] = useState<string | null>(() => sessionStorage.getItem('teamfolk.memberId'));
  const [dailyRemaining, setDailyRemaining] = useState(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    saveState(data);
  }, [data]);

  useEffect(() => {
    if (session === 'gate') {
      sessionStorage.removeItem('teamfolk.session');
      sessionStorage.removeItem('teamfolk.memberId');
    } else {
      sessionStorage.setItem('teamfolk.session', session);
      if (currentId) sessionStorage.setItem('teamfolk.memberId', currentId);
    }
  }, [session, currentId]);

  const currentMember = useMemo(
    () => data.members.find((m) => m.id === currentId) ?? null,
    [data.members, currentId]
  );

  // daily bonus ticker (member sessions only)
  useEffect(() => {
    if (session !== 'member' || !currentMember) return;
    const tick = () => {
      const elapsed = Date.now() - currentMember.dailyBonusAt;
      setDailyRemaining(Math.max(0, DAILY_COOLDOWN_MS - elapsed));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [session, currentMember?.id, currentMember?.dailyBonusAt]);

  const mutateMember = useCallback((id: string, fn: (m: Member) => Member) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? fn(m) : m)),
    }));
  }, []);

  // ---------- session ----------
  const loginMember = useCallback((username: string, password: string) => {
    const d = dataRef.current;
    const m = d.members.find((x) => x.username.toLowerCase() === username.trim().toLowerCase());
    if (!m || m.id === ADMIN_ID) return false;
    if (m.password !== password) return false;
    setCurrentId(m.id);
    setSession('member');
    return true;
  }, []);

  const loginAdmin = useCallback((pin: string) => {
    if (pin !== dataRef.current.adminPin) return false;
    setCurrentId(ADMIN_ID);
    setSession('admin');
    return true;
  }, []);

  const logout = useCallback(() => {
    setSession('gate');
    setCurrentId(null);
  }, []);

  // ---------- member actions ----------
  const claimDaily = useCallback(() => {
    const m = dataRef.current.members.find((x) => x.id === currentId);
    if (!m || Date.now() - m.dailyBonusAt < DAILY_COOLDOWN_MS) return false;
    mutateMember(m.id, (mm) => ({ ...mm, fp: mm.fp + 250, fd: mm.fd + 50, dailyBonusAt: Date.now() }));
    return true;
  }, [currentId, mutateMember]);

  const addFp = useCallback((n: number) => {
    if (!currentId) return;
    mutateMember(currentId, (m) => ({ ...m, fp: m.fp + n }));
  }, [currentId, mutateMember]);

  const addFd = useCallback((n: number) => {
    if (!currentId) return;
    mutateMember(currentId, (m) => ({ ...m, fd: m.fd + n }));
  }, [currentId, mutateMember]);

  const recordWin = useCallback((gameId: string) => {
    if (!currentId) return;
    mutateMember(currentId, (m) => ({
      ...m,
      gamesWon: m.gamesWon + 1,
      gameStats: { ...m.gameStats, [gameId]: (m.gameStats[gameId] ?? 0) + 1 },
    }));
  }, [currentId, mutateMember]);

  const buyItem = useCallback((itemId: string) => {
    const m = dataRef.current.members.find((x) => x.id === currentId);
    const item = STORE_ITEMS.find((i) => i.id === itemId);
    if (!m || !item || m.ownedItems.includes(itemId) || m.fd < item.price) return false;
    mutateMember(m.id, (mm) => ({
      ...mm,
      fd: mm.fd - item.price,
      ownedItems: [...mm.ownedItems, itemId],
    }));
    return true;
  }, [currentId, mutateMember]);

  const equip = useCallback((itemId: string) => {
    const item = STORE_ITEMS.find((i) => i.id === itemId);
    if (!item || !currentId) return;
    mutateMember(currentId, (m) => {
      const nm = { ...m };
      if (item.kind === 'avatar') nm.avatar = item.value as Member['avatar'];
      if (item.kind === 'color') nm.color = USERNAME_COLORS[item.value] ?? item.value;
      if (item.kind === 'title') nm.title = item.value;
      if (item.kind === 'cardback') nm.cardback = item.value;
      return nm;
    });
  }, [currentId, mutateMember]);

  const sendChat = useCallback((text: string) => {
    const m = dataRef.current.members.find((x) => x.id === currentId);
    if (!m) return;
    const msg: ChatMessage = { id: `c-${Date.now()}`, memberId: m.id, username: m.username, text, time: Date.now() };
    setData((prev) => ({ ...prev, chat: [...prev.chat, msg].slice(-200) }));
  }, [currentId]);

  const clearChat = useCallback(() => {
    setData((prev) => ({ ...prev, chat: [] }));
  }, []);

  const leaderboard = useMemo<MemberView[]>(
    () => data.members.map((m) => view(m, data.ranks)).sort((a, b) => b.fp - a.fp),
    [data.members, data.ranks]
  );

  // ---------- admin: members ----------
  const adminAddMember = useCallback((username: string, password: string, fp: number, fd: number, rankId: string | null) => {
    const uname = username.trim();
    if (!uname) return false;
    const exists = dataRef.current.members.some((m) => m.username.toLowerCase() === uname.toLowerCase());
    if (exists) return false;
    const m = newMember(uname, password, Math.max(0, fp), Math.max(0, fd), rankId);
    setData((prev) => ({ ...prev, members: [...prev.members, m] }));
    return true;
  }, []);

  const adminRemoveMember = useCallback((id: string) => {
    if (id === ADMIN_ID) return;
    setData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
      chat: prev.chat.filter((c) => c.memberId !== id),
    }));
    if (dataRef.current.members.find((m) => m.id === id) && currentId === id) {
      setCurrentId(null);
      setSession('admin');
    }
  }, [currentId]);

  const adminSwitchTo = useCallback((id: string) => {
    setCurrentId(id);
    setSession('member');
  }, []);

  const adminAdjust = useCallback((id: string, fpDelta: number, fdDelta: number) => {
    mutateMember(id, (m) => ({
      ...m,
      fp: Math.max(0, m.fp + fpDelta),
      fd: Math.max(0, m.fd + fdDelta),
    }));
  }, [mutateMember]);

  const adminSetPassword = useCallback((id: string, password: string) => {
    mutateMember(id, (m) => ({ ...m, password }));
  }, [mutateMember]);

  const adminRenameMember = useCallback((id: string, username: string) => {
    const uname = username.trim();
    if (!uname) return;
    mutateMember(id, (m) => ({ ...m, username: uname.slice(0, 24) }));
  }, [mutateMember]);

  // ---------- admin: ranks ----------
  const rankCreate = useCallback((name: string, color: string, icon: string) => {
    const r: RankDef = {
      id: `rank-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().slice(0, 24) || 'New Rank',
      color: color || RANK_COLORS[0],
      icon: icon || RANK_ICONS[0],
    };
    setData((prev) => ({ ...prev, ranks: [...prev.ranks, r] }));
  }, []);

  const rankRename = useCallback((id: string, name: string) => {
    setData((prev) => ({
      ...prev,
      ranks: prev.ranks.map((r) => (r.id === id ? { ...r, name: name.trim().slice(0, 24) || r.name } : r)),
    }));
  }, []);

  const rankStyle = useCallback((id: string, color: string, icon: string) => {
    setData((prev) => ({
      ...prev,
      ranks: prev.ranks.map((r) => (r.id === id ? { ...r, color, icon } : r)),
    }));
  }, []);

  const rankMove = useCallback((id: string, dir: -1 | 1) => {
    setData((prev) => {
      const ranks = [...prev.ranks];
      const i = ranks.findIndex((r) => r.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ranks.length) return prev;
      [ranks[i], ranks[j]] = [ranks[j], ranks[i]];
      return { ...prev, ranks };
    });
  }, []);

  const rankDelete = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      ranks: prev.ranks.filter((r) => r.id !== id),
      members: prev.members.map((m) => (m.rankId === id ? { ...m, rankId: null } : m)),
    }));
  }, []);

  const rankAssign = useCallback((memberId: string, rankId: string | null) => {
    mutateMember(memberId, (m) => ({ ...m, rankId }));
  }, [mutateMember]);

  const setAdminPin = useCallback((pin: string) => {
    setData((prev) => ({ ...prev, adminPin: pin.replace(/\D/g, '').slice(0, 8) || '1234' }));
  }, []);

  const value: Store = {
    session,
    currentMember,
    loginMember, loginAdmin, logout,
    members: data.members,
    ranks: data.ranks,
    chat: data.chat,
    adminPin: data.adminPin,
    addFp, addFd, recordWin, buyItem, equip,
    claimDaily, dailyRemaining, sendChat, leaderboard,
    adminAddMember, adminRemoveMember, adminSwitchTo, adminAdjust, adminSetPassword, adminRenameMember,
    rankCreate, rankRename, rankStyle, rankMove, rankDelete, rankAssign,
    setAdminPin, clearChat,
  };

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

/** Games read this shape: the signed-in member with actions. Falls back to a
 * blank profile — games are only reachable after login anyway. */
export function useProfile() {
  const store = useStore();
  const m = store.currentMember;
  return {
    profile: m
      ? { name: m.username, fp: m.fp, fd: m.fd, cardback: m.cardback }
      : { name: 'Guest', fp: 0, fd: 0, cardback: 'classic' },
    addFp: store.addFp,
    addFd: store.addFd,
    recordWin: store.recordWin,
  };
}
