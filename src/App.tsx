import { useState } from 'react';
import { StoreProvider, useStore } from '@/store/StoreContext';
import Header from '@/components/Header';
import Gate from '@/pages/Gate';
import Games from '@/pages/Games';
import Leaderboard from '@/pages/Leaderboard';
import FolkStore from '@/pages/FolkStore';
import ChatPage from '@/pages/ChatPage';
import ManageRanks from '@/pages/ManageRanks';
import ChatSidebar from '@/components/ChatSidebar';
import type { Tab } from '@/tab';

function Shell() {
  const { session } = useStore();
  const [tab, setTab] = useState<Tab>('games');
  const [chatOpen, setChatOpen] = useState(true);

  if (session === 'gate') return <Gate />;

  const showChatSidebar = session === 'member';

  return (
    <div className="min-h-screen bg-ink-950 relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0" aria-hidden>
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-neon-green/5 blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full bg-neon-cyan/5 blur-3xl" />
      </div>

      <Header tab={tab} onTab={setTab} onToggleChat={() => setChatOpen((v) => !v)} chatOpen={chatOpen} />

      <div className="flex max-w-[1600px] mx-auto">
        <main className="flex-1 min-w-0 px-4 md:px-8 py-6">
          {tab === 'games' && <Games onNavigate={setTab} />}
          {tab === 'leaderboard' && <Leaderboard />}
          {tab === 'store' && <FolkStore />}
          {tab === 'chat' && <ChatPage />}
          {tab === 'manage' && <ManageRanks />}
        </main>
        {showChatSidebar && (
          <ChatSidebar open={chatOpen} onClose={() => setChatOpen(false)} hideOnMobile={tab === 'chat'} />
        )}
      </div>
    </div>
  );
}

export default function App() {  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

