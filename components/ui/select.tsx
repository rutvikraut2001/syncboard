'use client';

import { forwardRef, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  variant?: 'default' | 'compact';
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, id, variant = 'default', ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s/g, '-');
    const isCompact = variant === 'compact';

    return (
      <div className={cn(isCompact ? 'inline-block' : 'w-full')}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium mb-1.5 text-[var(--text-lunar)]"
          >
            {label}
          </label>
        )}
        <div className={cn('relative', isCompact ? 'inline-block' : 'w-full')}>
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'block w-full rounded-lg font-medium',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500/20',
              isCompact ? 'h-9 text-sm min-w-[140px] pr-8 pl-3' : 'h-11 text-base pr-10 pl-3.5',
              error && 'border-red-500',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option, index) => (
              <option key={`${option.value}-${index}`} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className={cn(
              'absolute top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-lunar)]',
              isCompact ? 'right-2 w-4 h-4' : 'right-3 w-5 h-5'
            )}
          />
        </div>
        {error && (
          <p className="mt-1 text-xs text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
