'use client';

import { motion } from 'framer-motion';
import { CursorPosition } from '@/types';

interface RemoteCursorProps {
  cursor: CursorPosition;
}

export function RemoteCursor({ cursor }: RemoteCursorProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0 }}
      animate={{
        opacity: 1,
        scale: 1,
        x: cursor.x,
        y: cursor.y,
      }}
      exit={{ opacity: 0, scale: 0 }}
      transition={{
        x: { type: 'spring', stiffness: 500, damping: 30 },
        y: { type: 'spring', stiffness: 500, damping: 30 },
        opacity: { duration: 0.2 },
        scale: { duration: 0.2 },
      }}
      className="absolute top-0 left-0 pointer-events-none"
      style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
    >
      {/* Cursor Arrow */}
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        style={{ filter: `drop-shadow(0 2px 4px rgba(0,0,0,0.3))` }}
      >
        <path
          d="M5.65 2.05L20.55 12.95L13.15 14.25L9.85 21.05L5.65 2.05Z"
          fill={cursor.color}
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Username Label */}
      <div
        className="absolute top-5 left-3 px-2 py-0.5 text-[11px] font-medium text-white rounded-md whitespace-nowrap"
        style={{ backgroundColor: cursor.color }}
      >
        {cursor.username}
      </div>
    </motion.div>
  );
}
