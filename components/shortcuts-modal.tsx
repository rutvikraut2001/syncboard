'use client';

import { Modal } from '@/components/ui';
import { useUIStore } from '@/stores/ui-store';

const shortcuts = [
  { key: '/', description: 'Focus search' },
  { key: '?', description: 'Show shortcuts' },
  { key: 'C', description: 'Create new task' },
  { key: 'M', description: 'Filter to My Tasks' },
  { key: 'O', description: 'Filter to Overdue' },
  { key: 'X', description: 'Clear all filters' },
  { key: 'Esc', description: 'Close modal/panel' },
];

export function ShortcutsModal() {
  const { isShortcutsModalOpen, closeShortcutsModal } = useUIStore();

  return (
    <Modal
      isOpen={isShortcutsModalOpen}
      onClose={closeShortcutsModal}
      title="Keyboard Shortcuts"
      size="sm"
    >
      <div className="space-y-3 mt-4">
        {shortcuts.map((shortcut) => (
          <div
            key={shortcut.key}
            className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0"
          >
            <span className="text-text-lunar">{shortcut.description}</span>
            <kbd className="px-3 py-1.5 bg-nebula-deep text-text-stellar text-sm font-mono rounded-[var(--radius-sm)] border border-[var(--border-default)]">
              {shortcut.key}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}
