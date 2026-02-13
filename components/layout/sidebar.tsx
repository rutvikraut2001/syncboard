'use client';

import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  MessageSquare,
  Activity,
  Keyboard,
  LogOut,
  Rocket,
  FolderKanban,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useUIStore } from '@/stores/ui-store';
import { useUserStore } from '@/stores/user-store';
import { useBoardStore } from '@/stores/board-store';

interface SidebarButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  isActive?: boolean;
  badge?: number;
  isDark: boolean;
}

function SidebarButton({
  icon,
  label,
  onClick,
  isActive,
  badge,
  isDark,
}: SidebarButtonProps) {
  const activeStyle = isDark
    ? { backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#6366f1' }
    : { backgroundColor: 'rgba(79, 70, 229, 0.1)', color: '#4f46e5' };

  const inactiveStyle = isDark
    ? { color: '#94a3b8' }
    : { color: '#475569' };

  const tooltipStyle = isDark
    ? { backgroundColor: '#242432', color: '#ffffff' }
    : { backgroundColor: '#ffffff', color: '#0f172a', border: '1px solid #e2e8f0' };

  return (
    <button
      onClick={onClick}
      className="relative w-12 h-12 flex items-center justify-center rounded-[var(--radius-md)] transition-all duration-200 group"
      style={isActive ? activeStyle : inactiveStyle}
    >
      {icon}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-[10px] font-bold bg-danger text-white rounded-full">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
      <span
        className="absolute left-full ml-3 px-2 py-1 text-xs rounded-[var(--radius-sm)] whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50"
        style={tooltipStyle}
      >
        {label}
      </span>
    </button>
  );
}

export function Sidebar() {
  const {
    theme,
    isChatOpen,
    isActivityOpen,
    toggleChat,
    toggleActivity,
    openShortcutsModal,
  } = useUIStore();
  const router = useRouter();
  const logout = useUserStore((s) => s.logout);
  const unreadMessages = useBoardStore((s) => s.unreadMessages);
  const reset = useBoardStore((s) => s.reset);

  const isDark = theme === 'dark';

  const handleLogout = () => {
    reset();
    logout();
    signOut({ callbackUrl: '/login' });
  };

  const handleGoToProjects = () => {
    router.push('/dashboard');
  };

  const sidebarStyle = isDark
    ? { backgroundColor: '#12121a', borderColor: 'rgba(255, 255, 255, 0.06)' }
    : { backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.1)' };

  return (
    <motion.aside
      initial={{ x: -80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="fixed left-0 top-0 bottom-0 w-16 flex flex-col items-center py-4 z-50 border-r"
      style={sidebarStyle}
    >
      {/* Logo */}
      <div className="mb-6">
        <div className="w-10 h-10 rounded-[var(--radius-md)] aurora-gradient flex items-center justify-center">
          <Rocket className="w-5 h-5 text-white" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col items-center gap-2">
        <SidebarButton
          icon={<FolderKanban className="w-5 h-5" />}
          label="Projects"
          onClick={handleGoToProjects}
          isDark={isDark}
        />

        <SidebarButton
          icon={<LayoutDashboard className="w-5 h-5" />}
          label="Board"
          onClick={() => {
            if (isChatOpen) toggleChat();
            if (isActivityOpen) toggleActivity();
          }}
          isActive={!isChatOpen && !isActivityOpen}
          isDark={isDark}
        />

        <SidebarButton
          icon={<MessageSquare className="w-5 h-5" />}
          label="Chat"
          onClick={toggleChat}
          isActive={isChatOpen}
          badge={unreadMessages}
          isDark={isDark}
        />

        <SidebarButton
          icon={<Activity className="w-5 h-5" />}
          label="Activity"
          onClick={toggleActivity}
          isActive={isActivityOpen}
          isDark={isDark}
        />

        <div
          className="w-8 h-px my-2"
          style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}
        />

        <SidebarButton
          icon={<Keyboard className="w-5 h-5" />}
          label="Shortcuts"
          onClick={openShortcutsModal}
          isDark={isDark}
        />
      </nav>

      {/* Logout */}
      <div className="mt-auto">
        <SidebarButton
          icon={<LogOut className="w-5 h-5" />}
          label="Leave Board"
          onClick={handleLogout}
          isDark={isDark}
        />
      </div>
    </motion.aside>
  );
}
