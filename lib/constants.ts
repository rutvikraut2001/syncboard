import { Column, ColumnId } from '@/types';

export const COLUMNS: Column[] = [
  { id: 'backlog', title: 'Backlog', color: '#475569' },
  { id: 'todo', title: 'To Do', color: '#3b82f6' },
  { id: 'in-progress', title: 'In Progress', color: '#f59e0b', wip: 5 },
  { id: 'review', title: 'In Review', color: '#a855f7', wip: 3 },
  { id: 'done', title: 'Done', color: '#10b981' },
];

export const COLUMN_ORDER: ColumnId[] = ['backlog', 'todo', 'in-progress', 'review', 'done'];

export const TASK_TYPES = [
  { value: 'task', label: 'Task', color: '#3b82f6' },
  { value: 'story', label: 'Story', color: '#10b981' },
  { value: 'bug', label: 'Bug', color: '#ef4444' },
  { value: 'epic', label: 'Epic', color: '#8b5cf6' },
] as const;

export const PRIORITIES = [
  { value: 'low', label: 'Low', color: '#22c55e' },
  { value: 'medium', label: 'Medium', color: '#f59e0b' },
  { value: 'high', label: 'High', color: '#f97316' },
  { value: 'urgent', label: 'Urgent', color: '#ef4444' },
] as const;

export const LABELS = [
  'feature',
  'bug',
  'enhancement',
  'documentation',
  'design',
  'testing',
] as const;

export const STORY_POINTS = [1, 2, 3, 5, 8, 13, 21] as const;

export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export const DEFAULT_BOARD_ID = 'demo-board';
