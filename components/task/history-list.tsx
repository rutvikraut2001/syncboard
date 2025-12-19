'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Clock } from 'lucide-react';
import { Task } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

interface HistoryListProps {
  task: Task;
}

const fieldLabels: Record<string, string> = {
  status: 'Status',
  priority: 'Priority',
  assignee: 'Assignee',
  storyPoints: 'Story Points',
  dueDate: 'Due Date',
  type: 'Type',
  title: 'Title',
  description: 'Description',
};

export function HistoryList({ task }: HistoryListProps) {
  if (task.history.length === 0) {
    return (
      <div className="text-text-dim text-sm text-center py-8">
        No changes recorded yet
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[400px] overflow-y-auto">
      {task.history.map((entry, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          className="flex items-start gap-3 p-3 bg-nebula-deep rounded-[var(--radius-md)]"
        >
          <div className="p-2 bg-nebula-surface rounded-full">
            <Clock className="w-4 h-4 text-text-lunar" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-sm">
              <span className="font-medium text-text-stellar">
                {entry.user}
              </span>
              <span className="text-text-lunar">changed</span>
              <span className="font-medium text-aurora-start">
                {fieldLabels[entry.field] || entry.field}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-sm">
              <span className="text-text-dim truncate max-w-[100px]">
                {entry.from || 'None'}
              </span>
              <ArrowRight className="w-4 h-4 text-text-dim flex-shrink-0" />
              <span className="text-text-stellar truncate max-w-[100px]">
                {entry.to || 'None'}
              </span>
            </div>
            <div className="text-xs text-text-dim mt-1">
              {formatRelativeTime(entry.timestamp)}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
