'use client';

import { motion } from 'framer-motion';
import {
  X,
  UserPlus,
  UserMinus,
  Plus,
  Edit,
  ArrowRight,
  Trash2,
  MessageSquare,
  LayoutDashboard,
} from 'lucide-react';
import { useBoardStore } from '@/stores/board-store';
import { useUIStore } from '@/stores/ui-store';
import { ActivityType } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

const activityIcons: Record<ActivityType, React.ReactNode> = {
  user_joined: <UserPlus className="w-4 h-4 text-success" />,
  user_left: <UserMinus className="w-4 h-4 text-text-dim" />,
  task_created: <Plus className="w-4 h-4 text-aurora-start" />,
  task_updated: <Edit className="w-4 h-4 text-info" />,
  task_moved: <ArrowRight className="w-4 h-4 text-warning" />,
  task_deleted: <Trash2 className="w-4 h-4 text-danger" />,
  comment_added: <MessageSquare className="w-4 h-4 text-aurora-mid" />,
  board_created: <LayoutDashboard className="w-4 h-4 text-success" />,
};

export function ActivityPanel() {
  const { activity } = useBoardStore();
  const { closeActivity } = useUIStore();

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="w-80 bg-nebula-deep border-l border-[var(--border-subtle)] flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)]">
        <h3 className="font-semibold text-text-stellar">Activity Feed</h3>
        <button
          onClick={closeActivity}
          className="p-1.5 text-text-lunar hover:text-text-stellar hover:bg-nebula-elevated rounded-[var(--radius-sm)] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Activity List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {activity.length === 0 ? (
          <div className="text-center text-text-dim text-sm py-8">
            No activity yet
          </div>
        ) : (
          activity.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.02 }}
              className="flex gap-3 p-3 bg-nebula-surface/50 rounded-[var(--radius-md)]"
            >
              <div className="p-2 bg-nebula-elevated rounded-full h-fit">
                {activityIcons[item.type]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text-lunar">
                  <span className="font-medium text-text-stellar">
                    {item.user}
                  </span>{' '}
                  {item.message}
                  {item.taskKey && (
                    <span className="font-mono text-aurora-start ml-1">
                      {item.taskKey}
                    </span>
                  )}
                </p>
                <span className="text-xs text-text-dim">
                  {formatRelativeTime(item.timestamp)}
                </span>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>
  );
}
