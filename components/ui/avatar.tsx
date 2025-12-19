'use client';

import { useState } from 'react';
import { cn, getInitials } from '@/lib/utils';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  borderColor?: string;
  className?: string;
  showTooltip?: boolean;
}

const sizes = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({
  src,
  name,
  size = 'md',
  borderColor,
  className,
  showTooltip = false,
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const initials = getInitials(name);

  return (
    <div className={cn('relative group', showTooltip && 'tooltip')}>
      <div
        className={cn(
          'relative rounded-full overflow-hidden bg-nebula-elevated flex items-center justify-center font-medium text-text-stellar border-2',
          sizes[size],
          className
        )}
        style={{ borderColor: borderColor || 'var(--border-default)' }}
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={name}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {showTooltip && (
        <div className="tooltip-content">{name}</div>
      )}
    </div>
  );
}

interface AvatarStackProps {
  avatars: Array<{ src?: string; name: string; color?: string }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function AvatarStack({ avatars, max = 4, size = 'sm' }: AvatarStackProps) {
  const visible = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <div className="flex -space-x-2">
      {visible.map((avatar, index) => (
        <Avatar
          key={index}
          src={avatar.src}
          name={avatar.name}
          size={size}
          borderColor={avatar.color}
          showTooltip
          className="ring-2 ring-nebula-void"
        />
      ))}
      {remaining > 0 && (
        <div
          className={cn(
            'relative rounded-full bg-nebula-elevated flex items-center justify-center font-medium text-text-lunar border-2 border-nebula-void ring-2 ring-nebula-void',
            sizes[size]
          )}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}
