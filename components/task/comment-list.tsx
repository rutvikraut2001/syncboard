'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send } from 'lucide-react';
import { Button, Textarea } from '@/components/ui';
import { Avatar } from '@/components/ui/avatar';
import { Task } from '@/types';
import { useSocketContext } from '@/providers/socket-provider';
import { formatRelativeTime, generateAvatarUrl } from '@/lib/utils';

interface CommentListProps {
  task: Task;
}

export function CommentList({ task }: CommentListProps) {
  const [newComment, setNewComment] = useState('');
  const { emit } = useSocketContext();

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    emit('comment:add', { taskId: task.id, content: newComment.trim() });
    setNewComment('');
  };

  return (
    <div>
      {/* Comment List */}
      <div className="space-y-4 mb-4 max-h-[300px] overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {task.comments.length === 0 ? (
            <p className="text-text-dim text-sm text-center py-4">
              No comments yet
            </p>
          ) : (
            task.comments.map((comment) => (
              <motion.div
                key={comment.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <Avatar
                  src={generateAvatarUrl(comment.username)}
                  name={comment.username}
                  size="sm"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-text-stellar text-sm">
                      {comment.username}
                    </span>
                    <span className="text-xs text-text-dim">
                      {formatRelativeTime(comment.timestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-text-lunar bg-nebula-deep p-3 rounded-[var(--radius-md)] rounded-tl-none">
                    {comment.content}
                  </p>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Add Comment */}
      <div className="space-y-2">
        <Textarea
          placeholder="Write a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          rows={3}
        />
        <div className="flex justify-end">
          <Button
            onClick={handleAddComment}
            disabled={!newComment.trim()}
            leftIcon={<Send className="w-4 h-4" />}
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
