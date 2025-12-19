'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TaskCard } from './task-card';
import { Column, Task } from '@/types';
import { useSocketContext } from '@/providers/socket-provider';
import { useUIStore } from '@/stores/ui-store';
import { cn } from '@/lib/utils';

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  index: number;
}

export function KanbanColumn({ column, tasks, index }: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const { emit } = useSocketContext();
  const { theme } = useUIStore();
  const isDark = theme === 'dark';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      emit('task:update', { id: taskId, column: column.id });
    }
  };

  const isAtWipLimit = column.wip && tasks.length >= column.wip;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="flex flex-col w-[300px] flex-shrink-0"
    >
      {/* Column Header */}
      <div
        className="flex items-center justify-between px-3 py-2 mb-3 rounded-[var(--radius-md)]"
        style={{ backgroundColor: `${column.color}15` }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: column.color }}
          />
          <h3 className="font-semibold text-text-stellar">{column.title}</h3>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: `${column.color}25`,
              color: column.color,
            }}
          >
            {tasks.length}
            {column.wip && `/${column.wip}`}
          </span>
        </div>
      </div>

      {/* Tasks Container */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex-1 overflow-y-auto rounded-[var(--radius-lg)] p-3 transition-all duration-200',
          isDragOver && 'border-2 border-dashed border-aurora-start',
          isAtWipLimit && 'border border-warning/30'
        )}
        style={{
          backgroundColor: isDragOver
            ? isDark ? 'rgba(99, 102, 241, 0.1)' : 'rgba(99, 102, 241, 0.08)'
            : isAtWipLimit
            ? isDark ? 'rgba(245, 158, 11, 0.05)' : 'rgba(245, 158, 11, 0.05)'
            : isDark ? 'rgba(18, 18, 26, 0.3)' : 'rgba(241, 245, 249, 0.9)',
        }}
      >
        <AnimatePresence mode="popLayout">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </AnimatePresence>

        {tasks.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-center h-24 text-text-dim text-sm"
          >
            Drop tasks here
          </motion.div>
        )}
      </div>

      {/* WIP Limit Warning */}
      {isAtWipLimit && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 px-3 py-2 bg-warning/10 border border-warning/30 rounded-[var(--radius-md)] text-xs text-warning"
        >
          WIP limit reached ({column.wip})
        </motion.div>
      )}
    </motion.div>
  );
}
