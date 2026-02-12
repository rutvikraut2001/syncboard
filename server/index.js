import express from "express";
import http from "http";
import { Server } from "socket.io";
import { v4 as uuidv4 } from "uuid";
import { PrismaClient } from "../lib/generated/prisma/index.js";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import 'dotenv/config';

const { Pool } = pg;

const app = express();
const server = http.createServer(app);

// Prisma 7 requires adapter pattern
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map(s => s.trim())
  : ["http://localhost:3000"];

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Ephemeral in-memory data (real-time presence only)
const onlineUsers = new Map(); // socketId -> userData
const cursorPositions = new Map(); // socketId -> position
const boardUsers = new Map(); // boardId -> Set<socketId>
const boardActivity = new Map(); // boardId -> activity[] (last 100)

// Column ID mapping (frontend uses lowercase, DB uses IDs)
const COLUMNS = [
  { id: "backlog", title: "Backlog", color: "#64748b", wip: null },
  { id: "todo", title: "To Do", color: "#3b82f6", wip: null },
  { id: "in-progress", title: "In Progress", color: "#f59e0b", wip: 5 },
  { id: "review", title: "In Review", color: "#8b5cf6", wip: 3 },
  { id: "done", title: "Done", color: "#22c55e", wip: null },
];

// Type mappings
const typeMap = { task: "TASK", bug: "BUG", story: "STORY", epic: "EPIC" };
const reverseTypeMap = { TASK: "task", BUG: "bug", STORY: "story", EPIC: "epic" };
const priorityMap = { low: "LOW", medium: "MEDIUM", high: "HIGH", urgent: "CRITICAL", critical: "CRITICAL" };
const reversePriorityMap = { LOW: "low", MEDIUM: "medium", HIGH: "high", CRITICAL: "urgent" };

