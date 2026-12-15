'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

interface AnchorPos {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  flip: boolean;
}

/**
 * Custom animated dropdown replacing native selects.
 * The panel is rendered in a portal with fixed positioning anchored
 * to the trigger, so it can never be clipped by overflow-hidden
 * ancestors (hero blobs, cards) or covered by later sections
 * (route ticker). It flips above the trigger near the viewport
 * bottom and repositions on scroll/resize. Keyboard accessible,
 * theme-aware (light + dark). Respects prefers-reduced-motion.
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
  const [pos, setPos] = useState<AnchorPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const selected = options.find((o) => o.value === value);

  // Anchor the portal panel to the trigger; keep it in sync on scroll/resize.
  useEffect(() => {
    if (!open) return;
    const update = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const minW = Math.min(Math.max(r.width, size === 'sm' ? 170 : r.width), vw - 16);
      const left = Math.max(8, Math.min(r.left, vw - 8 - minW));
      const needed = 300;
      const flip = vh - r.bottom < needed && r.top > vh - r.bottom;
      setPos(
        flip
          ? { bottom: vh - r.top + 8, left, minWidth: minW, flip }
          : { top: r.bottom + 8, left, minWidth: minW, flip },
      );
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, size]);

  // Outside click (portal panel counts as inside) + Escape handled in keydown.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (
        rootRef.current?.contains(t) ||
        panelRef.current?.contains(t) ||
        btnRef.current?.contains(t)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);

  // Panel width is content-driven (max-content); if it would overflow
  // the right edge, shift it left so the full text stays readable.
  useEffect(() => {
    if (!open || !pos) return;
    const panel = panelRef.current;
    if (!panel) return;
    const vw = window.innerWidth;
    const pw = panel.offsetWidth;
    const maxLeft = vw - 8 - pw;
    if (pos.left > maxLeft) {
      setPos((p) => (p ? { ...p, left: Math.max(8, maxLeft) } : p));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pos?.top, pos?.bottom]);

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
    btnRef.current?.focus();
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
      setHighlight((h) => (options.length ? (h + 1) % options.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (options.length ? (h - 1 + options.length) % options.length : -1));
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
            'pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-brand-600 dark:text-brand-300',
            iconClassName,
          )}
        />
      )}
      <button
        type="button"
        ref={btnRef}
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
          open && 'border-brand-500 ring-4 ring-brand-100 dark:ring-brand-500/20',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span title={selected ? selected.label : undefined} className={cn('truncate', selected ? 'text-[var(--fg)]' : 'text-[#8A9692] dark:text-[#7E938A]')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'h-4 w-4 flex-none text-[#8A9692] transition-transform duration-300',
            open && 'rotate-180 text-brand-600 dark:text-brand-300',
          )}
        />
      </button>

      {mounted && createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={panelRef}
              role="listbox"
              aria-label={ariaLabel}
              initial={{ opacity: 0, y: reduce ? 0 : pos.flip ? 6 : -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduce ? 0 : pos.flip ? 6 : -6, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              style={{
                position: 'fixed',
                top: pos.top,
                bottom: pos.bottom,
                left: pos.left,
                width: 'max-content',
                minWidth: pos.minWidth,
                maxWidth: 'calc(100vw - 16px)',
                zIndex: 130,
                transformOrigin: pos.flip ? 'bottom left' : 'top left',
              }}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] shadow-lift ring-1 ring-black/5 dark:ring-white/10"
            >
              <div className="scrollbar-thin max-h-64 overflow-y-auto p-1.5">
                {options.map((opt, i) => {
                  const showGroup = opt.group && opt.group !== lastGroup;
                  lastGroup = opt.group;
                  const isSelected = opt.value === value;
                  return (
                    <div key={`${opt.value}-${i}`}>
                      {showGroup && (
                        <p className="px-2.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300">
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
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setHighlight(i)}
                        onClick={() => choose(opt)}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors duration-150',
                          i === highlight && 'bg-brand-50 dark:bg-white/[0.08]',
                          isSelected
                            ? 'font-semibold text-brand-800 dark:text-brand-200'
                            : 'text-[var(--fg)]',
                        )}
                      >
                        <span className="flex-1 break-words leading-snug">{opt.label}</span>
                        {isSelected && <Check className="h-4 w-4 flex-none text-brand-600 dark:text-brand-300" aria-hidden />}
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
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
