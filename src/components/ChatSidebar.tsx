import { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import { AvatarIcon, RankBadge, TitleBadge, UserName } from '@/components/ui';

export function ChatLog({ compact = false }: { compact?: boolean }) {
  const { chat, members, ranks } = useStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat.length]);

  return (
    <div className={`flex-1 overflow-y-auto px-3 ${compact ? 'py-2 space-y-2' : 'py-3 space-y-3'}`}>
      {chat.map((m) => {
        const sender = members.find((x) => x.id === m.memberId);
        const rank = ranks.find((r) => r.id === sender?.rankId) ?? null;
        return (
          <div key={m.id} className="flex gap-2">
            <AvatarIcon avatar={sender?.avatar ?? '🦊'} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <UserName name={sender?.username ?? m.username} color={sender?.color ?? '#e2e8f0'} />
                <RankBadge rank={rank} />
                <TitleBadge title={sender?.title ?? null} />
                <span className="text-[10px] text-slate-600 tabular-nums">
                  {new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className={`text-slate-300 leading-snug break-words ${compact ? 'text-xs' : 'text-sm'}`}>{m.text}</p>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

export function ChatInput() {
  const { sendChat } = useStore();
  const [text, setText] = useState('');

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    sendChat(t.slice(0, 240));
    setText('');
  };

  return (
    <div className="p-3 border-t border-ink-700 flex gap-2 bg-ink-900/60">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
        placeholder="Say something…"
        maxLength={240}
        className="input-dark flex-1 !py-2"
      />
      <button onClick={submit} disabled={!text.trim()} className="btn-neon !px-3">
        <Send size={15} />
      </button>
    </div>
  );
}

export default function ChatSidebar({ open, onClose, hideOnMobile }: {
  open: boolean; onClose: () => void; hideOnMobile: boolean;
}) {
  const { chat } = useStore();
  if (!open) return null;

  return (
    <aside
      className={`w-[340px] shrink-0 border-l border-ink-700 bg-ink-900/70 backdrop-blur flex-col sticky top-16 h-[calc(100vh-4rem)] ${
        hideOnMobile ? 'hidden lg:flex' : 'hidden md:flex'
      }`}
    >
      <div className="px-4 py-3 border-b border-ink-700 flex items-center gap-2">
        <MessageSquare size={15} className="text-neon-cyan" />
        <h3 className="font-display font-bold text-white text-sm">Team Folk Chat</h3>
        <span className="flex items-center gap-1 text-[10px] text-neon-green font-bold ml-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" /> LIVE · {chat.length} msgs
        </span>
        <button onClick={onClose} className="p-1 text-slate-500 hover:text-white lg:hidden" title="Collapse chat">
          ✕
        </button>
      </div>
      <ChatLog />
      <ChatInput />
    </aside>
  );
}
