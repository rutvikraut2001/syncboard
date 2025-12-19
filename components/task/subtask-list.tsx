'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Checkbox } from '@/components/ui';
import { Progress } from '@/components/ui/progress';
import { Task } from '@/types';
import { useSocketContext } from '@/providers/socket-provider';
import { getSubtaskProgress } from '@/lib/utils';

interface SubtaskListProps {
  task: Task;
}

export function SubtaskList({ task }: SubtaskListProps) {
  const [newSubtask, setNewSubtask] = useState('');
  const { emit } = useSocketContext();

  const progress = getSubtaskProgress(task);
  const completedCount = task.subtasks.filter((s) => s.completed).length;

  const handleAddSubtask = () => {
    if (!newSubtask.trim()) return;
    emit('subtask:add', { taskId: task.id, title: newSubtask.trim() });
    setNewSubtask('');
  };

  const handleToggleSubtask = (subtaskId: string) => {
    emit('subtask:toggle', { taskId: task.id, subtaskId });
  };

  const handleDeleteSubtask = (subtaskId: string) => {
    emit('subtask:delete', { taskId: task.id, subtaskId });
  };

  return (
    <div>
      {/* Progress */}
      {task.subtasks.length > 0 && (
        <div className="mb-4">
          <div className="flex justify-between text-sm text-text-lunar mb-2">
            <span>Progress</span>
            <span>
              {completedCount}/{task.subtasks.length} completed
            </span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {/* Subtask List */}
      <div className="space-y-2 mb-4">
        <AnimatePresence mode="popLayout">
          {task.subtasks.map((subtask) => (
            <motion.div
              key={subtask.id}
              layout
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex items-center gap-3 p-2 bg-nebula-deep rounded-[var(--radius-md)] group"
            >
              <Checkbox
                checked={subtask.completed}
                onChange={() => handleToggleSubtask(subtask.id)}
              />
              <span
                className={`flex-1 text-sm ${
                  subtask.completed
                    ? 'text-text-dim line-through'
                    : 'text-text-stellar'
                }`}
              >
                {subtask.title}
              </span>
              <button
                onClick={() => handleDeleteSubtask(subtask.id)}
                className="p-1 text-text-dim hover:text-danger opacity-0 group-hover:opacity-100 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add Subtask */}
      <div className="flex gap-2">
        <Input
          placeholder="Add a subtask..."
          value={newSubtask}
          onChange={(e) => setNewSubtask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask()}
          className="flex-1"
        />
        <Button
          onClick={handleAddSubtask}
          disabled={!newSubtask.trim()}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add
        </Button>
      </div>
    </div>
  );
}
