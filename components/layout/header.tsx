'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, Wifi, WifiOff, Loader2 } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { AvatarStack } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useBoardStore } from '@/stores/board-store';
import { useUIStore } from '@/stores/ui-store';
import { useUserStore } from '@/stores/user-store';
import { generateAvatarUrl, debounce } from '@/lib/utils';

export function Header() {
  const [searchValue, setSearchValue] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const { onlineUsers, setFilter } = useBoardStore();
  const { connectionStatus, openCreateTaskModal, theme } = useUIStore();
  const { boardId } = useUserStore();
  const isDark = theme === 'dark';

  // Debounced search
  useEffect(() => {
    const debouncedSearch = debounce((value: string) => {
      setFilter('search', value);
    }, 300);

    debouncedSearch(searchValue);
  }, [searchValue, setFilter]);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const avatars = onlineUsers.map((user) => ({
    src: generateAvatarUrl(user.username),
    name: user.username,
    color: user.color,
  }));

  const statusConfig = {
    connected: {
      icon: Wifi,
      color: 'text-success',
      bgColor: 'bg-success',
      label: 'Connected',
    },
    disconnected: {
      icon: WifiOff,
      color: 'text-danger',
      bgColor: 'bg-danger',
      label: 'Disconnected',
    },
    connecting: {
      icon: Loader2,
      color: 'text-warning',
      bgColor: 'bg-warning',
      label: 'Connecting...',
    },
    error: {
      icon: WifiOff,
      color: 'text-danger',
      bgColor: 'bg-danger',
      label: 'Error',
    },
  };

  const status = statusConfig[connectionStatus];

  const headerStyle = isDark
    ? { backgroundColor: 'rgba(18, 18, 26, 0.8)', borderColor: 'rgba(255, 255, 255, 0.06)' }
    : { backgroundColor: 'rgba(255, 255, 255, 0.9)', borderColor: 'rgba(0, 0, 0, 0.1)' };

  const statusPillStyle = isDark
    ? { backgroundColor: '#1a1a25' }
    : { backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0' };

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="h-16 backdrop-blur-md border-b flex items-center justify-between px-6"
      style={headerStyle}
    >
      {/* Left: Breadcrumb */}
      <div className="flex items-center gap-3">
        <nav className="flex items-center gap-2 text-sm">
          <span style={{ color: isDark ? '#475569' : '#94a3b8' }}>Projects</span>
          <span style={{ color: isDark ? '#475569' : '#94a3b8' }}>/</span>
          <span style={{ color: isDark ? '#ffffff' : '#0f172a', fontWeight: 500 }}>{boardId}</span>
        </nav>

        {/* Connection Status */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={statusPillStyle}>
          <div
            className={`w-2 h-2 rounded-full ${status.bgColor} ${
              connectionStatus === 'connecting' ? 'animate-pulse' : ''
            }`}
          />
          <span className={`text-xs font-medium ${status.color}`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-md mx-8">
        <div className="relative">
          <Input
            ref={searchRef}
            placeholder="Search tasks... (Press /)"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="bg-nebula-surface/50"
          />
        </div>
      </div>

      {/* Right: Users + Theme + Create */}
      <div className="flex items-center gap-4">
        {/* Online Users */}
        {avatars.length > 0 && <AvatarStack avatars={avatars} max={5} />}

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Create Task Button */}
        <Button
          onClick={openCreateTaskModal}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create Task
        </Button>
      </div>
    </motion.header>
  );
}
