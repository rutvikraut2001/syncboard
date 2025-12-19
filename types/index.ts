// Task Types
export type TaskType = 'task' | 'story' | 'bug' | 'epic';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ColumnId = 'backlog' | 'todo' | 'in-progress' | 'review' | 'done';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  timestamp: string;
}

export interface HistoryEntry {
  field: string;
  from: string | null;
  to: string | null;
  user: string;
  timestamp: string;
}

export interface Task {
  id: string;
  key: string;
  title: string;
  description: string;
  column: ColumnId;
  priority: TaskPriority;
  type: TaskType;
  assignee: string | null;
  reporter: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  dueDate: string | null;
  storyPoints: number | null;
  labels: string[];
  watchers: string[];
  subtasks: Subtask[];
  comments: Comment[];
  history: HistoryEntry[];
  sprint: string | null;
}

// Column Types
export interface Column {
  id: ColumnId;
  title: string;
  color: string;
  wip?: number;
}

// User Types
export interface User {
  id: string;
  username: string;
  avatar: string;
  color: string;
  socketId: string;
}

export interface CurrentUser {
  username: string;
  boardId: string;
}

// Presence Types
export interface CursorPosition {
  x: number;
  y: number;
  userId: string;
  username: string;
  color: string;
}

export interface TypingContext {
  userId: string;
  username: string;
  context: string;
  taskId?: string;
}

export interface FocusInfo {
  userId: string;
  username: string;
  color: string;
}

// Activity Types
export type ActivityType =
  | 'user_joined'
  | 'user_left'
  | 'task_created'
  | 'task_updated'
  | 'task_moved'
  | 'task_deleted'
  | 'comment_added'
  | 'board_created';

export interface Activity {
  id: string;
  type: ActivityType;
  user: string;
  message: string;
  taskKey?: string;
  timestamp: string;
}

// Chat Types
export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  timestamp: string;
}

// Notification Types
export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  taskKey?: string;
}

// Socket Event Types
export interface BoardInitData {
  columns: Column[];
  tasks: Task[];
  activity: Activity[];
  sprints: string[];
}

export interface TaskUpdateData {
  id: string;
  column?: ColumnId;
  title?: string;
  description?: string;
  priority?: TaskPriority;
  type?: TaskType;
  assignee?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  labels?: string[];
}

// Filter Types
export interface Filters {
  type: TaskType | 'all';
  priority: TaskPriority | 'all';
  assignee: string | 'all' | 'unassigned';
  quickFilter: 'all' | 'my-tasks' | 'overdue' | 'due-soon';
  search: string;
}

// Connection Status
export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting' | 'error';
