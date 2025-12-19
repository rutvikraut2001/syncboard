'use client';

import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { useSocket } from '@/hooks/use-socket';
import { useUserStore } from '@/stores/user-store';

interface SocketContextType {
  emit: <T>(event: string, data?: T, callback?: (response: unknown) => void) => void;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { connect, disconnect, emit, isConnected } = useSocket();
  const { isLoggedIn } = useUserStore();

  useEffect(() => {
    if (isLoggedIn) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [isLoggedIn, connect, disconnect]);

  return (
    <SocketContext.Provider value={{ emit, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within SocketProvider');
  }
  return context;
}
