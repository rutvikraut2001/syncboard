'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Trash2, Eye, EyeOff } from 'lucide-react';
import { Button, Input, Textarea, Select } from '@/components/ui';
import { TypeBadge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { SubtaskList } from './subtask-list';
import { CommentList } from './comment-list';
import { HistoryList } from './history-list';
import { useUIStore } from '@/stores/ui-store';
import { useBoardStore } from '@/stores/board-store';
import { useUserStore } from '@/stores/user-store';
import { useSocketContext } from '@/providers/socket-provider';
import { cn, formatDateTime, generateAvatarUrl } from '@/lib/utils';
import { TASK_TYPES, PRIORITIES, COLUMNS, LABELS, STORY_POINTS } from '@/lib/constants';
import { TaskType, TaskPriority, ColumnId } from '@/types';

type TabId = 'subtasks' | 'comments' | 'history';

export function TaskModal() {
  const { isTaskModalOpen, editingTaskId, isCreatingTask, closeTaskModal } =
    useUIStore();
  const { tasks, onlineUsers, typingUsers } = useBoardStore();
  const { username } = useUserStore();
  const { emit } = useSocketContext();

  const [activeTab, setActiveTab] = useState<TabId>('subtasks');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    column: 'todo' as ColumnId,
    type: 'task' as TaskType,
    priority: 'medium' as TaskPriority,
    assignee: '',
    dueDate: '',
    storyPoints: '',
    labels: [] as string[],
  });
  const [isWatching, setIsWatching] = useState(false);

  const task = editingTaskId ? tasks.find((t) => t.id === editingTaskId) : null;

  // Populate form when editing
  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title,
        description: task.description || '',
        column: task.column,
        type: task.type,
        priority: task.priority,
        assignee: task.assignee || '',
        dueDate: task.dueDate || '',
        storyPoints: task.storyPoints?.toString() || '',
        labels: task.labels,
      });
      setIsWatching(task.watchers.includes(username || ''));
    } else {
      setFormData({
        title: '',
        description: '',
        column: 'todo',
        type: 'task',
        priority: 'medium',
        assignee: '',
        dueDate: '',
        storyPoints: '',
        labels: [],
      });
      setIsWatching(false);
    }
  }, [task, username]);

  // Emit focus events
  useEffect(() => {
    if (isTaskModalOpen && editingTaskId) {
      emit('task:focus', editingTaskId);
      return () => {
        emit('task:blur', editingTaskId);
      };
    }
  }, [isTaskModalOpen, editingTaskId, emit]);

  const handleSubmit = () => {
    if (!formData.title.trim()) return;

    const data = {
      ...formData,
      storyPoints: formData.storyPoints ? parseInt(formData.storyPoints) : null,
      assignee: formData.assignee || null,
      dueDate: formData.dueDate || null,
    };

    if (isCreatingTask) {
      emit('task:create', data);
      // Close modal immediately - task will appear when server broadcasts task:created
      closeTaskModal();
    } else if (editingTaskId) {
      emit('task:update', { id: editingTaskId, ...data });
      // Close modal immediately - task will update when server broadcasts task:updated
      closeTaskModal();
    }
  };

  const handleDelete = () => {
    if (editingTaskId && confirm('Are you sure you want to delete this task?')) {
      emit('task:delete', editingTaskId);
      closeTaskModal();
    }
  };

  const handleToggleWatch = () => {
    if (editingTaskId) {
      emit('watcher:toggle', { taskId: editingTaskId });
      setIsWatching(!isWatching);
    }
  };

  const handleLabelToggle = (label: string) => {
    setFormData((prev) => ({
      ...prev,
      labels: prev.labels.includes(label)
        ? prev.labels.filter((l) => l !== label)
        : [...prev.labels, label],
    }));
  };

  // Get typing users for this task
  const typingUsersForTask = Array.from(typingUsers.values()).filter(
    (t) => t.taskId === editingTaskId
  );

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'subtasks', label: 'Subtasks', count: task?.subtasks.length },
    { id: 'comments', label: 'Comments', count: task?.comments.length },
    { id: 'history', label: 'History', count: task?.history.length },
  ];

  return (
    <AnimatePresence>
      {isTaskModalOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200]"
            onClick={closeTaskModal}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[90vw] md:max-w-4xl md:max-h-[85vh] bg-nebula-surface border border-[var(--border-default)] rounded-[var(--radius-xl)] shadow-2xl z-[201] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3">
                {task && (
                  <>
                    <TypeBadge type={task.type} />
                    <span className="font-mono text-sm text-text-lunar">
                      {task.key}
                    </span>
                  </>
                )}
                <h2 className="text-lg font-semibold text-text-stellar">
                  {isCreatingTask ? 'Create Task' : 'Edit Task'}
                </h2>
              </div>
              <button
                onClick={closeTaskModal}
                className="p-2 text-text-lunar hover:text-text-stellar hover:bg-nebula-elevated rounded-[var(--radius-sm)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 flex overflow-hidden">
              {/* Main Content */}
              <div className="flex-1 p-6 overflow-y-auto">
                {/* Title */}
                <Input
                  placeholder="Task title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="text-lg font-medium mb-4"
                />

                {/* Description */}
                <Textarea
                  placeholder="Add a description..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={4}
                  className="mb-6"
                />

                {/* Tabs (only for editing) */}
                {!isCreatingTask && task && (
                  <>
                    <div className="flex gap-1 p-1 bg-nebula-deep rounded-[var(--radius-md)] mb-4">
                      {tabs.map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={cn(
                            'flex-1 px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] transition-all',
                            activeTab === tab.id
                              ? 'bg-nebula-surface text-text-stellar'
                              : 'text-text-lunar hover:text-text-stellar'
                          )}
                        >
                          {tab.label}
                          {tab.count !== undefined && tab.count > 0 && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-nebula-elevated rounded-full">
                              {tab.count}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Tab Content */}
                    <div className="min-h-[200px]">
                      {activeTab === 'subtasks' && (
                        <SubtaskList task={task} />
                      )}
                      {activeTab === 'comments' && (
                        <CommentList task={task} />
                      )}
                      {activeTab === 'history' && (
                        <HistoryList task={task} />
                      )}
                    </div>
                  </>
                )}

                {/* Typing Indicator */}
                {typingUsersForTask.length > 0 && (
                  <div className="mt-4 text-sm text-text-lunar flex items-center gap-2">
                    <div className="typing-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                    <span>
                      {typingUsersForTask.map((t) => t.username).join(', ')}{' '}
                      {typingUsersForTask.length === 1 ? 'is' : 'are'} typing...
                    </span>
                  </div>
                )}
              </div>

              {/* Sidebar */}
              <div className="w-72 bg-nebula-deep/50 p-4 border-l border-[var(--border-subtle)] overflow-y-auto">
                <div className="space-y-4">
                  {/* Status */}
                  <Select
                    label="Status"
                    options={COLUMNS.map((c) => ({ value: c.id, label: c.title }))}
                    value={formData.column}
                    onChange={(e) =>
                      setFormData({ ...formData, column: e.target.value as ColumnId })
                    }
                  />

                  {/* Type */}
                  <Select
                    label="Type"
                    options={TASK_TYPES.map((t) => ({ value: t.value, label: t.label }))}
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as TaskType })
                    }
                  />

                  {/* Priority */}
                  <Select
                    label="Priority"
                    options={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))}
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: e.target.value as TaskPriority })
                    }
                  />

                  {/* Assignee */}
                  <Select
                    label="Assignee"
                    options={[
                      { value: '', label: 'Unassigned' },
                      ...onlineUsers.map((u) => ({ value: u.username, label: u.username })),
                    ]}
                    value={formData.assignee}
                    onChange={(e) =>
                      setFormData({ ...formData, assignee: e.target.value })
                    }
                  />

                  {/* Story Points */}
                  <Select
                    label="Story Points"
                    options={[
                      { value: '', label: 'None' },
                      ...STORY_POINTS.map((p) => ({ value: p.toString(), label: p.toString() })),
                    ]}
                    value={formData.storyPoints}
                    onChange={(e) =>
                      setFormData({ ...formData, storyPoints: e.target.value })
                    }
                  />

                  {/* Due Date */}
                  <Input
                    label="Due Date"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                  />

                  {/* Labels */}
                  <div>
                    <label className="block text-sm font-medium text-text-lunar mb-2">
                      Labels
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {LABELS.map((label) => (
                        <button
                          key={label}
                          onClick={() => handleLabelToggle(label)}
                          className={cn(
                            'px-2 py-1 text-xs rounded-full transition-all',
                            formData.labels.includes(label)
                              ? 'bg-aurora-start/20 text-aurora-start'
                              : 'bg-nebula-elevated text-text-lunar hover:text-text-stellar'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Meta Info (editing only) */}
                  {task && (
                    <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-text-dim">Reporter:</span>
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={generateAvatarUrl(task.reporter)}
                            name={task.reporter}
                            size="xs"
                          />
                          <span className="text-text-stellar">{task.reporter}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-text-dim">Created:</span>
                        <span className="text-text-lunar ml-2">
                          {formatDateTime(task.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-dim">Updated:</span>
                        <span className="text-text-lunar ml-2">
                          {formatDateTime(task.updatedAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-dim">Watchers:</span>
                        <span className="text-text-lunar ml-2">
                          {task.watchers.length}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                {!isCreatingTask && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleToggleWatch}
                      leftIcon={isWatching ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    >
                      {isWatching ? 'Unwatch' : 'Watch'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={handleDelete}
                      leftIcon={<Trash2 className="w-4 h-4" />}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={closeTaskModal}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  leftIcon={<Save className="w-4 h-4" />}
                  disabled={!formData.title.trim()}
                >
                  {isCreatingTask ? 'Create' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
