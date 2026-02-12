import prisma from '../prisma';
import { TaskType, TaskPriority } from '@/lib/generated/prisma';
import { incrementTaskCounter } from './board.service';

// Map frontend types to Prisma enums
const typeMap: Record<string, TaskType> = {
  task: 'TASK',
  bug: 'BUG',
  story: 'STORY',
  epic: 'EPIC',
};

const priorityMap: Record<string, TaskPriority> = {
  low: 'LOW',
  medium: 'MEDIUM',
  high: 'HIGH',
  urgent: 'CRITICAL',
  critical: 'CRITICAL',
};

// Reverse maps for converting back to frontend format
const reverseTypeMap: Record<TaskType, string> = {
  TASK: 'task',
  BUG: 'bug',
  STORY: 'story',
  EPIC: 'epic',
};

const reversePriorityMap: Record<TaskPriority, string> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'urgent',
};

export interface CreateTaskInput {
  boardId: string;
  columnId: string;
  title: string;
  description?: string;
  type?: string;
  priority?: string;
  assigneeId?: string | null;
  reporterId: string;
  creatorId: string;
  dueDate?: string | null;
  storyPoints?: number | null;
  labels?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  columnId?: string;
  type?: string;
  priority?: string;
  assigneeId?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  labels?: string[];
}

export async function createTask(input: CreateTaskInput) {
  const taskNumber = await incrementTaskCounter(input.boardId);

  // Get board to get keyPrefix
  const board = await prisma.board.findUnique({
    where: { id: input.boardId },
    select: { keyPrefix: true },
  });

  const key = `${board?.keyPrefix || 'TASK'}-${taskNumber}`;

  const task = await prisma.task.create({
    data: {
      boardId: input.boardId,
      columnId: input.columnId,
      key,
      title: input.title,
      description: input.description,
      type: typeMap[input.type || 'task'] || 'TASK',
      priority: priorityMap[input.priority || 'medium'] || 'MEDIUM',
      assigneeId: input.assigneeId,
      reporterId: input.reporterId,
      creatorId: input.creatorId,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      storyPoints: input.storyPoints,
    },
    include: {
      assignee: { select: { id: true, name: true, avatar: true, color: true } },
      reporter: { select: { id: true, name: true, avatar: true } },
      subtasks: true,
      comments: {
        include: { author: { select: { id: true, name: true, avatar: true } } },
      },
      history: {
        include: { user: { select: { id: true, name: true } } },
      },
      watchers: {
        include: { user: { select: { id: true, name: true } } },
      },
      taskLabels: { include: { label: true } },
      column: true,
    },
  });

  // Add creator as watcher
  await prisma.taskWatcher.create({
    data: {
      taskId: task.id,
      userId: input.creatorId,
    },
  });

  // Create history entry
  await prisma.historyEntry.create({
    data: {
      taskId: task.id,
      userId: input.creatorId,
      action: 'created',
      field: 'task',
      newValue: task.title,
    },
  });

  return task;
}

