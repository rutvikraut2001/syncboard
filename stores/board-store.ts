'use client';

import { create } from 'zustand';
import {
  Task,
  Column,
  User,
  CursorPosition,
  TypingContext,
  FocusInfo,
  Activity,
  ChatMessage,
  Filters,
} from '@/types';
import { COLUMNS } from '@/lib/constants';

interface BoardState {
  // Board data
  tasks: Task[];
  columns: Column[];
  activity: Activity[];
  sprints: string[];

  // Online users
  onlineUsers: User[];

  // Presence
  remoteCursors: Map<string, CursorPosition>;
  typingUsers: Map<string, TypingContext>;
  focusedTasks: Map<string, FocusInfo>;

  // Chat
  chatMessages: ChatMessage[];
  unreadMessages: number;

  // Filters
  filters: Filters;

  // Current task being viewed
  currentTaskId: string | null;

  // Actions - Board
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (taskId: string) => void;
  setColumns: (columns: Column[]) => void;

  // Actions - Activity
  addActivity: (activity: Activity) => void;
  setActivity: (activity: Activity[]) => void;

  // Actions - Users
  setOnlineUsers: (users: User[]) => void;
  addUser: (user: User) => void;
  removeUser: (userId: string) => void;

  // Actions - Cursors
  updateCursor: (socketId: string, cursor: CursorPosition) => void;
  removeCursor: (socketId: string) => void;
  clearCursors: () => void;

  // Actions - Typing
  setTypingUser: (userId: string, context: TypingContext) => void;
  removeTypingUser: (userId: string) => void;

  // Actions - Focus
  setFocusedTask: (taskId: string, info: FocusInfo) => void;
  removeFocusedTask: (taskId: string, userId: string) => void;

  // Actions - Chat
  addChatMessage: (message: ChatMessage) => void;
  setChatMessages: (messages: ChatMessage[]) => void;
  incrementUnread: () => void;
  clearUnread: () => void;

  // Actions - Filters
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  clearFilters: () => void;

  // Actions - Current Task
  setCurrentTaskId: (taskId: string | null) => void;

  // Actions - Reset
  reset: () => void;
}

const initialFilters: Filters = {
  type: 'all',
  priority: 'all',
  assignee: 'all',
  quickFilter: 'all',
  search: '',
};

export const useBoardStore = create<BoardState>((set) => ({
  // Initial state
  tasks: [],
  columns: COLUMNS,
  activity: [],
  sprints: [],
  onlineUsers: [],
  remoteCursors: new Map(),
  typingUsers: new Map(),
  focusedTasks: new Map(),
  chatMessages: [],
  unreadMessages: 0,
  filters: initialFilters,
  currentTaskId: null,

  // Board actions
  setTasks: (tasks) => set({ tasks }),
  addTask: (task) =>
    set((state) => {
      // Prevent duplicate tasks with same ID
      if (state.tasks.some((t) => t.id === task.id)) {
        return state;
      }
      return { tasks: [...state.tasks, task] };
    }),
  updateTask: (task) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
    })),
  deleteTask: (taskId) =>
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId),
    })),
  setColumns: (columns) => set({ columns }),

  // Activity actions
  addActivity: (activity) =>
    set((state) => {
      // Prevent duplicate activities with same ID
      if (state.activity.some((a) => a.id === activity.id)) {
        return state;
      }
      return { activity: [activity, ...state.activity].slice(0, 50) };
    }),
  setActivity: (activity) => set({ activity }),

  // User actions
  setOnlineUsers: (users) => set({ onlineUsers: users }),
  addUser: (user) =>
    set((state) => {
      // Prevent duplicate users with same ID
      if (state.onlineUsers.some((u) => u.id === user.id)) {
        return state;
      }
      return { onlineUsers: [...state.onlineUsers, user] };
    }),
  removeUser: (userId) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.id !== userId),
    })),

  // Cursor actions
  updateCursor: (socketId, cursor) =>
    set((state) => {
      const newCursors = new Map(state.remoteCursors);
      newCursors.set(socketId, cursor);
      return { remoteCursors: newCursors };
    }),
  removeCursor: (socketId) =>
    set((state) => {
      const newCursors = new Map(state.remoteCursors);
      newCursors.delete(socketId);
      return { remoteCursors: newCursors };
    }),
  clearCursors: () => set({ remoteCursors: new Map() }),

  // Typing actions
  setTypingUser: (userId, context) =>
    set((state) => {
      const newTyping = new Map(state.typingUsers);
      newTyping.set(userId, context);
      return { typingUsers: newTyping };
    }),
  removeTypingUser: (userId) =>
    set((state) => {
      const newTyping = new Map(state.typingUsers);
      newTyping.delete(userId);
      return { typingUsers: newTyping };
    }),

  // Focus actions
  setFocusedTask: (taskId, info) =>
    set((state) => {
      const newFocused = new Map(state.focusedTasks);
      newFocused.set(taskId, info);
      return { focusedTasks: newFocused };
    }),
  removeFocusedTask: (taskId, userId) =>
    set((state) => {
      const newFocused = new Map(state.focusedTasks);
      const current = newFocused.get(taskId);
      if (current && current.userId === userId) {
        newFocused.delete(taskId);
      }
      return { focusedTasks: newFocused };
    }),

  // Chat actions
  addChatMessage: (message) =>
    set((state) => {
      // Prevent duplicate messages with same ID
      if (state.chatMessages.some((m) => m.id === message.id)) {
        return state;
      }
      return { chatMessages: [...state.chatMessages, message] };
    }),
  setChatMessages: (messages) => set({ chatMessages: messages }),
  incrementUnread: () =>
    set((state) => ({ unreadMessages: state.unreadMessages + 1 })),
  clearUnread: () => set({ unreadMessages: 0 }),

  // Filter actions
  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    })),
  clearFilters: () => set({ filters: initialFilters }),

  // Current task
  setCurrentTaskId: (taskId) => set({ currentTaskId: taskId }),

  // Reset
  reset: () =>
    set({
      tasks: [],
      columns: COLUMNS,
      activity: [],
      sprints: [],
      onlineUsers: [],
      remoteCursors: new Map(),
      typingUsers: new Map(),
      focusedTasks: new Map(),
      chatMessages: [],
      unreadMessages: 0,
      filters: initialFilters,
      currentTaskId: null,
    }),
}));
