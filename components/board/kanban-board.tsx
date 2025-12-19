'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { KanbanColumn } from './kanban-column';
import { useBoardStore } from '@/stores/board-store';
import { useUserStore } from '@/stores/user-store';
import { COLUMN_ORDER } from '@/lib/constants';
import { isOverdue, isDueSoon } from '@/lib/utils';

export function KanbanBoard() {
  const { tasks, columns, filters } = useBoardStore();
  const { username } = useUserStore();

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Type filter
      if (filters.type !== 'all' && task.type !== filters.type) return false;

      // Priority filter
      if (filters.priority !== 'all' && task.priority !== filters.priority)
        return false;

      // Assignee filter
      if (filters.assignee !== 'all') {
        if (filters.assignee === 'unassigned' && task.assignee) return false;
        if (
          filters.assignee !== 'unassigned' &&
          task.assignee !== filters.assignee
        )
          return false;
      }

      // Quick filters
      if (filters.quickFilter === 'my-tasks' && task.assignee !== username)
        return false;
      if (filters.quickFilter === 'overdue' && !isOverdue(task)) return false;
      if (filters.quickFilter === 'due-soon' && !isDueSoon(task)) return false;

      // Search
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(search);
        const matchesKey = task.key.toLowerCase().includes(search);
        const matchesDesc = task.description?.toLowerCase().includes(search);
        if (!matchesTitle && !matchesKey && !matchesDesc) return false;
      }

      return true;
    });
  }, [tasks, filters, username]);

  // Group tasks by column
  const tasksByColumn = useMemo(() => {
    const grouped: Record<string, typeof tasks> = {};
    COLUMN_ORDER.forEach((colId) => {
      grouped[colId] = filteredTasks.filter((t) => t.column === colId);
    });
    return grouped;
  }, [filteredTasks]);

  return (
    <div className="h-full overflow-x-auto overflow-y-hidden p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex gap-5 h-full min-w-max"
      >
        {columns.map((column, index) => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={tasksByColumn[column.id] || []}
            index={index}
          />
        ))}
      </motion.div>
    </div>
  );
}
