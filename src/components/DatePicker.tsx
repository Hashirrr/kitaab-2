import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaCalendarDays, FaChevronDown, FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import styles from './datepicker.module.css';

// Value is "YYYY-MM-DD" (one day) or "YYYY-MM-DD~YYYY-MM-DD" (range).
// Same calendar as the Kitaab signup "Date of Birth" picker: month/year dropdowns + day grid.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const START_YEAR = 2020;
const POPUP_WIDTH = 236;

interface Option {
  label: string;
  value: number;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function parseIso(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function splitValue(value: string): { from: Date | null; to: Date | null } {
  const [a, b] = value.split('~');
  const from = parseIso(a ?? '');
  return { from, to: from ? parseIso(b ?? '') ?? from : null };
}

function formatDisplay(value: string): string {
  const { from, to } = splitValue(value);
  if (!from || !to) return '';
  const full = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (from.getTime() === to.getTime()) return full(from);
  const short = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return from.getFullYear() === to.getFullYear()
    ? `${short(from)} – ${full(to)}`
    : `${full(from)} – ${full(to)}`;
}

// 6 weeks x 7 days starting on the Sunday on/before the 1st of the month
function buildMatrix(month: Date): { date: Date; inMonth: boolean }[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date, inMonth: date.getMonth() === month.getMonth() };
  });
}

function ThemedDropdown({
  value,
  options,
  onChange,
}: {
  value: number;
  options: Option[];
  onChange: (value: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current
      ?.querySelector<HTMLElement>(`.${styles.dropdown__item__selected}`)
      ?.scrollIntoView({ block: 'nearest' });
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  return (
    <div ref={containerRef} className={styles.dropdown__container}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`${styles.dropdown__btn} ${open ? styles.dropdown__btn__open : ''}`}
      >
        <span>{options.find((o) => o.value === value)?.label}</span>
        <FaChevronDown size={8} className={`${styles.dropdown__chevron} ${open ? styles.open : ''}`} />
      </button>
      {open && (
        <div ref={menuRef} className={styles.dropdown__menu}>
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`${styles.dropdown__item} ${
                opt.value === value ? styles.dropdown__item__selected : ''
              }`}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface DatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function DatePicker({ value, onChange, placeholder = 'Select date' }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const { from, to } = useMemo(() => splitValue(value), [value]);
  // true after the first click of a range, until the second click picks the end
  const [picking, setPicking] = useState(false);
  const [month, setMonth] = useState<Date>(() => from ?? startOfToday());

  const yearOptions = useMemo<Option[]>(() => {
    const current = new Date().getFullYear();
    const list: Option[] = [];
    for (let y = current; y >= START_YEAR; y--) list.push({ label: String(y), value: y });
    return list;
  }, []);
  const monthOptions = useMemo<Option[]>(() => MONTHS.map((label, value) => ({ label, value })), []);
  const days = useMemo(() => buildMatrix(month), [month]);
  const today = startOfToday();

  // The table wrapper scrolls/clips, so the popup is positioned on the page instead
  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - POPUP_WIDTH - 8));
    const below = rect.bottom + 6;
    const top = below + 300 > window.innerHeight ? Math.max(8, rect.top - 6 - 300) : below;
    setPos({ top, left });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setIsOpen(false);
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popupRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', close);
    // Scrolling the year list inside the popup must not close it
    const handleScroll = (e: Event) => {
      if (popupRef.current?.contains(e.target as Node)) return;
      close();
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  const toggle = () => {
    if (!isOpen) {
      setMonth(from ?? startOfToday());
      setPicking(false);
    }
    setIsOpen((prev) => !prev);
  };

  const shiftMonth = (delta: number) =>
    setMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.trigger} ${isOpen ? styles.trigger__open : ''}`}
        onClick={toggle}
      >
        <FaCalendarDays size={11} className={styles.trigger__icon} />
        <span className={value ? styles.trigger__value : styles.trigger__placeholder}>
          {value ? formatDisplay(value) : placeholder}
        </span>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={popupRef}
            className={styles.popup}
            style={{ top: pos.top, left: pos.left, width: POPUP_WIDTH }}
          >
            <div className={styles.header}>
              <button type="button" className={styles.nav__btn} onClick={() => shiftMonth(-1)} title="Previous month">
                <FaChevronLeft size={10} />
              </button>
              <div className={styles.selectors}>
                <ThemedDropdown
                  value={month.getMonth()}
                  options={monthOptions}
                  onChange={(m) => setMonth((prev) => new Date(prev.getFullYear(), m, 1))}
                />
                <ThemedDropdown
                  value={month.getFullYear()}
                  options={yearOptions}
                  onChange={(y) => setMonth((prev) => new Date(y, prev.getMonth(), 1))}
                />
              </div>
              <button type="button" className={styles.nav__btn} onClick={() => shiftMonth(1)} title="Next month">
                <FaChevronRight size={10} />
              </button>
            </div>

            <hr className={styles.fading__line} />

            <div className={styles.weekdays}>
              {WEEKDAYS.map((d, i) => (
                <span key={i} className={styles.weekday}>
                  {d}
                </span>
              ))}
            </div>

            <div className={styles.days__grid}>
              {days.map(({ date, inMonth }) => {
                const isFuture = date.getTime() > today.getTime();
                const time = date.getTime();
                const isEdge =
                  !!from && !!to && (time === from.getTime() || time === to.getTime());
                const inRange = !!from && !!to && time > from.getTime() && time < to.getTime();
                const pickDay = () => {
                  if (!picking || !from) {
                    // first click: filters that single day right away, second click makes it a range
                    onChange(toIso(date));
                    setPicking(true);
                    return;
                  }
                  const [start, end] = time < from.getTime() ? [date, from] : [from, date];
                  onChange(
                    start.getTime() === end.getTime() ? toIso(start) : `${toIso(start)}~${toIso(end)}`
                  );
                  setPicking(false);
                  setIsOpen(false);
                };
                return (
                  <button
                    key={date.getTime()}
                    type="button"
                    disabled={isFuture}
                    onClick={pickDay}
                    className={[
                      styles.day__btn,
                      !inMonth ? styles.other__month : '',
                      inRange ? styles.in__range : '',
                      isEdge ? styles.selected : '',
                      isFuture ? styles.disabled : '',
                    ].join(' ')}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <p className={styles.hint}>
              {picking ? 'Pick the end date' : 'Pick a day, or two for a range'}
            </p>

            {value && (
              <button
                type="button"
                className={styles.clear__btn}
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
              >
                Clear date
              </button>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
