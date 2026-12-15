import { Users, Lock } from 'lucide-react';
import { useStore } from '@/store/StoreContext';
import { ChatLog, ChatInput } from '@/components/ChatSidebar';

export default function ChatPage() {
  const { chat, session } = useStore();

  return (
    <div className="max-w-2xl mx-auto panel flex flex-col h-[calc(100vh-9rem)] sticky top-20">
      <div className="px-4 py-3 border-b border-ink-700 flex items-center gap-2">
        <Users size={15} className="text-neon-cyan" />
        <h1 className="font-display font-bold text-white">Members Chat</h1>
        <span className="flex items-center gap-1 text-[10px] text-neon-green font-bold ml-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" /> LIVE · {chat.length} msgs
        </span>
      </div>
      {chat.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <Lock size={28} className="text-slate-600 mb-3" />
          <p className="text-sm font-bold text-white">Private room — no messages yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Only added members can see and post here. Be the first to say hello.
          </p>
        </div>
      ) : (
        <ChatLog />
      )}
      {session === 'member' && <ChatInput />}
    </div>
  );
}
