'use client';

import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from './constants';

let boardSocket: Socket | null = null;
let notificationSocket: Socket | null = null;

export interface SocketAuth {
  username: string;
  boardId: string;
  avatar: string;
  userId?: string; // Optional - set when user is authenticated
}

export function connectBoardSocket(auth: SocketAuth): Socket {
  if (boardSocket?.connected) {
    boardSocket.disconnect();
  }

  boardSocket = io(`${SOCKET_URL}/boards`, {
    auth,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  return boardSocket;
}

export function connectNotificationSocket(): Socket {
  if (notificationSocket?.connected) {
    return notificationSocket;
  }

  notificationSocket = io(`${SOCKET_URL}/notifications`, {
    reconnection: true,
    reconnectionAttempts: 5,
  });

  return notificationSocket;
}

export function getBoardSocket(): Socket | null {
  return boardSocket;
}

export function getNotificationSocket(): Socket | null {
  return notificationSocket;
}

export function disconnectSockets(): void {
  if (boardSocket) {
    boardSocket.disconnect();
    boardSocket = null;
  }
  if (notificationSocket) {
    notificationSocket.disconnect();
    notificationSocket = null;
  }
}
