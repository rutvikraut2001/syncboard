'use client';

import { motion } from 'framer-motion';
import { X, Filter } from 'lucide-react';
import { Button, Select } from '@/components/ui';
import { useBoardStore } from '@/stores/board-store';
import { useUserStore } from '@/stores/user-store';
import { useUIStore } from '@/stores/ui-store';
import { TASK_TYPES, PRIORITIES } from '@/lib/constants';
import { TaskType, TaskPriority } from '@/types';

const quickFilters = [
  { value: 'all', label: 'All Tasks' },
  { value: 'my-tasks', label: 'My Tasks' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'due-soon', label: 'Due Soon' },
] as const;

export function FilterBar() {
  const { filters, setFilter, clearFilters, tasks, onlineUsers } =
    useBoardStore();
  const { username } = useUserStore();
  const { theme } = useUIStore();
  const isDark = theme === 'dark';

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    ...TASK_TYPES.map((t) => ({ value: t.value, label: t.label })),
  ];

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    ...PRIORITIES.map((p) => ({ value: p.value, label: p.label })),
  ];

  const assigneeOptions = [
    { value: 'all', label: 'All Assignees' },
    { value: 'unassigned', label: 'Unassigned' },
    ...onlineUsers.map((u) => ({ value: u.username, label: u.username })),
  ];

  // Count filtered tasks
  const filteredCount = tasks.filter((task) => {
    if (filters.type !== 'all' && task.type !== filters.type) return false;
    if (filters.priority !== 'all' && task.priority !== filters.priority)
      return false;
    if (filters.assignee !== 'all') {
      if (filters.assignee === 'unassigned' && task.assignee) return false;
      if (filters.assignee !== 'unassigned' && task.assignee !== filters.assignee)
        return false;
    }
    if (filters.quickFilter === 'my-tasks' && task.assignee !== username)
      return false;
    if (
      filters.search &&
      !task.title.toLowerCase().includes(filters.search.toLowerCase()) &&
      !task.key.toLowerCase().includes(filters.search.toLowerCase()) &&
      !task.description?.toLowerCase().includes(filters.search.toLowerCase())
    )
      return false;
    return true;
  }).length;

  const hasActiveFilters =
    filters.type !== 'all' ||
    filters.priority !== 'all' ||
    filters.assignee !== 'all' ||
    filters.quickFilter !== 'all' ||
    filters.search !== '';

  const filterBarStyle = isDark
    ? { backgroundColor: 'rgba(26, 26, 37, 0.5)', borderColor: 'rgba(255, 255, 255, 0.06)' }
    : { backgroundColor: 'rgba(255, 255, 255, 0.8)', borderColor: 'rgba(0, 0, 0, 0.1)' };

  const activeFilterStyle = isDark
    ? { backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#6366f1' }
    : { backgroundColor: 'rgba(79, 70, 229, 0.1)', color: '#4f46e5', border: '1px solid rgba(79, 70, 229, 0.2)' };

  const inactiveFilterStyle = isDark
    ? { color: '#94a3b8' }
    : { color: '#475569' };

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="border-b px-6 py-3"
      style={filterBarStyle}
    >
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
          <Filter className="w-4 h-4" />
          <span className="text-sm font-medium">Filters</span>
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-3">
          <Select
            options={typeOptions}
            value={filters.type}
            onChange={(e) => setFilter('type', e.target.value as TaskType | 'all')}
            variant="compact"
          />

          <Select
            options={priorityOptions}
            value={filters.priority}
            onChange={(e) => setFilter('priority', e.target.value as TaskPriority | 'all')}
            variant="compact"
          />

          <Select
            options={assigneeOptions}
            value={filters.assignee}
            onChange={(e) => setFilter('assignee', e.target.value)}
            variant="compact"
          />
        </div>

        {/* Quick Filters */}
        <div
          className="flex items-center gap-2 border-l pl-4 ml-2"
          style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}
        >
          {quickFilters.map((qf) => (
            <button
              key={qf.value}
              onClick={() => setFilter('quickFilter', qf.value)}
              className="px-3 py-1.5 text-sm rounded-full transition-all"
              style={filters.quickFilter === qf.value ? activeFilterStyle : inactiveFilterStyle}
            >
              {qf.label}
            </button>
          ))}
        </div>

        {/* Clear & Count */}
        <div className="flex items-center gap-3 ml-auto">
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              leftIcon={<X className="w-3 h-3" />}
            >
              Clear
            </Button>
          )}

          <div className="text-sm text-text-lunar">
            <span className="font-medium text-text-stellar">{filteredCount}</span>{' '}
            {filteredCount === 1 ? 'task' : 'tasks'}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
