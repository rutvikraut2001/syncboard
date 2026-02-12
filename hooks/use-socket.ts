'use client';

import { useRef, useCallback, useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import { useSession } from 'next-auth/react';
import {
  connectBoardSocket,
  connectNotificationSocket,
  disconnectSockets,
  SocketAuth,
} from '@/lib/socket';
import { useBoardStore } from '@/stores/board-store';
import { useUIStore } from '@/stores/ui-store';
import { useUserStore } from '@/stores/user-store';
import { generateAvatarUrl } from '@/lib/utils';
import {
  Task,
  User,
  Activity,
  ChatMessage,
  CursorPosition,
  BoardInitData,
} from '@/types';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const notifSocketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { data: session } = useSession();
  const isChatOpenRef = useRef(false);

  const {
    setTasks,
    setColumns,
    setActivity,
    addTask,
    updateTask,
    deleteTask,
    setOnlineUsers,
    addUser,
    removeUser,
    updateCursor,
    removeCursor,
    setTypingUser,
    removeTypingUser,
    setFocusedTask,
    removeFocusedTask,
    addActivity,
    addChatMessage,
    incrementUnread,
  } = useBoardStore();

  const { setConnectionStatus, addNotification } = useUIStore();
  const { username, boardId } = useUserStore();

  // Keep ref in sync so socket handlers always read latest value
  useEffect(() => {
    isChatOpenRef.current = useUIStore.getState().isChatOpen;
    const unsub = useUIStore.subscribe((state) => { isChatOpenRef.current = state.isChatOpen; });
    return unsub;
  }, []);

  const connect = useCallback(() => {
    // Use session data if authenticated, otherwise fall back to local username
    const effectiveUsername = session?.user?.name || username;
    const effectiveUserId = session?.user?.id;

    if (!effectiveUsername || !boardId) return;

    const auth: SocketAuth = {
      username: effectiveUsername,
      boardId,
      avatar: session?.user?.image || generateAvatarUrl(effectiveUsername),
      userId: effectiveUserId,
    };

    setConnectionStatus('connecting');

    const socket = connectBoardSocket(auth);
    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      setConnectionStatus('connected');
      setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      setConnectionStatus('disconnected');
      setIsConnected(false);
      console.log('Disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      setConnectionStatus('error');
      addNotification({
        id: uuidv4(),
        type: 'error',
        title: 'Connection Error',
        message: error.message,
      });
    });

    socket.on('reconnect_attempt', (attempt) => {
      setConnectionStatus('connecting');
      console.log('Reconnecting... attempt', attempt);
    });

    socket.on('reconnect', () => {
      setConnectionStatus('connected');
      addNotification({
        id: uuidv4(),
        type: 'success',
        title: 'Reconnected',
        message: 'Connection restored',
      });
    });

    // Board initialization
    socket.on('board:init', (data: BoardInitData) => {
      setColumns(data.columns);
      setTasks(data.tasks);
      setActivity(data.activity);
    });

    // Users
    socket.on('users:online', (users: User[]) => {
      setOnlineUsers(users);
    });

    socket.on('user:joined', (user: User) => {
      addUser(user);
      // Only show notification for other users, not for self
      // Compare with effectiveUsername (current user) to avoid self-notifications
      if (user.username !== effectiveUsername) {
        addNotification({
          id: uuidv4(),
          type: 'info',
          title: 'User Joined',
          message: `${user.username} joined the board`,
        });
      }
    });

    socket.on('user:left', ({ userId }: { userId: string; username: string }) => {
      removeUser(userId);
      removeCursor(userId);
    });

    // Tasks
    socket.on('task:created', (task: Task) => {
      addTask(task);
    });

    socket.on('task:updated', (task: Task) => {
      updateTask(task);
    });

    socket.on('task:deleted', (taskId: string) => {
      deleteTask(taskId);
    });

    // Cursors
    socket.on('cursor:update', (cursor: CursorPosition & { socketId: string }) => {
      updateCursor(cursor.socketId, cursor);
    });

    socket.on('cursor:removed', (socketId: string) => {
      removeCursor(socketId);
    });

    // Typing
    socket.on('typing:started', ({ userId, username: typingUsername, context }: { userId: string; username: string; context: string }) => {
      setTypingUser(userId, {
        userId,
        username: typingUsername,
        context,
      });
    });

    socket.on('typing:stopped', ({ userId }: { userId: string }) => {
      removeTypingUser(userId);
    });

    // Task focus
    socket.on('task:focused', ({ taskId, userId, username: focusUsername, color }: { taskId: string; userId: string; username: string; color: string }) => {
      setFocusedTask(taskId, { userId, username: focusUsername, color });
    });

    socket.on('task:blurred', ({ taskId, userId }: { taskId: string; userId: string }) => {
      removeFocusedTask(taskId, userId);
    });

    // Chat
    socket.on('chat:received', (message: ChatMessage) => {
      addChatMessage(message);
      if (!isChatOpenRef.current) {
        incrementUnread();
      }
    });

    // Activity
    socket.on('activity:new', (activity: Activity) => {
      addActivity(activity);
    });

    // Notifications
    socket.on('notification', (notification: { type: string; title: string; message: string; taskKey?: string }) => {
      addNotification({
        id: uuidv4(),
        type: notification.type as 'info' | 'success' | 'warning' | 'error',
        title: notification.title,
        message: notification.message,
        taskKey: notification.taskKey,
      });
    });

    // Notification socket for heartbeat
    const notifSocket = connectNotificationSocket();
    notifSocketRef.current = notifSocket;

    notifSocket.on('heartbeat', () => {
      // Keep alive
    });

    return () => {
      disconnectSockets();
    };
  }, [username, boardId, session]);

  const disconnect = useCallback(() => {
    disconnectSockets();
    socketRef.current = null;
    notifSocketRef.current = null;
    setConnectionStatus('disconnected');
    setIsConnected(false);
  }, [setConnectionStatus]);

  const emit = useCallback(
    <T>(event: string, data?: T, callback?: (response: unknown) => void) => {
      if (socketRef.current?.connected) {
        if (callback) {
          socketRef.current.emit(event, data, callback);
        } else {
          socketRef.current.emit(event, data);
        }
      }
    },
    []
  );

  const getSocket = useCallback(() => socketRef.current, []);

  return {
    getSocket,
    connect,
    disconnect,
    emit,
    isConnected,
  };
}
