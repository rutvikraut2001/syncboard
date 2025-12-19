'use client';

import { forwardRef, InputHTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, checked, ...props }, ref) => {
    const checkboxId = id || label?.toLowerCase().replace(/\s/g, '-');

    return (
      <label
        htmlFor={checkboxId}
        className={cn('inline-flex items-center gap-2 cursor-pointer', className)}
      >
        <div className="relative">
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            checked={checked}
            className="sr-only peer"
            {...props}
          />
          <div
            className={cn(
              'w-5 h-5 border-2 rounded-[var(--radius-sm)] transition-all duration-150',
              'border-[var(--border-default)] bg-nebula-deep',
              'peer-checked:border-aurora-start peer-checked:bg-aurora-start',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-aurora-start/20'
            )}
          >
            <motion.div
              initial={false}
              animate={{
                scale: checked ? 1 : 0,
                opacity: checked ? 1 : 0,
              }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center w-full h-full"
            >
              <Check className="w-3 h-3 text-white" strokeWidth={3} />
            </motion.div>
          </div>
        </div>
        {label && (
          <span className="text-sm text-text-stellar select-none">{label}</span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
