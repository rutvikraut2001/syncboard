import express from "express";
import http from "http";
import { Server } from "socket.io";
import { v4 as uuidv4 } from "uuid";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Static files handled by Next.js

// In-memory data store
const boards = new Map();
const users = new Map();
const cursorPositions = new Map();

function generateTaskKey(board) {
  board.taskCounter = (board.taskCounter || 0) + 1;
  const prefix =
    board.id
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .substring(0, 4) || "TASK";
  return `${prefix}-${board.taskCounter}`;
}

function createBoard(boardId) {
  const board = {
    id: boardId,
    taskCounter: 0,
    columns: [
      { id: "backlog", title: "Backlog", color: "#64748b", wip: null },
      { id: "todo", title: "To Do", color: "#3b82f6", wip: null },
      { id: "in-progress", title: "In Progress", color: "#f59e0b", wip: 5 },
      { id: "review", title: "In Review", color: "#8b5cf6", wip: 3 },
      { id: "done", title: "Done", color: "#22c55e", wip: null },
    ],
    tasks: [],
    users: new Set(),
    activity: [],
    sprints: [
      {
        id: "sprint-1",
        name: "Sprint 1",
        startDate: new Date(),
        endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        active: true,
      },
    ],
    createdAt: new Date(),
  };

  if (boardId === "demo-board") {
    board.taskCounter = 5;
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    board.tasks = [
      {
        id: uuidv4(),
        key: "DEMO-1",
        title: "Setup project infrastructure",
        description:
          "Configure build tools, linting, and CI/CD pipeline for the project",
        column: "done",
        priority: "high",
        type: "task",
        assignee: null,
        reporter: "System",
        createdBy: "System",
        createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: yesterday,
        dueDate: yesterday.toISOString().split("T")[0],
        storyPoints: 5,
        labels: ["infrastructure", "setup"],
        watchers: [],
        subtasks: [
          { id: uuidv4(), title: "Configure ESLint", completed: true },
          { id: uuidv4(), title: "Setup CI pipeline", completed: true },
          { id: uuidv4(), title: "Add deployment scripts", completed: true },
        ],
        comments: [
          {
            id: uuidv4(),
            userId: "system",
            username: "System",
            avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=System",
            content: "Project setup completed successfully!",
            timestamp: yesterday,
          },
        ],
        history: [
          {
            field: "status",
            from: "To Do",
            to: "In Progress",
            user: "System",
            timestamp: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
          },
          {
            field: "status",
            from: "In Progress",
            to: "Done",
            user: "System",
            timestamp: yesterday,
          },
        ],
        sprint: "sprint-1",
      },
      {
        id: uuidv4(),
        key: "DEMO-2",
        title: "Implement user authentication",
        description:
          "Add JWT-based authentication with login, register, and password reset functionality",
        column: "in-progress",
        priority: "urgent",
        type: "story",
        assignee: null,
        reporter: "System",
        createdBy: "System",
        createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
        dueDate: tomorrow.toISOString().split("T")[0],
        storyPoints: 8,
        labels: ["feature", "security"],
        watchers: [],
        subtasks: [
          { id: uuidv4(), title: "Create login form", completed: true },
          { id: uuidv4(), title: "Implement JWT tokens", completed: true },
          { id: uuidv4(), title: "Add password reset", completed: false },
          { id: uuidv4(), title: "Write unit tests", completed: false },
        ],
        comments: [],
        history: [
          {
            field: "status",
            from: "Backlog",
            to: "To Do",
            user: "System",
            timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
          },
          {
            field: "status",
            from: "To Do",
            to: "In Progress",
            user: "System",
            timestamp: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
          },
        ],
        sprint: "sprint-1",
      },
      {
        id: uuidv4(),
        key: "DEMO-3",
        title: "Fix memory leak in dashboard",
        description:
          "Memory usage increases over time when dashboard is open. Investigate and fix the leak.",
        column: "review",
        priority: "high",
        type: "bug",
        assignee: null,
        reporter: "System",
        createdBy: "System",
        createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
        dueDate: now.toISOString().split("T")[0],
        storyPoints: 3,
        labels: ["bug", "performance"],
        watchers: [],
        subtasks: [],
        comments: [
          {
            id: uuidv4(),
            userId: "system",
            username: "System",
            avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=System",
            content:
              "Found the issue - event listeners not being cleaned up properly",
            timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000),
          },
        ],
        history: [],
        sprint: "sprint-1",
      },
      {
        id: uuidv4(),
        key: "DEMO-4",
        title: "Design system documentation",
        description:
          "Create comprehensive documentation for the component library and design tokens",
        column: "todo",
        priority: "medium",
        type: "task",
        assignee: null,
        reporter: "System",
        createdBy: "System",
        createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
        dueDate: nextWeek.toISOString().split("T")[0],
        storyPoints: 5,
        labels: ["documentation"],
        watchers: [],
        subtasks: [
          { id: uuidv4(), title: "Document color palette", completed: false },
          { id: uuidv4(), title: "Document typography", completed: false },
          { id: uuidv4(), title: "Document components", completed: false },
        ],
        comments: [],
        history: [],
        sprint: "sprint-1",
      },
      {
        id: uuidv4(),
        key: "DEMO-5",
        title: "Implement real-time notifications",
        description:
          "Add WebSocket-based notifications for task updates, mentions, and assignments",
        column: "backlog",
        priority: "low",
        type: "story",
        assignee: null,
        reporter: "System",
        createdBy: "System",
        createdAt: now,
        dueDate: null,
        storyPoints: 13,
        labels: ["feature", "enhancement"],
        watchers: [],
        subtasks: [],
        comments: [],
        history: [],
        sprint: null,
      },
    ];

    board.activity.push({
      id: uuidv4(),
      type: "board_created",
      user: "System",
      message: "Demo board initialized with sample tasks",
      timestamp: new Date(),
    });
  }

  console.log(`[BOARD] Created: ${boardId}`);
  return board;
}