function getRandomColor() {
  const colors = [
    "#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16", "#22c55e",
    "#14b8a6", "#06b6d4", "#0ea5e9", "#3b82f6", "#6366f1", "#8b5cf6",
    "#a855f7", "#d946ef", "#ec4899", "#f43f5e",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

// Transform database task to frontend format
function transformTask(dbTask, columns) {
  if (!dbTask) return null;

  const column = columns.find(c => c.id === dbTask.columnId);
  const columnName = column ? column.title.toLowerCase().replace(/ /g, "-").replace("to-do", "todo").replace("in-review", "review") : "todo";

  return {
    id: dbTask.id,
    key: dbTask.key,
    title: dbTask.title,
    description: dbTask.description || "",
    column: columnName,
    priority: reversePriorityMap[dbTask.priority] || "medium",
    type: reverseTypeMap[dbTask.type] || "task",
    assignee: dbTask.assignee?.name || null,
    reporter: dbTask.reporter?.name || "Unknown",
    createdBy: dbTask.creator?.name || "Unknown",
    createdAt: dbTask.createdAt.toISOString(),
    updatedAt: dbTask.updatedAt.toISOString(),
    dueDate: dbTask.dueDate ? dbTask.dueDate.toISOString().split("T")[0] : null,
    storyPoints: dbTask.storyPoints,
    labels: dbTask.taskLabels?.map(tl => tl.label.name) || [],
    watchers: dbTask.watchers?.map(w => w.user.name) || [],
    subtasks: dbTask.subtasks?.map(s => ({
      id: s.id,
      title: s.title,
      completed: s.completed,
      createdAt: s.createdAt.toISOString(),
    })) || [],
    comments: dbTask.comments?.map(c => ({
      id: c.id,
      userId: c.authorId,
      username: c.author?.name || "Unknown",
      avatar: c.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.author?.name}`,
      content: c.content,
      timestamp: c.createdAt.toISOString(),
    })) || [],
    history: dbTask.history?.map(h => ({
      field: h.field || "",
      from: h.oldValue,
      to: h.newValue,
      user: h.user?.name || "Unknown",
      timestamp: h.createdAt.toISOString(),
    })) || [],
    sprint: dbTask.sprint,
  };
}

// Get or create board
async function getOrCreateBoard(slug) {
  let board = await prisma.board.findUnique({
    where: { slug },
    include: {
      columns: { orderBy: { position: "asc" } },
    },
  });

  if (!board) {
    // Create a system user if needed for board creation
    let systemUser = await prisma.user.findUnique({
      where: { email: "system@syncboard.local" },
    });

    if (!systemUser) {
      systemUser = await prisma.user.create({
        data: {
          email: "system@syncboard.local",
          name: "System",
          passwordHash: "not-a-real-password",
          color: "#6366f1",
        },
      });
    }

    board = await prisma.board.create({
      data: {
        name: slug === "demo" ? "Demo Board" : slug,
        slug,
        keyPrefix: slug.toUpperCase().substring(0, 4) || "TASK",
        ownerId: systemUser.id,
        columns: {
          create: COLUMNS.map((col, index) => ({
            title: col.title,
            color: col.color,
            position: index,
            wip: col.wip,
          })),
        },
      },
      include: {
        columns: { orderBy: { position: "asc" } },
      },
    });

    console.log(`[BOARD] Created: ${slug}`);
  }

  return board;
}

// Get board tasks
async function getBoardTasks(boardId) {
  return prisma.task.findMany({
    where: { boardId },
    include: {
      assignee: { select: { id: true, name: true, avatar: true, color: true } },
      reporter: { select: { id: true, name: true, avatar: true } },
      creator: { select: { id: true, name: true } },
      subtasks: { orderBy: { position: "asc" } },
      comments: {
        include: { author: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: "desc" },
      },
      history: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
      watchers: {
        include: { user: { select: { id: true, name: true } } },
      },
      taskLabels: { include: { label: true } },
      column: true,
    },
    orderBy: { position: "asc" },
  });
}

// Get or create user by name (for backwards compatibility with username-only auth)
async function getOrCreateUserByName(username) {
  // First try to find by name
  let user = await prisma.user.findFirst({
    where: { name: username },
  });

  if (!user) {
    // Create a temporary user with a generated email
    const email = `${username.toLowerCase().replace(/\s+/g, ".")}@temp.syncboard.local`;
    user = await prisma.user.create({
      data: {
        email,
        name: username,
        passwordHash: "temp-user-no-password",
        color: getRandomColor(),
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      },
    });
  }

  return user;
}

const boardNamespace = io.of("/boards");

boardNamespace.use(async (socket, next) => {
  const { username, userId, avatar, boardId } = socket.handshake.auth;

  if (!boardId) {
    return next(new Error("Board ID is required"));
  }

  // Support both authenticated (userId) and anonymous (username) connections
  let user;
  if (userId) {
    user = await prisma.user.findUnique({ where: { id: userId } });
  } else if (username) {
    user = await getOrCreateUserByName(username);
  }

  if (!user) {
    return next(new Error("User not found or username required"));
  }

  socket.userData = {
    id: user.id,
    username: user.name,
    avatar: avatar || user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`,
    color: user.color || getRandomColor(),
    boardId,
    joinedAt: new Date(),
  };

  next();
});

boardNamespace.on("connection", async (socket) => {
  const { userData } = socket;
  const { boardId } = userData;

  onlineUsers.set(socket.id, userData);

  // Get or create board
  const board = await getOrCreateBoard(boardId);
  const columns = board.columns;

  // Track board users
  if (!boardUsers.has(boardId)) {
    boardUsers.set(boardId, new Set());
  }
  boardUsers.get(boardId).add(socket.id);

  console.log(`[CONNECT] ${userData.username} -> ${boardId}`);

  socket.join(boardId);

  // Get tasks from database
  const dbTasks = await getBoardTasks(board.id);
  const tasks = dbTasks.map(t => transformTask(t, columns));

  // Format columns for frontend
  const frontendColumns = columns.map(c => ({
    id: c.title.toLowerCase().replace(/ /g, "-").replace("to-do", "todo").replace("in-review", "review"),
    title: c.title,
    color: c.color,
    wip: c.wip,
  }));

  // Get activity from memory (ephemeral)
  const activity = boardActivity.get(boardId) || [];

  socket.emit("board:init", {
    columns: frontendColumns,
    tasks,
    activity: activity.slice(-50),
    sprints: [],
  });

  const onlineUsersList = getOnlineUsersList(boardId);
  socket.emit("users:online", onlineUsersList);

  socket.to(boardId).emit("user:joined", userData);

  addActivity(boardId, {
    type: "user_joined",
    user: userData.username,
    message: `${userData.username} joined the board`,
  });

  // Task events
  socket.on("task:create", async (taskData, callback) => {
    try {
      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });

      if (!board) {
        if (callback) callback({ success: false, error: "Board not found" });
        return;
      }

      // Get column ID from name
      const columnName = taskData.column || "todo";
      const column = board.columns.find(c =>
        c.title.toLowerCase().replace(/ /g, "-").replace("to-do", "todo").replace("in-review", "review") === columnName
      );

      if (!column) {
        if (callback) callback({ success: false, error: "Column not found" });
        return;
      }

      // Increment task counter
      const updatedBoard = await prisma.board.update({
        where: { id: board.id },
        data: { taskCounter: { increment: 1 } },
      });

      const taskKey = `${board.keyPrefix}-${updatedBoard.taskCounter}`;

      // Get or create assignee user
      let assigneeId = null;
      if (taskData.assignee) {
        const assigneeUser = await getOrCreateUserByName(taskData.assignee);
        assigneeId = assigneeUser.id;
      }

      const dbTask = await prisma.task.create({
        data: {
          boardId: board.id,
          columnId: column.id,
          key: taskKey,
          title: taskData.title,
          description: taskData.description || "",
          type: typeMap[taskData.type] || "TASK",
          priority: priorityMap[taskData.priority] || "MEDIUM",
          assigneeId,
          reporterId: userData.id,
          creatorId: userData.id,
          dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
          storyPoints: taskData.storyPoints || null,
          sprint: taskData.sprint || null,
        },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: true,
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } } },
          history: { include: { user: { select: { id: true, name: true } } } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      // Add creator as watcher
      await prisma.taskWatcher.create({
        data: { taskId: dbTask.id, userId: userData.id },
      });

      // Create history entry
      await prisma.historyEntry.create({
        data: {
          taskId: dbTask.id,
          userId: userData.id,
          action: "created",
          field: "task",
          newValue: dbTask.title,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:created", task);

      addActivity(boardId, {
        type: "task_created",
        user: userData.username,
        message: `${userData.username} created ${task.key}: "${task.title}"`,
        taskKey: task.key,
      });

      if (callback) callback({ success: true, task });
    } catch (error) {
      console.error("[TASK:CREATE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  socket.on("task:update", async (updates, callback) => {
    try {
      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });

      const currentTask = await prisma.task.findUnique({
        where: { id: updates.id },
        include: { column: true, assignee: true },
      });

      if (!currentTask) {
        if (callback) callback({ success: false, error: "Task not found" });
        return;
      }

      const updateData = {};
      const historyEntries = [];

      // Handle column change
      if (updates.column) {
        const newColumn = board.columns.find(c =>
          c.title.toLowerCase().replace(/ /g, "-").replace("to-do", "todo").replace("in-review", "review") === updates.column
        );
        if (newColumn && newColumn.id !== currentTask.columnId) {
          updateData.columnId = newColumn.id;
          historyEntries.push({
            field: "status",
            oldValue: currentTask.column.title,
            newValue: newColumn.title,
          });
        }
      }

      // Handle other updates
      if (updates.title !== undefined && updates.title !== currentTask.title) {
        updateData.title = updates.title;
        historyEntries.push({ field: "title", oldValue: currentTask.title, newValue: updates.title });
      }

      if (updates.description !== undefined && updates.description !== currentTask.description) {
        updateData.description = updates.description;
      }

      if (updates.type !== undefined) {
        const newType = typeMap[updates.type];
        if (newType && newType !== currentTask.type) {
          updateData.type = newType;
          historyEntries.push({ field: "type", oldValue: reverseTypeMap[currentTask.type], newValue: updates.type });
        }
      }

      if (updates.priority !== undefined) {
        const newPriority = priorityMap[updates.priority];
        if (newPriority && newPriority !== currentTask.priority) {
          updateData.priority = newPriority;
          historyEntries.push({ field: "priority", oldValue: reversePriorityMap[currentTask.priority], newValue: updates.priority });
        }
      }

      if (updates.assignee !== undefined) {
        const oldAssignee = currentTask.assignee?.name || null;
        if (updates.assignee !== oldAssignee) {
          if (updates.assignee) {
            const assigneeUser = await getOrCreateUserByName(updates.assignee);
            updateData.assigneeId = assigneeUser.id;
          } else {
            updateData.assigneeId = null;
          }
          historyEntries.push({ field: "assignee", oldValue: oldAssignee || "Unassigned", newValue: updates.assignee || "Unassigned" });
        }
      }

      if (updates.dueDate !== undefined) {
        const newDate = updates.dueDate ? new Date(updates.dueDate) : null;
        updateData.dueDate = newDate;
      }

      if (updates.storyPoints !== undefined && updates.storyPoints !== currentTask.storyPoints) {
        updateData.storyPoints = updates.storyPoints;
        historyEntries.push({ field: "storyPoints", oldValue: String(currentTask.storyPoints || ""), newValue: String(updates.storyPoints || "") });
      }

      // Update task
      const dbTask = await prisma.task.update({
        where: { id: updates.id },
        data: updateData,
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: {
            include: { author: { select: { id: true, name: true, avatar: true } } },
            orderBy: { createdAt: "desc" },
          },
          history: {
            include: { user: { select: { id: true, name: true } } },
            orderBy: { createdAt: "desc" },
          },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      // Create history entries
      for (const entry of historyEntries) {
        await prisma.historyEntry.create({
          data: {
            taskId: updates.id,
            userId: userData.id,
            action: "updated",
            ...entry,
          },
        });
      }

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);

      // Activity
      if (historyEntries.some(h => h.field === "status")) {
        const statusChange = historyEntries.find(h => h.field === "status");
        addActivity(boardId, {
          type: "task_moved",
          user: userData.username,
          message: `${userData.username} moved ${task.key} from ${statusChange.oldValue} to ${statusChange.newValue}`,
          taskKey: task.key,
        });
      } else {
        addActivity(boardId, {
          type: "task_updated",
          user: userData.username,
          message: `${userData.username} updated ${task.key}`,
          taskKey: task.key,
        });
      }

      if (callback) callback({ success: true, task });
    } catch (error) {
      console.error("[TASK:UPDATE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  socket.on("task:delete", async (taskId, callback) => {
    try {
      const task = await prisma.task.findUnique({ where: { id: taskId } });
      if (!task) {
        if (callback) callback({ success: false, error: "Task not found" });
        return;
      }

      await prisma.task.delete({ where: { id: taskId } });
      boardNamespace.to(boardId).emit("task:deleted", taskId);

      addActivity(boardId, {
        type: "task_deleted",
        user: userData.username,
        message: `${userData.username} deleted ${task.key}: "${task.title}"`,
        taskKey: task.key,
      });

      if (callback) callback({ success: true });
    } catch (error) {
      console.error("[TASK:DELETE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Subtask events
  socket.on("subtask:add", async ({ taskId, title }, callback) => {
    try {
      const count = await prisma.subtask.count({ where: { taskId } });
      const subtask = await prisma.subtask.create({
        data: { taskId, title, position: count },
      });

      // Get updated task
      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });
      const dbTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: "desc" } },
          history: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);

      if (callback) callback({ success: true, subtask: { id: subtask.id, title: subtask.title, completed: subtask.completed, createdAt: subtask.createdAt.toISOString() } });
    } catch (error) {
      console.error("[SUBTASK:ADD] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  socket.on("subtask:toggle", async ({ taskId, subtaskId }, callback) => {
    try {
      const subtask = await prisma.subtask.findUnique({ where: { id: subtaskId } });
      if (!subtask) {
        if (callback) callback({ success: false, error: "Subtask not found" });
        return;
      }

      await prisma.subtask.update({
        where: { id: subtaskId },
        data: { completed: !subtask.completed },
      });

      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });
      const dbTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: "desc" } },
          history: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);

      if (callback) callback({ success: true, subtask: { completed: !subtask.completed } });
    } catch (error) {
      console.error("[SUBTASK:TOGGLE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  socket.on("subtask:delete", async ({ taskId, subtaskId }, callback) => {
    try {
      await prisma.subtask.delete({ where: { id: subtaskId } });

      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });
      const dbTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: "desc" } },
          history: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);

      if (callback) callback({ success: true });
    } catch (error) {
      console.error("[SUBTASK:DELETE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Comment events
  socket.on("comment:add", async ({ taskId, content }, callback) => {
    try {
      const comment = await prisma.comment.create({
        data: {
          taskId,
          authorId: userData.id,
          content,
        },
        include: {
          author: { select: { id: true, name: true, avatar: true } },
        },
      });

      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });
      const dbTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: "desc" } },
          history: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);
      boardNamespace.to(boardId).emit("comment:added", {
        taskId,
        comment: {
          id: comment.id,
          userId: comment.authorId,
          username: comment.author.name,
          avatar: comment.author.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.author.name}`,
          content: comment.content,
          timestamp: comment.createdAt.toISOString(),
        },
      });

      addActivity(boardId, {
        type: "comment_added",
        user: userData.username,
        message: `${userData.username} commented on ${task.key}`,
        taskKey: task.key,
      });

      if (callback) callback({ success: true, comment });
    } catch (error) {
      console.error("[COMMENT:ADD] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Watcher events
  socket.on("watcher:toggle", async ({ taskId }, callback) => {
    try {
      const existing = await prisma.taskWatcher.findUnique({
        where: { taskId_userId: { taskId, userId: userData.id } },
      });

      if (existing) {
        await prisma.taskWatcher.delete({ where: { id: existing.id } });
      } else {
        await prisma.taskWatcher.create({
          data: { taskId, userId: userData.id },
        });
      }

      const board = await prisma.board.findUnique({
        where: { slug: boardId },
        include: { columns: true },
      });
      const dbTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          assignee: { select: { id: true, name: true, avatar: true, color: true } },
          reporter: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true } },
          subtasks: { orderBy: { position: "asc" } },
          comments: { include: { author: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: "desc" } },
          history: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          watchers: { include: { user: { select: { id: true, name: true } } } },
          taskLabels: { include: { label: true } },
          column: true,
        },
      });

      const task = transformTask(dbTask, board.columns);
      boardNamespace.to(boardId).emit("task:updated", task);

      if (callback) callback({ success: true, watching: !existing });
    } catch (error) {
      console.error("[WATCHER:TOGGLE] Error:", error);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Real-time presence (ephemeral - stays in memory)
  socket.on("cursor:move", (position) => {
    cursorPositions.set(socket.id, {
      ...position,
      boardId,
      userId: userData.id,
      username: userData.username,
      color: userData.color,
    });

    socket.to(boardId).emit("cursor:update", {
      socketId: socket.id,
      userId: userData.id,
      username: userData.username,
      color: userData.color,
      x: position.x,
      y: position.y,
    });
  });

  socket.on("typing:start", (context) => {
    socket.to(boardId).emit("typing:started", {
      userId: userData.id,
      username: userData.username,
      context,
    });
  });

  socket.on("typing:stop", (context) => {
    socket.to(boardId).emit("typing:stopped", {
      userId: userData.id,
      context,
    });
  });

  socket.on("task:focus", (taskId) => {
    socket.to(boardId).emit("task:focused", {
      taskId,
      userId: userData.id,
      username: userData.username,
      color: userData.color,
    });
  });

  socket.on("task:blur", (taskId) => {
    socket.to(boardId).emit("task:blurred", {
      taskId,
      userId: userData.id,
    });
  });

  socket.on("chat:message", (message) => {
    const chatMessage = {
      id: uuidv4(),
      userId: userData.id,
      username: userData.username,
      avatar: userData.avatar,
      content: message,
      timestamp: new Date(),
    };

    boardNamespace.to(boardId).emit("chat:received", chatMessage);
  });

  // Disconnect
  socket.on("disconnect", (reason) => {
    console.log(`[DISCONNECT] ${userData.username} (${reason})`);

    boardUsers.get(boardId)?.delete(socket.id);
    onlineUsers.delete(socket.id);
    cursorPositions.delete(socket.id);

    socket.to(boardId).emit("user:left", {
      userId: userData.id,
      username: userData.username,
    });

    socket.to(boardId).emit("cursor:removed", socket.id);

    addActivity(boardId, {
      type: "user_left",
      user: userData.username,
      message: `${userData.username} left the board`,
    });

    const onlineUsersList = getOnlineUsersList(boardId);
    boardNamespace.to(boardId).emit("users:online", onlineUsersList);
  });

  socket.on("error", (error) => {
    console.error(`[ERROR] ${userData.username}:`, error);
  });
});

const notificationNamespace = io.of("/notifications");

notificationNamespace.on("connection", (socket) => {
  console.log("[NOTIFICATIONS] Connected");

  const interval = setInterval(() => {
    socket.emit("system", { type: "heartbeat", timestamp: new Date() });
  }, 30000);

  socket.on("disconnect", () => {
    clearInterval(interval);
  });
});

function getOnlineUsersList(boardId) {
  const socketIds = boardUsers.get(boardId);
  if (!socketIds) return [];
  return Array.from(socketIds)
    .map((socketId) => onlineUsers.get(socketId))
    .filter(Boolean);
}

function addActivity(boardId, activity) {
  if (!boardActivity.has(boardId)) {
    boardActivity.set(boardId, []);
  }

  const activities = boardActivity.get(boardId);
  const activityEntry = {
    id: uuidv4(),
    ...activity,
    timestamp: new Date(),
  };

  activities.push(activityEntry);

  if (activities.length > 100) {
    boardActivity.set(boardId, activities.slice(-100));
  }

  boardNamespace.to(boardId).emit("activity:new", activityEntry);
}

app.get("/api/stats", (_, res) => {
  const stats = {
    totalConnections: onlineUsers.size,
    boards: Array.from(boardUsers.entries()).map(([id, sockets]) => ({
      id,
      userCount: sockets.size,
    })),
  };
  res.json(stats);
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`
  SyncBoard - Socket.IO Server with PostgreSQL
  http://localhost:${PORT}

  Socket.IO namespaces:
    /boards - Real-time task collaboration
    /notifications - System notifications

  Database: PostgreSQL via Prisma
  Ready for Next.js client connections!
    `);
});

// Graceful shutdown
async function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  await prisma.$disconnect();
  await pool.end();
  server.close();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
