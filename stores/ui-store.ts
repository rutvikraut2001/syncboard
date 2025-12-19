'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Notification, ConnectionStatus } from '@/types';

export type Theme = 'dark' | 'light';

interface UIState {
  // Theme
  theme: Theme;

  // Panels
  isChatOpen: boolean;
  isActivityOpen: boolean;
  isShortcutsModalOpen: boolean;

  // Task Modal
  isTaskModalOpen: boolean;
  editingTaskId: string | null;
  isCreatingTask: boolean;

  // Connection
  connectionStatus: ConnectionStatus;

  // Notifications
  notifications: Notification[];

  // Actions - Theme
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  // Actions - Panels
  toggleChat: () => void;
  toggleActivity: () => void;
  openChat: () => void;
  closeChat: () => void;
  openActivity: () => void;
  closeActivity: () => void;
  openShortcutsModal: () => void;
  closeShortcutsModal: () => void;

  // Actions - Task Modal
  openTaskModal: (taskId?: string) => void;
  closeTaskModal: () => void;
  openCreateTaskModal: () => void;

  // Actions - Connection
  setConnectionStatus: (status: ConnectionStatus) => void;

  // Actions - Notifications
  addNotification: (notification: Notification) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
  // Initial state
  theme: 'dark' as Theme,
  isChatOpen: false,
  isActivityOpen: false,
  isShortcutsModalOpen: false,
  isTaskModalOpen: false,
  editingTaskId: null,
  isCreatingTask: false,
  connectionStatus: 'disconnected',
  notifications: [],

  // Theme actions
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({
      theme: state.theme === 'dark' ? 'light' : 'dark',
    })),

  // Panel actions
  toggleChat: () =>
    set((state) => ({
      isChatOpen: !state.isChatOpen,
      isActivityOpen: state.isChatOpen ? state.isActivityOpen : false,
    })),
  toggleActivity: () =>
    set((state) => ({
      isActivityOpen: !state.isActivityOpen,
      isChatOpen: state.isActivityOpen ? state.isChatOpen : false,
    })),
  openChat: () => set({ isChatOpen: true, isActivityOpen: false }),
  closeChat: () => set({ isChatOpen: false }),
  openActivity: () => set({ isActivityOpen: true, isChatOpen: false }),
  closeActivity: () => set({ isActivityOpen: false }),
  openShortcutsModal: () => set({ isShortcutsModalOpen: true }),
  closeShortcutsModal: () => set({ isShortcutsModalOpen: false }),

  // Task modal actions
  openTaskModal: (taskId) =>
    set({
      isTaskModalOpen: true,
      editingTaskId: taskId || null,
      isCreatingTask: !taskId,
    }),
  closeTaskModal: () =>
    set({
      isTaskModalOpen: false,
      editingTaskId: null,
      isCreatingTask: false,
    }),
  openCreateTaskModal: () =>
    set({
      isTaskModalOpen: true,
      editingTaskId: null,
      isCreatingTask: true,
    }),

  // Connection actions
  setConnectionStatus: (status) => set({ connectionStatus: status }),

  // Notification actions
  addNotification: (notification) =>
    set((state) => ({
      notifications: [...state.notifications, notification],
    })),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
  clearNotifications: () => set({ notifications: [] }),
    }),
    {
      name: 'nebula-ui-theme',
      partialize: (state) => ({ theme: state.theme }),
    }
  )
);
