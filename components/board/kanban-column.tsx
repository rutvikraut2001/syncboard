'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TaskCard } from './task-card';
import { Column, Task, ColumnId } from '@/types';
import { useSocketContext } from '@/providers/socket-provider';
import { useUIStore } from '@/stores/ui-store';
import { useBoardStore } from '@/stores/board-store';
import { COLUMN_ORDER } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  index: number;
}

type MoveValidation =
  | { valid: true }
  | { valid: false; reason: string };

/**
 * Validates if a task can be moved from source column to target column.
 *
 * Workflow Rules:
 * - Forward movement: Allowed (any number of steps)
 * - Backward movement: NOT allowed
 * - Same column: Allowed (reordering within column)
 *
 * Flow: Backlog → To Do → In Progress → In Review → Done
 */
function validateMove(sourceColumn: ColumnId, targetColumn: ColumnId): MoveValidation {
  // Same column - always allowed (reordering)
  if (sourceColumn === targetColumn) {
    return { valid: true };
  }

  const sourceIndex = COLUMN_ORDER.indexOf(sourceColumn);
  const targetIndex = COLUMN_ORDER.indexOf(targetColumn);

  // Invalid column IDs
  if (sourceIndex === -1 || targetIndex === -1) {
    return { valid: false, reason: 'Invalid column' };
  }

  // Moving forward - allowed
  if (targetIndex > sourceIndex) {
    return { valid: true };
  }

  // Moving backward - NOT allowed
  const sourceColumnName = COLUMN_ORDER[sourceIndex].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const targetColumnName = COLUMN_ORDER[targetIndex].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  return {
    valid: false,
    reason: `Cannot move backward from "${sourceColumnName}" to "${targetColumnName}". Tasks can only move forward in the workflow.`,
  };
}

export function KanbanColumn({ column, tasks, index }: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isInvalidDrop, setIsInvalidDrop] = useState(false);
  const { emit } = useSocketContext();
  const { theme, addNotification } = useUIStore();
  const { tasks: allTasks } = useBoardStore();
  const isDark = theme === 'dark';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();

    // Check if this would be a valid drop
    const taskId = e.dataTransfer.types.includes('text/plain') ? 'pending' : null;
    if (taskId) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
    setIsInvalidDrop(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    setIsInvalidDrop(false);

    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    // Find the task to get its current column
    const task = allTasks.find(t => t.id === taskId);
    if (!task) {
      addNotification({
        id: crypto.randomUUID(),
        type: 'error',
        title: 'Error',
        message: 'Task not found',
      });
      return;
    }

    const sourceColumn = task.column as ColumnId;
    const targetColumn = column.id as ColumnId;

    // Validate the move
    const validation = validateMove(sourceColumn, targetColumn);

    if (!validation.valid) {
      setIsInvalidDrop(true);
      addNotification({
        id: crypto.randomUUID(),
        type: 'warning',
        title: 'Invalid Move',
        message: validation.reason,
      });

      // Reset invalid state after animation
      setTimeout(() => setIsInvalidDrop(false), 500);
      return;
    }

    // Same column - no need to emit (task is already here)
    if (sourceColumn === targetColumn) {
      return;
    }

    // Check WIP limit
    if (column.wip && tasks.length >= column.wip) {
      setIsInvalidDrop(true);
      addNotification({
        id: crypto.randomUUID(),
        type: 'warning',
        title: 'WIP Limit Reached',
        message: `"${column.title}" has reached its work-in-progress limit of ${column.wip} tasks. Complete or move existing tasks first.`,
      });

      setTimeout(() => setIsInvalidDrop(false), 500);
      return;
    }

    // Valid move - emit the update
    emit('task:update', { id: taskId, column: column.id });
  };

  const isAtWipLimit = column.wip && tasks.length >= column.wip;

  // Column container styling with visible borders
  const columnContainerStyle = {
    backgroundColor: isDark ? 'rgba(26, 26, 37, 0.6)' : 'rgba(255, 255, 255, 0.8)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="flex flex-col w-[300px] flex-shrink-0 rounded-xl border p-3"
      style={columnContainerStyle}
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
          isDragOver && !isInvalidDrop && 'border-2 border-dashed border-aurora-start',
          isInvalidDrop && 'border-2 border-dashed border-danger animate-shake',
          isAtWipLimit && !isDragOver && 'border border-warning/30'
        )}
        style={{
          backgroundColor: isInvalidDrop
            ? isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)'
            : isDragOver
            ? isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.1)'
            : isAtWipLimit
            ? isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.05)'
            : isDark ? 'rgba(18, 18, 26, 0.5)' : 'rgba(248, 250, 252, 0.9)',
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
