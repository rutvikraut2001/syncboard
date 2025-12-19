'use client';

import { cn } from '@/lib/utils';
import { TaskType, TaskPriority } from '@/types';

type BadgeVariant = 'default' | 'task' | 'story' | 'bug' | 'epic' | 'low' | 'medium' | 'high' | 'urgent';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const variants: Record<BadgeVariant, string> = {
  default: 'bg-nebula-elevated text-text-lunar',
  task: 'bg-[var(--type-task)]/20 text-[var(--type-task)]',
  story: 'bg-[var(--type-story)]/20 text-[var(--type-story)]',
  bug: 'bg-[var(--type-bug)]/20 text-[var(--type-bug)]',
  epic: 'bg-[var(--type-epic)]/20 text-[var(--type-epic)]',
  low: 'bg-[var(--priority-low)]/20 text-[var(--priority-low)]',
  medium: 'bg-[var(--priority-medium)]/20 text-[var(--priority-medium)]',
  high: 'bg-[var(--priority-high)]/20 text-[var(--priority-high)]',
  urgent: 'bg-[var(--priority-urgent)]/20 text-[var(--priority-urgent)]',
};

export function Badge({ variant = 'default', children, className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold rounded-full uppercase tracking-wider',
        variants[variant],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full',
            variant === 'default' ? 'bg-text-lunar' : 'bg-current'
          )}
        />
      )}
      {children}
    </span>
  );
}

export function TypeBadge({ type }: { type: TaskType }) {
  return (
    <Badge variant={type} dot>
      {type}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge variant={priority}>
      {priority}
    </Badge>
  );
}
