'use client';

import { useEffect } from 'react';
import { useUIStore } from '@/stores/ui-store';
import { useBoardStore } from '@/stores/board-store';

export function useKeyboardShortcuts() {
  const {
    openCreateTaskModal,
    openShortcutsModal,
    closeTaskModal,
    closeChat,
    closeActivity,
    closeShortcutsModal,
    isTaskModalOpen,
    isChatOpen,
    isActivityOpen,
    isShortcutsModalOpen,
  } = useUIStore();

  const { setFilter, clearFilters } = useBoardStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        // Only handle Escape in inputs
        if (e.key === 'Escape') {
          (target as HTMLInputElement).blur();
        }
        return;
      }

      // Handle shortcuts
      switch (e.key.toLowerCase()) {
        case '/':
          // Search is handled in header component
          break;

        case '?':
          e.preventDefault();
          openShortcutsModal();
          break;

        case 'c':
          e.preventDefault();
          openCreateTaskModal();
          break;

        case 'm':
          e.preventDefault();
          setFilter('quickFilter', 'my-tasks');
          break;

        case 'o':
          e.preventDefault();
          setFilter('quickFilter', 'overdue');
          break;

        case 'x':
          e.preventDefault();
          clearFilters();
          break;

        case 'escape':
          e.preventDefault();
          if (isTaskModalOpen) {
            closeTaskModal();
          } else if (isShortcutsModalOpen) {
            closeShortcutsModal();
          } else if (isChatOpen) {
            closeChat();
          } else if (isActivityOpen) {
            closeActivity();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    openCreateTaskModal,
    openShortcutsModal,
    closeTaskModal,
    closeChat,
    closeActivity,
    closeShortcutsModal,
    isTaskModalOpen,
    isChatOpen,
    isActivityOpen,
    isShortcutsModalOpen,
    setFilter,
    clearFilters,
  ]);
}
