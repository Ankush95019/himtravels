'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  /** Optional group heading; consecutive options with the same group share a header. */
  group?: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  size?: 'default' | 'sm';
  id?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Custom animated dropdown replacing native <select>:
 * spring popover panel, grouped headings, check on the selected
 * option, full keyboard support (arrows / enter / escape), closes on
 * outside click. Respects prefers-reduced-motion.
 */
export function Select({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  icon: Icon,
  iconClassName,
  size = 'default',
  id,
  ariaLabel,
  className,
  disabled,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && highlight >= 0) {
      itemRefs.current[highlight]?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, highlight]);

  const openPanel = () => {
    if (disabled) return;
    const idx = options.findIndex((o) => o.value === value);
    setHighlight(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  const choose = (opt: SelectOption) => {
    onChange(opt.value);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const opt = options[highlight];
      if (opt) choose(opt);
    }
  };

  let lastGroup: string | undefined;

  return (
    <div ref={rootRef} className={cn('search-field relative', className)}>
      {Icon && (
        <Icon
          aria-hidden
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-brand-600',
            iconClassName,
          )}
        />
      )}
      <button
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openPanel())}
        onKeyDown={onKeyDown}
        className={cn(
          'input-field flex items-center justify-between gap-2 text-left transition-all duration-200',
          size === 'sm' ? 'py-2 pr-8 text-sm' : 'py-3.5 pr-10 text-[15px]',
          Icon && (size === 'sm' ? 'pl-9' : 'pl-10'),
          open && 'border-brand-500 ring-4 ring-brand-100',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className={cn('truncate', selected ? 'text-ink-900' : 'text-[#8A9692]')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'h-4 w-4 flex-none text-[#8A9692] transition-transform duration-300',
            open && 'rotate-180 text-brand-600',
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: reduce ? 0 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : -6, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={cn(
              'absolute left-0 top-full z-50 mt-2 origin-top overflow-hidden rounded-2xl border border-[#E3DED2] bg-white shadow-lift ring-1 ring-black/5',
              size === 'sm' ? 'min-w-[10rem]' : 'right-0 w-full min-w-full',
            )}
          >
            <div className="scrollbar-thin max-h-64 overflow-y-auto p-1.5">
              {options.map((opt, i) => {
                const showGroup = opt.group && opt.group !== lastGroup;
                lastGroup = opt.group;
                const isSelected = opt.value === value;
                return (
                  <div key={`${opt.value}-${i}`}>
                    {showGroup && (
                      <p className="px-2.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-brand-600">
                        {opt.group}
                      </p>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      ref={(el) => {
                        itemRefs.current[i] = el;
                      }}
                      onMouseEnter={() => setHighlight(i)}
                      onClick={() => choose(opt)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors duration-150',
                        i === highlight && 'bg-brand-50',
                        isSelected ? 'font-semibold text-brand-800' : 'text-ink-900',
                      )}
                    >
                      <span className="flex-1 truncate">{opt.label}</span>
                      {isSelected && <Check className="h-4 w-4 flex-none text-brand-600" aria-hidden />}
                    </button>
                  </div>
                );
              })}
              {options.length === 0 && (
                <p className="px-3 py-3 text-sm text-[#8A9692]">No options available</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
