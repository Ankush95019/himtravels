'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, type MotionStyle } from 'framer-motion';
import { CalendarClock, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const TIME_SLOTS: string[] = [];
for (let h = 0; h < 24; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:00`);
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:30`);
}

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());

function parseKey(key: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(key || '');
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
}

function fmtTime(hhmm: string): string {
  const [h, mi] = hhmm.split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const d = new Date();
  d.setHours(h || 0, mi || 0, 0, 0);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function fmtDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function fmtDate(key: string): string {
  const p = parseKey(key);
  if (!p) return key;
  const d = new Date(p.y, p.m, p.d);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ------------------------------------------------------------------ */
/* anchored portal popover behaviour                                   */
/* Panels render in a portal (fixed) so overflow-hidden ancestors    */
/* and later sections can never clip or cover them.                  */
/* ------------------------------------------------------------------ */

interface AnchorPos {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  flip: boolean;
}

function useAnchoredPopover(onOpen: () => void, neededHeight: number, panelWidth: number) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<AnchorPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Anchor + keep anchored on scroll/resize while open.
  useEffect(() => {
    if (!open) return;
    const update = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(panelWidth, vw - 16);
      const left = Math.max(8, Math.min(r.left, vw - 8 - w));
      const flip = vh - r.bottom < neededHeight && r.top > vh - r.bottom;
      setPos(
        flip
          ? { bottom: vh - r.top + 8, left, width: w, flip }
          : { top: r.bottom + 8, left, width: w, flip },
      );
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, neededHeight, panelWidth]);

  // Outside click (portal panel counts as inside) + Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || panelRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) onOpen();
    setOpen((v) => !v);
  };

  return { open, setOpen, pos, rootRef, btnRef, panelRef, toggle, reduce, mounted };
}

function panelStyle(pos: AnchorPos): MotionStyle {
  return {
    position: 'fixed',
    top: pos.top,
    bottom: pos.bottom,
    left: pos.left,
    width: pos.width,
    zIndex: 130,
    transformOrigin: pos.flip ? 'bottom left' : 'top left',
  };
}

const panelClass =
  'overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] shadow-lift ring-1 ring-black/5 dark:ring-white/10';

/* ------------------------------------------------------------------ */
/* calendar grid                                                       */
/* ------------------------------------------------------------------ */

interface Cursor {
  y: number;
  m: number;
  dir: number;
}

