'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Wifi, WifiOff, Loader2, LogOut, User, ChevronDown } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import { Button, Input } from '@/components/ui';
import { Avatar, AvatarStack } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useBoardStore } from '@/stores/board-store';
import { useUIStore } from '@/stores/ui-store';
import { useUserStore } from '@/stores/user-store';
import { generateAvatarUrl, debounce } from '@/lib/utils';

export function Header() {
  const [searchValue, setSearchValue] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { data: session } = useSession();

  const { onlineUsers, setFilter } = useBoardStore();
  const { connectionStatus, openCreateTaskModal, theme } = useUIStore();
  const { boardId, username } = useUserStore();
  const isDark = theme === 'dark';

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

      {/* Right: Users + Theme + User Menu + Create */}
      <div className="flex items-center gap-4">
        {/* Online Users */}
        {avatars.length > 0 && <AvatarStack avatars={avatars} max={5} />}

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg transition-colors hover:bg-nebula-elevated"
          >
            <Avatar
              src={session?.user?.image || generateAvatarUrl(session?.user?.name || username || '')}
              name={session?.user?.name || username || 'User'}
              size="sm"
            />
            <span className="text-sm font-medium text-text-stellar hidden md:inline">
              {session?.user?.name || username || 'Guest'}
            </span>
            <ChevronDown className="w-4 h-4 text-text-lunar" />
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 top-full mt-2 w-64 rounded-lg shadow-xl border overflow-hidden z-50"
                style={{
                  backgroundColor: isDark ? '#1e1e2e' : '#ffffff',
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                }}
              >
                {/* User Info */}
                <div className="p-4 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={session?.user?.image || generateAvatarUrl(session?.user?.name || username || '')}
                      name={session?.user?.name || username || 'User'}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-stellar truncate">
                        {session?.user?.name || username || 'Guest'}
                      </p>
                      {session?.user?.email && (
                        <p className="text-xs text-text-dim truncate">
                          {session.user.email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="p-2">
                  {session ? (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        signOut({ callbackUrl: '/login' });
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors hover:bg-danger/10 text-danger"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <a
                      href="/login"
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors hover:bg-aurora-start/10 text-aurora-start"
                    >
                      <User className="w-4 h-4" />
                      <span>Sign In</span>
                    </a>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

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
