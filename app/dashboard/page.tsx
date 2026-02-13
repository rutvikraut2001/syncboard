'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  UserPlus,
  FolderKanban,
  Users,
  ListTodo,
  Clock,
  LogOut,
  Rocket,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useUIStore } from '@/stores/ui-store';
import { useUserStore } from '@/stores/user-store';
import { useBoardStore } from '@/stores/board-store';
import { formatRelativeTime, getInitials } from '@/lib/utils';

interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  inviteCode: string;
  updatedAt: string;
  owner: { id: string; name: string; avatar: string | null };
  _count: { tasks: number; members: number };
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const theme = useUIStore((s) => s.theme);
  const setBoardId = useUserStore((s) => s.setBoardId);
  const resetBoard = useBoardStore((s) => s.reset);

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const isDark = theme === 'dark';

  // Clear boardId on mount to avoid stale socket connections
  useEffect(() => {
    resetBoard();
  }, [resetBoard]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleProjectClick = (project: Project) => {
    setBoardId(project.slug);
    router.push(`/board/${project.slug}`);
  };

  const handleLogout = () => {
    resetBoard();
    signOut({ callbackUrl: '/login' });
  };

  const pageStyle = isDark
    ? { backgroundColor: '#0a0a0f' }
    : { backgroundColor: '#f8fafc' };

  const cardStyle = isDark
    ? { backgroundColor: '#12121a', borderColor: 'rgba(255, 255, 255, 0.06)' }
    : { backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.1)' };

  const headerStyle = isDark
    ? { backgroundColor: '#12121a', borderColor: 'rgba(255, 255, 255, 0.06)' }
    : { backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.1)' };

  return (
    <div className="min-h-screen" style={pageStyle}>
      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b px-6 py-3 flex items-center justify-between"
        style={headerStyle}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg aurora-gradient flex items-center justify-center">
            <Rocket className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-text-stellar">SyncBoard</span>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ backgroundColor: '#6366f1' }}
            >
              {session?.user?.name ? getInitials(session.user.name) : '?'}
            </div>
            <span className="text-sm text-text-stellar hidden sm:inline">
              {session?.user?.name}
            </span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Sign out">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Title & Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-text-stellar">Projects</h1>
            <p className="text-sm text-text-lunar mt-1">
              Manage your task boards and collaborate with your team
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={() => setShowJoinModal(true)}
            >
              Join Project
            </Button>
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowCreateModal(true)}
            >
              Create Project
            </Button>
          </div>
        </div>

        {/* Project Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-text-lunar">Loading projects...</div>
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            onCreateClick={() => setShowCreateModal(true)}
            onJoinClick={() => setShowJoinModal(true)}
            isDark={isDark}
            cardStyle={cardStyle}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {projects.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={i}
                  isDark={isDark}
                  cardStyle={cardStyle}
                  onClick={() => handleProjectClick(project)}
                  isOwner={session?.user?.id === project.owner.id}
                  onCodeRegenerated={fetchProjects}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Modals */}
      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={fetchProjects}
      />
      <JoinProjectModal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoined={fetchProjects}
      />
    </div>
  );
}

// ── Empty State ──

function EmptyState({
  onCreateClick,
  onJoinClick,
  isDark,
  cardStyle,
}: {
  onCreateClick: () => void;
  onJoinClick: () => void;
  isDark: boolean;
  cardStyle: React.CSSProperties;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 border rounded-2xl"
      style={cardStyle}
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
        style={{
          backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.1)',
        }}
      >
        <FolderKanban className="w-8 h-8 text-indigo-500" />
      </div>
      <h3 className="text-lg font-semibold text-text-stellar mb-1">No projects yet</h3>
      <p className="text-sm text-text-lunar mb-6 text-center max-w-sm">
        Create your first project or join an existing one with an invite code.
      </p>
      <div className="flex gap-3">
        <Button
          variant="outline"
          leftIcon={<UserPlus className="w-4 h-4" />}
          onClick={onJoinClick}
        >
          Join Project
        </Button>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={onCreateClick}>
          Create Project
        </Button>
      </div>
    </motion.div>
  );
}