const boardNamespace = io.of("/boards");

boardNamespace.use((socket, next) => {
  const { username, avatar, boardId } = socket.handshake.auth;

  if (!username || !boardId) {
    return next(new Error("Username and Board ID are required"));
  }

  socket.userData = {
    id: uuidv4(),
    username,
    avatar:
      avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    color: getRandomColor(),
    boardId,
    joinedAt: new Date(),
  };

  next();
});

boardNamespace.on("connection", (socket) => {
  const { userData } = socket;
  const { boardId } = userData;

  users.set(socket.id, userData);

  const isNewBoard = !boards.has(boardId);
  if (isNewBoard) {
    boards.set(boardId, createBoard(boardId));
  }

  const board = boards.get(boardId);
  board.users.add(socket.id);

  console.log(
    `[CONNECT] ${userData.username} -> ${boardId} (${
      isNewBoard ? "new" : "existing"
    }, ${board.tasks.length} tasks)`
  );

  socket.join(boardId);

  socket.emit("board:init", {
    columns: board.columns,
    tasks: board.tasks,
    activity: board.activity.slice(-50),
    sprints: board.sprints,
  });

  const onlineUsers = getOnlineUsers(boardId);
  socket.emit("users:online", onlineUsers);

  socket.to(boardId).emit("user:joined", userData);

  addActivity(boardId, {
    type: "user_joined",
    user: userData.username,
    message: `${userData.username} joined the board`,
  });

  // Task events
  socket.on("task:create", (taskData, callback) => {
    const task = {
      id: uuidv4(),
      key: generateTaskKey(board),
      title: taskData.title,
      description: taskData.description || "",
      column: taskData.column || "todo",
      priority: taskData.priority || "medium",
      type: taskData.type || "task",
      assignee: taskData.assignee || null,
      reporter: userData.username,
      createdBy: userData.username,
      createdAt: new Date(),
      dueDate: taskData.dueDate || null,
      storyPoints: taskData.storyPoints || null,
      labels: taskData.labels || [],
      watchers: taskData.assignee ? [taskData.assignee] : [],
      subtasks: [],
      comments: [],
      history: [],
      sprint: taskData.sprint || null,
    };

    board.tasks.push(task);
    boardNamespace.to(boardId).emit("task:created", task);

    addActivity(boardId, {
      type: "task_created",
      user: userData.username,
      message: `${userData.username} created ${task.key}: "${task.title}"`,
      taskKey: task.key,
    });

    // Notify watchers
    if (task.assignee && task.assignee !== userData.username) {
      notifyUser(boardId, task.assignee, {
        type: "assignment",
        title: "Task Assigned",
        message: `${userData.username} assigned you to ${task.key}`,
        taskKey: task.key,
      });
    }

    if (callback) callback({ success: true, task });
  });

  socket.on("task:update", (updates, callback) => {
    const taskIndex = board.tasks.findIndex((t) => t.id === updates.id);

    if (taskIndex === -1) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    const oldTask = { ...board.tasks[taskIndex] };
    const changes = [];

    // Track changes for history
    if (updates.column && oldTask.column !== updates.column) {
      const oldCol = board.columns.find((c) => c.id === oldTask.column)?.title;
      const newCol = board.columns.find((c) => c.id === updates.column)?.title;
      changes.push({
        field: "status",
        from: oldCol,
        to: newCol,
        user: userData.username,
        timestamp: new Date(),
      });
    }
    if (updates.priority && oldTask.priority !== updates.priority) {
      changes.push({
        field: "priority",
        from: oldTask.priority,
        to: updates.priority,
        user: userData.username,
        timestamp: new Date(),
      });
    }
    if (
      updates.assignee !== undefined &&
      oldTask.assignee !== updates.assignee
    ) {
      changes.push({
        field: "assignee",
        from: oldTask.assignee || "Unassigned",
        to: updates.assignee || "Unassigned",
        user: userData.username,
        timestamp: new Date(),
      });
    }
    if (
      updates.storyPoints !== undefined &&
      oldTask.storyPoints !== updates.storyPoints
    ) {
      changes.push({
        field: "storyPoints",
        from: oldTask.storyPoints,
        to: updates.storyPoints,
        user: userData.username,
        timestamp: new Date(),
      });
    }
    if (updates.dueDate !== undefined && oldTask.dueDate !== updates.dueDate) {
      changes.push({
        field: "dueDate",
        from: oldTask.dueDate,
        to: updates.dueDate,
        user: userData.username,
        timestamp: new Date(),
      });
    }

    const updatedTask = {
      ...oldTask,
      ...updates,
      updatedAt: new Date(),
      history: [...(oldTask.history || []), ...changes],
    };

    // Add new assignee to watchers
    if (updates.assignee && !updatedTask.watchers.includes(updates.assignee)) {
      updatedTask.watchers = [...updatedTask.watchers, updates.assignee];
    }

    board.tasks[taskIndex] = updatedTask;
    boardNamespace.to(boardId).emit("task:updated", updatedTask);

    // Activity messages
    if (oldTask.column !== updates.column && updates.column) {
      const oldCol = board.columns.find((c) => c.id === oldTask.column)?.title;
      const newCol = board.columns.find((c) => c.id === updates.column)?.title;
      addActivity(boardId, {
        type: "task_moved",
        user: userData.username,
        message: `${userData.username} moved ${oldTask.key} from ${oldCol} to ${newCol}`,
        taskKey: oldTask.key,
      });
    } else {
      addActivity(boardId, {
        type: "task_updated",
        user: userData.username,
        message: `${userData.username} updated ${oldTask.key}`,
        taskKey: oldTask.key,
      });
    }

    // Notify watchers about changes
    const watchersToNotify = updatedTask.watchers.filter(
      (w) => w !== userData.username
    );
    watchersToNotify.forEach((watcher) => {
      notifyUser(boardId, watcher, {
        type: "update",
        title: "Task Updated",
        message: `${userData.username} updated ${oldTask.key}`,
        taskKey: oldTask.key,
      });
    });

    // Notify new assignee
    if (
      updates.assignee &&
      updates.assignee !== oldTask.assignee &&
      updates.assignee !== userData.username
    ) {
      notifyUser(boardId, updates.assignee, {
        type: "assignment",
        title: "Task Assigned",
        message: `${userData.username} assigned you to ${oldTask.key}`,
        taskKey: oldTask.key,
      });
    }

    if (callback) callback({ success: true, task: updatedTask });
  });

  socket.on("task:delete", (taskId, callback) => {
    const taskIndex = board.tasks.findIndex((t) => t.id === taskId);

    if (taskIndex === -1) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    const deletedTask = board.tasks.splice(taskIndex, 1)[0];
    boardNamespace.to(boardId).emit("task:deleted", taskId);

    addActivity(boardId, {
      type: "task_deleted",
      user: userData.username,
      message: `${userData.username} deleted ${deletedTask.key}: "${deletedTask.title}"`,
      taskKey: deletedTask.key,
    });

    if (callback) callback({ success: true });
  });

  // Subtask events
  socket.on("subtask:add", ({ taskId, title }, callback) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    const subtask = {
      id: uuidv4(),
      title,
      completed: false,
      createdAt: new Date(),
    };

    task.subtasks = task.subtasks || [];
    task.subtasks.push(subtask);
    task.updatedAt = new Date();

    boardNamespace.to(boardId).emit("task:updated", task);

    if (callback) callback({ success: true, subtask });
  });

  socket.on("subtask:toggle", ({ taskId, subtaskId }, callback) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    const subtask = task.subtasks?.find((s) => s.id === subtaskId);
    if (!subtask) {
      if (callback) callback({ success: false, error: "Subtask not found" });
      return;
    }

    subtask.completed = !subtask.completed;
    task.updatedAt = new Date();

    boardNamespace.to(boardId).emit("task:updated", task);

    if (callback) callback({ success: true, subtask });
  });

  socket.on("subtask:delete", ({ taskId, subtaskId }, callback) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    task.subtasks = task.subtasks?.filter((s) => s.id !== subtaskId) || [];
    task.updatedAt = new Date();

    boardNamespace.to(boardId).emit("task:updated", task);

    if (callback) callback({ success: true });
  });

  // Comment events
  socket.on("comment:add", ({ taskId, content }, callback) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    const comment = {
      id: uuidv4(),
      userId: userData.id,
      username: userData.username,
      avatar: userData.avatar,
      content,
      timestamp: new Date(),
    };

    task.comments = task.comments || [];
    task.comments.push(comment);
    task.updatedAt = new Date();

    boardNamespace.to(boardId).emit("task:updated", task);
    boardNamespace.to(boardId).emit("comment:added", { taskId, comment });

    addActivity(boardId, {
      type: "comment_added",
      user: userData.username,
      message: `${userData.username} commented on ${task.key}`,
      taskKey: task.key,
    });

    // Notify watchers
    const watchersToNotify = task.watchers.filter(
      (w) => w !== userData.username
    );
    watchersToNotify.forEach((watcher) => {
      notifyUser(boardId, watcher, {
        type: "comment",
        title: "New Comment",
        message: `${userData.username} commented on ${task.key}`,
        taskKey: task.key,
      });
    });

    if (callback) callback({ success: true, comment });
  });

  // Watcher events
  socket.on("watcher:toggle", ({ taskId }, callback) => {
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task) {
      if (callback) callback({ success: false, error: "Task not found" });
      return;
    }

    task.watchers = task.watchers || [];
    const isWatching = task.watchers.includes(userData.username);

    if (isWatching) {
      task.watchers = task.watchers.filter((w) => w !== userData.username);
    } else {
      task.watchers.push(userData.username);
    }

    boardNamespace.to(boardId).emit("task:updated", task);

    if (callback) callback({ success: true, watching: !isWatching });
  });

  // Cursor tracking
  socket.on("cursor:move", (position) => {
    cursorPositions.set(socket.id, {
      ...position,
      boardId,
      userId: userData.id,
      username: userData.username,
      color: userData.color,
    });

    socket.to(boardId).emit("cursor:update", {
      odkeId: socket.id,
      userId: userData.id,
      username: userData.username,
      color: userData.color,
      x: position.x,
      y: position.y,
    });
  });

  // Typing indicators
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

  // Task focus/lock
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

  // Chat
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

  // Notifications
  socket.on("notify:user", ({ targetUserId, notification }) => {
    const targetSocket = findSocketByUserId(boardId, targetUserId);
    if (targetSocket) {
      boardNamespace.to(targetSocket).emit("notification", {
        from: userData.username,
        ...notification,
      });
    }
  });

  // Disconnect
  socket.on("disconnect", (reason) => {
    console.log(`[DISCONNECT] ${userData.username} (${reason})`);

    board.users.delete(socket.id);
    users.delete(socket.id);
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

    const onlineUsers = getOnlineUsers(boardId);
    boardNamespace.to(boardId).emit("users:online", onlineUsers);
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

function getRandomColor() {
  const colors = [
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#eab308",
    "#84cc16",
    "#22c55e",
    "#14b8a6",
    "#06b6d4",
    "#0ea5e9",
    "#3b82f6",
    "#6366f1",
    "#8b5cf6",
    "#a855f7",
    "#d946ef",
    "#ec4899",
    "#f43f5e",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

function getOnlineUsers(boardId) {
  const board = boards.get(boardId);
  if (!board) return [];
  return Array.from(board.users)
    .map((socketId) => users.get(socketId))
    .filter(Boolean);
}

function findSocketByUserId(boardId, userId) {
  const board = boards.get(boardId);
  if (!board) return null;

  for (const socketId of board.users) {
    const user = users.get(socketId);
    if (user && user.id === userId) return socketId;
  }
  return null;
}

function findSocketByUsername(boardId, username) {
  const board = boards.get(boardId);
  if (!board) return null;

  for (const socketId of board.users) {
    const user = users.get(socketId);
    if (user && user.username === username) return socketId;
  }
  return null;
}

function notifyUser(boardId, username, notification) {
  const socketId = findSocketByUsername(boardId, username);
  if (socketId) {
    boardNamespace.to(socketId).emit("notification", notification);
  }
}

function addActivity(boardId, activity) {
  const board = boards.get(boardId);
  if (!board) return;

  const activityEntry = {
    id: uuidv4(),
    ...activity,
    timestamp: new Date(),
  };

  board.activity.push(activityEntry);

  if (board.activity.length > 100) {
    board.activity = board.activity.slice(-100);
  }

  boardNamespace.to(boardId).emit("activity:new", activityEntry);
}

app.get("/api/stats", (_, res) => {
  const stats = {
    totalConnections: users.size,
    boards: Array.from(boards.entries()).map(([id, board]) => ({
      id,
      userCount: board.users.size,
      taskCount: board.tasks.length,
    })),
  };
  res.json(stats);
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`
  Task Board - Socket.IO Server
  http://localhost:${PORT}

  Socket.IO namespaces:
    /boards - Real-time task collaboration
    /notifications - System notifications

  Ready for Next.js client connections!
    `);
});
