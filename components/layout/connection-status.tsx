'use client';

import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { useUIStore } from '@/stores/ui-store';
import { cn } from '@/lib/utils';

export function ConnectionStatus() {
  const connectionStatus = useUIStore((s) => s.connectionStatus);

  const config = {
    connected: {
      icon: Wifi,
      color: 'text-success',
      bg: 'bg-success/10',
      border: 'border-success/20',
      label: 'Connected',
    },
    disconnected: {
      icon: WifiOff,
      color: 'text-danger',
      bg: 'bg-danger/10',
      border: 'border-danger/20',
      label: 'Disconnected',
    },
    connecting: {
      icon: Loader2,
      color: 'text-warning',
      bg: 'bg-warning/10',
      border: 'border-warning/20',
      label: 'Connecting...',
    },
    error: {
      icon: WifiOff,
      color: 'text-danger',
      bg: 'bg-danger/10',
      border: 'border-danger/20',
      label: 'Connection Error',
    },
  };

  const status = config[connectionStatus];
  const Icon = status.icon;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm',
        status.bg,
        status.border,
        status.color
      )}
    >
      <Icon
        className={cn(
          'w-4 h-4',
          connectionStatus === 'connecting' && 'animate-spin'
        )}
      />
      <span className="font-medium">{status.label}</span>
    </div>
  );
}