export async function updateTask(taskId: string, userId: string, input: UpdateTaskInput) {
  // Get current task for history
  const currentTask = await prisma.task.findUnique({
    where: { id: taskId },
    include: { column: true },
  });

  if (!currentTask) {
    throw new Error('Task not found');
  }

  // Prepare update data
  const updateData: Record<string, unknown> = {};
  const historyEntries: { field: string; oldValue: string | null; newValue: string | null }[] = [];

  if (input.title !== undefined && input.title !== currentTask.title) {
    updateData.title = input.title;
    historyEntries.push({ field: 'title', oldValue: currentTask.title, newValue: input.title });
  }

  if (input.description !== undefined && input.description !== currentTask.description) {
    updateData.description = input.description;
    historyEntries.push({ field: 'description', oldValue: currentTask.description || null, newValue: input.description });
  }

  if (input.columnId !== undefined && input.columnId !== currentTask.columnId) {
    updateData.columnId = input.columnId;
    historyEntries.push({ field: 'status', oldValue: currentTask.column.title, newValue: input.columnId });
  }

  if (input.type !== undefined) {
    const newType = typeMap[input.type] || 'TASK';
    if (newType !== currentTask.type) {
      updateData.type = newType;
      historyEntries.push({ field: 'type', oldValue: reverseTypeMap[currentTask.type], newValue: input.type });
    }
  }

  if (input.priority !== undefined) {
    const newPriority = priorityMap[input.priority] || 'MEDIUM';
    if (newPriority !== currentTask.priority) {
      updateData.priority = newPriority;
      historyEntries.push({ field: 'priority', oldValue: reversePriorityMap[currentTask.priority], newValue: input.priority });
    }
  }

  if (input.assigneeId !== undefined && input.assigneeId !== currentTask.assigneeId) {
    updateData.assigneeId = input.assigneeId;
    historyEntries.push({ field: 'assignee', oldValue: currentTask.assigneeId, newValue: input.assigneeId });
  }

  if (input.dueDate !== undefined) {
    const newDate = input.dueDate ? new Date(input.dueDate) : null;
    const currentDate = currentTask.dueDate?.toISOString().split('T')[0];
    const newDateStr = newDate?.toISOString().split('T')[0];
    if (currentDate !== newDateStr) {
      updateData.dueDate = newDate;
      historyEntries.push({ field: 'dueDate', oldValue: currentDate || null, newValue: newDateStr || null });
    }
  }

  if (input.storyPoints !== undefined && input.storyPoints !== currentTask.storyPoints) {
    updateData.storyPoints = input.storyPoints;
    historyEntries.push({ field: 'storyPoints', oldValue: currentTask.storyPoints?.toString() || null, newValue: input.storyPoints?.toString() || null });
  }

  // Update task
  const task = await prisma.task.update({
    where: { id: taskId },
    data: updateData,
    include: {
      assignee: { select: { id: true, name: true, avatar: true, color: true } },
      reporter: { select: { id: true, name: true, avatar: true } },
      subtasks: { orderBy: { position: 'asc' } },
      comments: {
        include: { author: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
      },
      history: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      watchers: {
        include: { user: { select: { id: true, name: true } } },
      },
      taskLabels: { include: { label: true } },
      column: true,
    },
  });

  // Create history entries
  for (const entry of historyEntries) {
    await prisma.historyEntry.create({
      data: {
        taskId,
        userId,
        action: 'updated',
        ...entry,
      },
    });
  }

  return task;
}

export async function deleteTask(taskId: string) {
  return prisma.task.delete({
    where: { id: taskId },
  });
}

export async function getTaskById(taskId: string) {
  return prisma.task.findUnique({
    where: { id: taskId },
    include: {
      assignee: { select: { id: true, name: true, avatar: true, color: true } },
      reporter: { select: { id: true, name: true, avatar: true } },
      subtasks: { orderBy: { position: 'asc' } },
      comments: {
        include: { author: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
      },
      history: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      watchers: {
        include: { user: { select: { id: true, name: true } } },
      },
      taskLabels: { include: { label: true } },
      column: true,
    },
  });
}

// Subtask operations
export async function addSubtask(taskId: string, title: string) {
  const count = await prisma.subtask.count({ where: { taskId } });

  return prisma.subtask.create({
    data: {
      taskId,
      title,
      position: count,
    },
  });
}

export async function updateSubtask(subtaskId: string, data: { title?: string; completed?: boolean }) {
  return prisma.subtask.update({
    where: { id: subtaskId },
    data,
  });
}

export async function deleteSubtask(subtaskId: string) {
  return prisma.subtask.delete({
    where: { id: subtaskId },
  });
}

// Comment operations
export async function addComment(taskId: string, authorId: string, content: string) {
  return prisma.comment.create({
    data: {
      taskId,
      authorId,
      content,
    },
    include: {
      author: { select: { id: true, name: true, avatar: true } },
    },
  });
}

export async function deleteComment(commentId: string) {
  return prisma.comment.delete({
    where: { id: commentId },
  });
}

// Watcher operations
export async function toggleWatcher(taskId: string, userId: string) {
  const existing = await prisma.taskWatcher.findUnique({
    where: {
      taskId_userId: { taskId, userId },
    },
  });

  if (existing) {
    await prisma.taskWatcher.delete({
      where: { id: existing.id },
    });
    return { watching: false };
  } else {
    await prisma.taskWatcher.create({
      data: { taskId, userId },
    });
    return { watching: true };
  }
}

// Transform task from database to frontend format
export function transformTask(dbTask: Awaited<ReturnType<typeof getTaskById>>) {
  if (!dbTask) return null;

  return {
    id: dbTask.id,
    key: dbTask.key,
    title: dbTask.title,
    description: dbTask.description || '',
    column: dbTask.column.title.toLowerCase().replace(' ', '-'),
    priority: reversePriorityMap[dbTask.priority],
    type: reverseTypeMap[dbTask.type],
    assignee: dbTask.assignee?.name || null,
    reporter: dbTask.reporter.name,
    createdBy: dbTask.creatorId,
    createdAt: dbTask.createdAt.toISOString(),
    updatedAt: dbTask.updatedAt.toISOString(),
    dueDate: dbTask.dueDate?.toISOString().split('T')[0] || null,
    storyPoints: dbTask.storyPoints,
    labels: dbTask.taskLabels.map((tl) => tl.label.name),
    watchers: dbTask.watchers.map((w) => w.user.name),
    subtasks: dbTask.subtasks.map((s) => ({
      id: s.id,
      title: s.title,
      completed: s.completed,
      createdAt: s.createdAt.toISOString(),
    })),
    comments: dbTask.comments.map((c) => ({
      id: c.id,
      userId: c.authorId,
      username: c.author.name,
      avatar: c.author.avatar || '',
      content: c.content,
      timestamp: c.createdAt.toISOString(),
    })),
    history: dbTask.history.map((h) => ({
      field: h.field || '',
      from: h.oldValue,
      to: h.newValue,
      user: h.user.name,
      timestamp: h.createdAt.toISOString(),
    })),
    sprint: dbTask.sprint,
  };
}
