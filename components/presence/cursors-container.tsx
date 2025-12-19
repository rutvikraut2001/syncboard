'use client';

import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { RemoteCursor } from './remote-cursor';
import { useBoardStore } from '@/stores/board-store';
import { useSocketContext } from '@/providers/socket-provider';
import { throttle } from '@/lib/utils';

export function CursorsContainer() {
  const { remoteCursors } = useBoardStore();
  const { emit, isConnected } = useSocketContext();

  // Use refs to avoid stale closure issues
  const emitRef = useRef(emit);
  const isConnectedRef = useRef(isConnected);

  useEffect(() => {
    emitRef.current = emit;
    isConnectedRef.current = isConnected;
  }, [emit, isConnected]);

  // Create throttled handler using useMemo
  const handleMouseMove = useMemo(
    () =>
      throttle((e: MouseEvent) => {
        if (isConnectedRef.current) {
          emitRef.current('cursor:move', { x: e.clientX, y: e.clientY });
        }
      }, 50),
    []
  );

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  const cursors = Array.from(remoteCursors.entries());

  return (
    <div className="fixed inset-0 pointer-events-none z-[300]">
      <AnimatePresence>
        {cursors.map(([socketId, cursor]) => (
          <RemoteCursor key={socketId} cursor={cursor} />
        ))}
      </AnimatePresence>
    </div>
  );
}
