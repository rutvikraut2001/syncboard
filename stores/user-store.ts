'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserState {
  username: string | null;
  boardId: string | null;
  isLoggedIn: boolean;

  // Actions
  login: (username: string, boardId: string) => void;
  logout: () => void;
  setBoardId: (boardId: string) => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      username: null,
      boardId: null,
      isLoggedIn: false,

      login: (username, boardId) =>
        set({
          username,
          boardId,
          isLoggedIn: true,
        }),

      logout: () =>
        set({
          username: null,
          boardId: null,
          isLoggedIn: false,
        }),

      setBoardId: (boardId) => set({ boardId }),
    }),
    {
      name: 'nebula-user-storage',
    }
  )
);