function CalendarGrid({
  cursor,
  selectedKey,
  minKey,
  onNavigate,
  onPick,
}: {
  cursor: Cursor;
  selectedKey: string;
  minKey: string;
  onNavigate: (dir: number) => void;
  onPick: (dayKey: string) => void;
}) {
  const { y, m } = cursor;
  const now = new Date();
  const monthDiff = (y - now.getFullYear()) * 12 + (m - now.getMonth());
  const firstOffset = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const tk = todayKey();

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          disabled={monthDiff <= 0}
          onClick={() => onNavigate(-1)}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6A66] transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:opacity-30 disabled:hover:bg-transparent dark:text-[#A9BDB3] dark:hover:bg-white/[0.08] dark:hover:text-brand-200"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </motion.button>
        <p className="font-display text-[15px] font-semibold text-[var(--fg)]" aria-live="polite">
          {MONTHS[m]} {y}
        </p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          disabled={monthDiff >= 11}
          onClick={() => onNavigate(1)}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6A66] transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:opacity-30 disabled:hover:bg-transparent dark:text-[#A9BDB3] dark:hover:bg-white/[0.08] dark:hover:text-brand-200"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </motion.button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 text-[11px] font-bold uppercase tracking-wide text-[#9AA79F]">{d}</span>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${y}-${m}`}
          initial={{ opacity: 0, x: cursor.dir * 26 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: cursor.dir * -26 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-7 gap-1"
        >
          {cells.map((day, i) => {
            if (day === null) return <span key={`x-${i}`} />;
            const dk = `${y}-${pad(m + 1)}-${pad(day)}`;
            const isSelected = dk === selectedKey;
            const disabled = dk < minKey;
            const isToday = dk === tk;
            return (
              <motion.button
                key={dk}
                type="button"
                disabled={disabled}
                whileTap={disabled ? undefined : { scale: 0.85 }}
                onClick={() => onPick(dk)}
                aria-label={fmtDate(dk)}
                aria-pressed={isSelected}
                className={cn(
                  'flex h-9 w-9 items-center justify-center justify-self-center rounded-full text-sm transition-all duration-200',
                  isSelected
                    ? 'bg-gradient-to-b from-brand-500 to-brand-700 font-bold text-white shadow-glow-brand'
                    : isToday
                      ? 'font-bold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-white/[0.08]'
                      : 'text-[var(--fg)] hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-white/[0.08] dark:hover:text-brand-200',
                  disabled && 'cursor-not-allowed text-[#C4CBC6] hover:bg-transparent hover:text-[#C4CBC6] dark:text-[#54655D] dark:hover:bg-transparent dark:hover:text-[#54655D]',
                )}
              >
                {day}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* time slot grid                                                      */
/* ------------------------------------------------------------------ */

function TimeSlots({
  value,
  onPick,
  className,
}: {
  value: string;
  onPick: (t: string) => void;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
    const box = scrollRef.current;
    if (el && box) box.scrollTo({ top: el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2 });
  }, []);

  return (
    <div ref={scrollRef} className={cn('scrollbar-thin overflow-y-auto', className)}>
      <div className="grid grid-cols-4 gap-1">
        {TIME_SLOTS.map((t) => {
          const sel = t === value;
          return (
            <button
              key={t}
              type="button"
              data-selected={sel || undefined}
              onClick={() => onPick(t)}
              aria-pressed={sel}
              className={cn(
                'rounded-lg px-1 py-1.5 text-xs font-medium transition-all duration-150 active:scale-95',
                sel
                  ? 'bg-gradient-to-b from-brand-500 to-brand-700 font-bold text-white shadow-glow-brand'
                  : 'bg-sand-100/70 text-[#43564F] hover:bg-brand-50 hover:text-brand-700 dark:bg-white/[0.06] dark:text-[#C9D8D0] dark:hover:bg-white/[0.12] dark:hover:text-brand-200',
              )}
            >
              {fmtTime(t)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* trigger button                                                      */
/* ------------------------------------------------------------------ */

function Trigger({
  id,
  display,
  placeholder,
  open,
  onToggle,
  icon: Icon,
  iconClassName,
  btnRef,
}: {
  id?: string;
  display: string | null;
  placeholder: string;
  open: boolean;
  onToggle: () => void;
  icon: LucideIcon;
  iconClassName?: string;
  btnRef?: RefObject<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      ref={btnRef}
      id={id}
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        'input-field relative flex items-center justify-between gap-2 py-3.5 pl-10 pr-10 text-left text-[15px] transition-all duration-200',
        open && 'border-brand-500 ring-4 ring-brand-100 dark:ring-brand-500/20',
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600 dark:text-brand-300',
          iconClassName,
        )}
      />
      <span title={display || undefined} className={cn('truncate', display ? 'text-[var(--fg)]' : 'text-[#8A9692] dark:text-[#7E938A]')}>
        {display || placeholder}
      </span>
      <ChevronDown
        aria-hidden
        className={cn(
          'absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9692] transition-transform duration-300',
          open && 'rotate-180 text-brand-600 dark:text-brand-300',
        )}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* DateTimePicker (calendar + time slots)                              */
/* ------------------------------------------------------------------ */

export function DateTimePicker({
  value,
  onChange,
  placeholder = 'Select date & time',
  minKey,
  id,
  iconClassName,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Earliest selectable day as yyyy-mm-dd (defaults to today). */
  minKey?: string;
  id?: string;
  iconClassName?: string;
  className?: string;
}) {
  const [draftDay, setDraftDay] = useState('');
  const [draftTime, setDraftTime] = useState('09:00');
  const [cursor, setCursor] = useState<Cursor>({ y: 2026, m: 0, dir: 1 });

  const resetDraft = () => {
    const p = parseKey(value);
    const day = p ? keyOf(new Date(p.y, p.m, p.d)) : todayKey();
    const t = /T(\d{2}:\d{2})/.exec(value)?.[1];
    setDraftDay(day);
    setDraftTime(t || '09:00');
    const base = p || { y: new Date().getFullYear(), m: new Date().getMonth() };
    setCursor({ y: base.y, m: base.m, dir: 1 });
  };

  const { open, setOpen, pos, rootRef, btnRef, panelRef, toggle, reduce, mounted } = useAnchoredPopover(resetDraft, 470, 330);
  const min = minKey || todayKey();

  const navigate = (dir: number) =>
    setCursor((c) => {
      const total = c.y * 12 + c.m + dir;
      return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12, dir };
    });

  const confirm = () => {
    onChange(`${draftDay}T${draftTime}`);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn('search-field relative', className)}>
      <Trigger
        id={id}
        icon={CalendarClock}
        iconClassName={iconClassName}
        display={value ? fmtDateTime(value) : null}
        placeholder={placeholder}
        open={open}
        onToggle={toggle}
        btnRef={btnRef}
      />
      {mounted && createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              style={panelStyle(pos)}
              role="dialog"
              aria-label="Choose date and time"
              className={cn(panelClass, 'p-4')}
            >
              <CalendarGrid
                cursor={cursor}
                selectedKey={draftDay}
                minKey={min}
                onNavigate={navigate}
                onPick={(dk) => { setDraftDay(dk); setCursor((c) => c); }}
              />
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300">
                  <Clock className="h-3.5 w-3.5" aria-hidden /> Time · {fmtTime(draftTime)}
                </p>
                <TimeSlots value={draftTime} onPick={setDraftTime} className="max-h-28 pr-1" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                {value && (
                  <button
                    type="button"
                    onClick={() => { onChange(''); setOpen(false); }}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    Clear
                  </button>
                )}
                <span className="flex-1" />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-[#D8D3C9] bg-transparent px-4 py-2 text-sm font-semibold text-[var(--fg)] transition-all hover:border-brand-300 hover:text-brand-700 active:scale-95 dark:border-white/20 dark:hover:text-brand-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-brand-500 to-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-glow-brand transition-all hover:brightness-110 active:scale-95"
                >
                  <Check className="h-4 w-4" aria-hidden /> Set
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DatePicker (calendar only, confirms on day pick)                    */
/* ------------------------------------------------------------------ */

export function DatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  minKey,
  id,
  iconClassName,
  className,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minKey?: string;
  id?: string;
  iconClassName?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const [cursor, setCursor] = useState<Cursor>({ y: 2026, m: 0, dir: 1 });

  const resetDraft = () => {
    const p = parseKey(value);
    const base = p || { y: new Date().getFullYear(), m: new Date().getMonth() };
    setCursor({ y: base.y, m: base.m, dir: 1 });
  };

  const { open, setOpen, pos, rootRef, btnRef, panelRef, toggle, reduce, mounted } = useAnchoredPopover(resetDraft, 390, 300);
  const min = minKey || todayKey();

  const navigate = (dir: number) =>
    setCursor((c) => {
      const total = c.y * 12 + c.m + dir;
      return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12, dir };
    });

  return (
    <div ref={rootRef} className={cn('search-field relative', className)}>
      <Trigger
        id={id}
        icon={CalendarDays}
        iconClassName={iconClassName}
        display={value ? fmtDate(value) : null}
        placeholder={ariaLabel || placeholder}
        open={open}
        onToggle={toggle}
        btnRef={btnRef}
      />
      {mounted && createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              style={panelStyle(pos)}
              role="dialog"
              aria-label="Choose date"
              className={cn(panelClass, 'p-4')}
            >
              <CalendarGrid
                cursor={cursor}
                selectedKey={value}
                minKey={min}
                onNavigate={navigate}
                onPick={(dk) => { onChange(dk); setOpen(false); }}
              />
              {value && (
                <div className="mt-3 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() => { onChange(''); setOpen(false); }}
                    className="rounded-xl px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    Clear date
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TimePicker (slot list only)                                         */
/* ------------------------------------------------------------------ */

export function TimePicker({
  value,
  onChange,
  placeholder = 'Select time',
  id,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  id?: string;
  className?: string;
}) {
  const { open, setOpen, pos, rootRef, btnRef, panelRef, toggle, reduce, mounted } = useAnchoredPopover(() => undefined, 320, 280);

  return (
    <div ref={rootRef} className={cn('search-field relative', className)}>
      <Trigger
        id={id}
        icon={Clock}
        display={value ? fmtTime(value) : null}
        placeholder={placeholder}
        open={open}
        onToggle={toggle}
        btnRef={btnRef}
      />
      {mounted && createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduce ? 0 : pos.flip ? 8 : -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              style={panelStyle(pos)}
              role="dialog"
              aria-label="Choose time"
              className={cn(panelClass, 'p-3')}
            >
              <TimeSlots
                value={value}
                className="max-h-56 pr-1"
                onPick={(t) => { onChange(t); setOpen(false); }}
              />
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