// ── Project Card ──

function ProjectCard({
  project,
  index,
  isDark,
  cardStyle,
  onClick,
  isOwner,
  onCodeRegenerated,
}: {
  project: Project;
  index: number;
  isDark: boolean;
  cardStyle: React.CSSProperties;
  onClick: () => void;
  isOwner: boolean;
  onCodeRegenerated: () => void;
}) {
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(project.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRegenerating(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/regenerate-code`, {
        method: 'POST',
      });
      if (res.ok) {
        onCodeRegenerated();
      }
    } catch (err) {
      console.error('Failed to regenerate code:', err);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="border rounded-xl p-5 cursor-pointer transition-all duration-200 hover:shadow-lg group"
      style={cardStyle}
      onClick={onClick}
      whileHover={{ y: -2 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm text-white"
            style={{
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            }}
          >
            {getInitials(project.name)}
          </div>
          <div>
            <h3 className="font-semibold text-text-stellar group-hover:text-indigo-400 transition-colors">
              {project.name}
            </h3>
            <p className="text-xs text-text-dim">by {project.owner.name}</p>
          </div>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <p className="text-sm text-text-lunar mb-3 line-clamp-2">
          {project.description}
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-text-dim mb-3">
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          {project._count.members} {project._count.members === 1 ? 'member' : 'members'}
        </span>
        <span className="flex items-center gap-1">
          <ListTodo className="w-3.5 h-3.5" />
          {project._count.tasks} {project._count.tasks === 1 ? 'task' : 'tasks'}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {formatRelativeTime(project.updatedAt)}
        </span>
      </div>

      {/* Invite Code Section */}
      <div
        className="pt-3 border-t flex items-center justify-between"
        style={{
          borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {showInvite ? (
          <div className="flex items-center gap-2 w-full">
            <code
              className="text-xs px-2 py-1 rounded flex-1 font-mono"
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
                color: isDark ? '#c4b5fd' : '#6366f1',
              }}
            >
              {project.inviteCode}
            </code>
            <button
              onClick={handleCopyCode}
              className="p-1.5 rounded-md hover:bg-nebula-elevated transition-colors"
              title="Copy invite code"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-green-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-text-dim" />
              )}
            </button>
            {isOwner && (
              <button
                onClick={handleRegenerate}
                className="p-1.5 rounded-md hover:bg-nebula-elevated transition-colors"
                title="Regenerate invite code"
                disabled={isRegenerating}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-text-dim ${isRegenerating ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowInvite(true);
            }}
            className="text-xs text-text-dim hover:text-indigo-400 transition-colors flex items-center gap-1"
          >
            <Copy className="w-3 h-3" />
            Show invite code
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ── Create Project Modal ──

function CreateProjectModal({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to create project');
        return;
      }

      setName('');
      setDescription('');
      onClose();
      onCreated();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Project" size="sm">
      {error && (
        <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg flex items-center gap-2 text-danger text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Project Name"
          placeholder="e.g. Marketing Website"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          autoFocus
        />
        <div>
          <label className="block text-sm font-medium mb-1.5 text-[var(--text-lunar)]">
            Description (optional)
          </label>
          <textarea
            placeholder="What's this project about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-[var(--nebula-surface)] border border-[var(--border-default)] text-text-stellar placeholder:text-text-dim text-sm resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading} leftIcon={<Plus className="w-4 h-4" />}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Join Project Modal ──

function JoinProjectModal({
  isOpen,
  onClose,
  onJoined,
}: {
  isOpen: boolean;
  onClose: () => void;
  onJoined: () => void;
}) {
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!inviteCode.trim()) {
      setError('Please enter an invite code');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/projects/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to join project');
        return;
      }

      setInviteCode('');
      onClose();
      onJoined();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Join Project" size="sm">
      {error && (
        <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg flex items-center gap-2 text-danger text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Invite Code"
          placeholder="Enter the invite code"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
          required
          autoFocus
        />
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isLoading}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Join
          </Button>
        </div>
      </form>
    </Modal>
  );
}
