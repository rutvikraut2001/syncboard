'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  MessageSquare,
  CheckSquare,
  Star,
  AlertCircle,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { TypeBadge, PriorityBadge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Task } from '@/types';
import { useUIStore } from '@/stores/ui-store';
import { useBoardStore } from '@/stores/board-store';
import {
  cn,
  formatDate,
  isOverdue,
  isDueSoon,
  getSubtaskProgress,
  generateAvatarUrl,
} from '@/lib/utils';

interface TaskCardProps {
  task: Task;
}

const cardVariants = {
  hidden: { opacity: 0, scale: 0.8, filter: 'blur(10px)' },
  visible: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: { type: 'spring' as const, stiffness: 300, damping: 25 },
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    filter: 'blur(10px)',
    transition: { duration: 0.2 },
  },
};

export function TaskCard({ task }: TaskCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const { openTaskModal, theme } = useUIStore();
  const { focusedTasks } = useBoardStore();

  const isDark = theme === 'dark';
  const focusInfo = focusedTasks.get(task.id);
  const subtaskProgress = getSubtaskProgress(task);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const overdue = isOverdue(task);
  const dueSoon = isDueSoon(task);

  const cardStyle: React.CSSProperties = useMemo(() => {
    const baseStyle: React.CSSProperties = {
      padding: '16px',
      borderRadius: '12px',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      position: 'relative' as const,
    };

    if (isDark) {
      return {
        ...baseStyle,
        backgroundColor: '#1e1e2e',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
      };
    }
    return {
      ...baseStyle,
      backgroundColor: '#ffffff',
      border: '1px solid #d1d5db',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.08)',
    };
  }, [isDark]);

  const cardHoverStyle: React.CSSProperties = useMemo(() => {
    if (isDark) {
      return {
        ...cardStyle,
        borderColor: 'rgba(99, 102, 241, 0.4)',
        boxShadow: '0 8px 24px rgba(99, 102, 241, 0.25)',
        transform: 'translateY(-2px)',
      };
    }
    return {
      ...cardStyle,
      borderColor: '#94a3b8',
      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.15), 0 4px 8px rgba(0, 0, 0, 0.1)',
      transform: 'translateY(-2px)',
    };
  }, [isDark, cardStyle]);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', task.id);
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleClick = () => {
    openTaskModal(task.id);
  };

  return (
    <motion.div
      layout
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      layoutId={task.id}
      style={{ marginBottom: '12px' }}
    >
      <div
        data-task-card
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleClick}
        className={cn(
          focusInfo && 'ring-2 ring-aurora-start/50'
        )}
        style={{
          ...cardStyle,
          ...(isDragging ? { opacity: 0.5, transform: 'rotate(2deg) scale(1.05)' } : {}),
        }}
        onMouseEnter={(e) => {
          if (!isDragging) {
            Object.assign(e.currentTarget.style, cardHoverStyle);
          }
        }}
        onMouseLeave={(e) => {
          Object.assign(e.currentTarget.style, cardStyle);
        }}
      >
      {/* Focused Indicator */}
      {focusInfo && (
        <div
          className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
          style={{ backgroundColor: focusInfo.color }}
        >
          {focusInfo.username[0].toUpperCase()}
        </div>
      )}

      {/* Header Row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <TypeBadge type={task.type} />
          <span
            className="text-xs font-mono"
            style={{ color: isDark ? '#64748b' : '#64748b' }}
          >
            {task.key}
          </span>
        </div>
        {task.assignee && (
          <Avatar
            src={generateAvatarUrl(task.assignee)}
            name={task.assignee}
            size="xs"
            showTooltip
          />
        )}
      </div>

      {/* Gradient Accent Line */}
      <div className="h-0.5 w-full aurora-gradient rounded-full mb-2 opacity-30" />

      {/* Title */}
      <h4
        className="font-medium mb-1 line-clamp-2"
        style={{ color: isDark ? '#ffffff' : '#1e293b' }}
      >
        {task.title}
      </h4>

      {/* Description */}
      {task.description && (
        <p
          className="text-xs line-clamp-2 mb-2"
          style={{ color: isDark ? '#94a3b8' : '#64748b' }}
        >
          {task.description}
        </p>
      )}

      {/* Meta Row */}
      <div className="flex items-center gap-2 flex-wrap mt-2">
        <PriorityBadge priority={task.priority} />

        {/* Due Date */}
        {task.dueDate && (
          <div
            className={cn(
              'flex items-center gap-1 text-xs',
              overdue ? 'text-danger' : dueSoon ? 'text-warning' : 'text-text-dim'
            )}
          >
            {overdue && <AlertCircle className="w-3 h-3" />}
            <Calendar className="w-3 h-3" />
            <span>{formatDate(task.dueDate)}</span>
          </div>
        )}

        {/* Story Points */}
        {task.storyPoints && (
          <div className="flex items-center gap-1 text-xs text-text-dim">
            <Star className="w-3 h-3" />
            <span>{task.storyPoints}</span>
          </div>
        )}
      </div>

      {/* Subtasks Progress */}
      {task.subtasks.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-text-dim mb-1">
            <div className="flex items-center gap-1">
              <CheckSquare className="w-3 h-3" />
              <span>Subtasks</span>
            </div>
            <span>
              {completedSubtasks}/{task.subtasks.length}
            </span>
          </div>
          <Progress value={subtaskProgress} size="sm" />
        </div>
      )}

      {/* Footer Row */}
      {(task.comments.length > 0 || task.labels.length > 0) && (
        <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[var(--border-subtle)]">
          {task.comments.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-text-dim">
              <MessageSquare className="w-3 h-3" />
              <span>{task.comments.length}</span>
            </div>
          )}

          {/* Labels */}
          {task.labels.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {task.labels.slice(0, 2).map((label) => (
                <span
                  key={label}
                  className="px-1.5 py-0.5 text-[10px] bg-nebula-elevated text-text-lunar rounded"
                >
                  {label}
                </span>
              ))}
              {task.labels.length > 2 && (
                <span className="text-[10px] text-text-dim">
                  +{task.labels.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
      )}
      </div>
    </motion.div>
  );
}
