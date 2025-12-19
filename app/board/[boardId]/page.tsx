'use client';

import { useEffect } from 'react';
import { Header } from '@/components/layout/header';
import { FilterBar } from '@/components/layout/filter-bar';
import { KanbanBoard } from '@/components/board/kanban-board';
import { ChatPanel } from '@/components/chat/chat-panel';
import { ActivityPanel } from '@/components/activity/activity-panel';
import { TaskModal } from '@/components/task/task-modal';
import { ShortcutsModal } from '@/components/shortcuts-modal';
import { CursorsContainer } from '@/components/presence/cursors-container';
import { ToastContainer } from '@/components/ui/toast';
import { useUIStore } from '@/stores/ui-store';
import { useSocket } from '@/hooks/use-socket';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';

export default function BoardPage() {
  const { connect, disconnect } = useSocket();
  const { notifications, removeNotification, isChatOpen, isActivityOpen, theme } =
    useUIStore();
  const isDark = theme === 'dark';

  // Connect to socket on mount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // Enable keyboard shortcuts
  useKeyboardShortcuts();

  const pageStyle = isDark
    ? { backgroundColor: '#0a0a0f' }
    : { backgroundColor: '#f8fafc' };

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={pageStyle}>
      <Header />
      <FilterBar />

      <div className="flex-1 flex overflow-hidden">
        {/* Main Board Area */}
        <div className="flex-1 overflow-hidden">
          <KanbanBoard />
        </div>

        {/* Side Panels */}
        {isChatOpen && <ChatPanel />}
        {isActivityOpen && <ActivityPanel />}
      </div>

      {/* Modals */}
      <TaskModal />
      <ShortcutsModal />

      {/* Remote Cursors */}
      <CursorsContainer />

      {/* Notifications */}
      <ToastContainer toasts={notifications} onClose={removeNotification} />
    </div>
  );
}
