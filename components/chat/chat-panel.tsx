'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, X } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { Avatar } from '@/components/ui/avatar';
import { useBoardStore } from '@/stores/board-store';
import { useUIStore } from '@/stores/ui-store';
import { useSocketContext } from '@/providers/socket-provider';
import { formatRelativeTime, generateAvatarUrl } from '@/lib/utils';

export function ChatPanel() {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { chatMessages, clearUnread } = useBoardStore();
  const { closeChat } = useUIStore();
  const { emit } = useSocketContext();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Clear unread on mount
  useEffect(() => {
    clearUnread();
  }, [clearUnread]);

  const handleSend = () => {
    if (!message.trim()) return;
    emit('chat:message', message.trim());
    setMessage('');
  };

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
        <h3 className="font-semibold text-text-stellar">Team Chat</h3>
        <button
          onClick={closeChat}
          className="p-1.5 text-text-lunar hover:text-text-stellar hover:bg-nebula-elevated rounded-[var(--radius-sm)] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 ? (
          <div className="text-center text-text-dim text-sm py-8">
            No messages yet. Start the conversation!
          </div>
        ) : (
          chatMessages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-3"
            >
              <Avatar
                src={generateAvatarUrl(msg.username)}
                name={msg.username}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-stellar text-sm">
                    {msg.username}
                  </span>
                  <span className="text-xs text-text-dim">
                    {formatRelativeTime(msg.timestamp)}
                  </span>
                </div>
                <p className="text-sm text-text-lunar mt-1 break-words">
                  {msg.content}
                </p>
              </div>
            </motion.div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-[var(--border-subtle)]">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!message.trim()}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
