import { useEffect, useState } from 'react';

export type FilterParams = Record<string, string | number | undefined>;

// "#72" / " 72 " -> 72. Anything without digits is ignored (not sent to the server).
export function idParam(value: string): number | undefined {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : undefined;
}

// A full YYYY-MM-DD typed by the user, else undefined (partial text is not sent)
export function isoDay(value: string): string | undefined {
  const v = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v).getTime()) ? v : undefined;
}

// Date filter value: "YYYY-MM-DD" (one day) or "YYYY-MM-DD~YYYY-MM-DD" (range)
export function parseRange(value: string): { from: string; to: string } | undefined {
  const [a, b] = value.split('~');
  const from = isoDay(a ?? '');
  if (!from) return undefined;
  return { from, to: isoDay(b ?? '') ?? from };
}

export function rangeParams(value: string, fromKey: string, toKey: string): FilterParams {
  const range = parseRange(value);
  return range ? { [fromKey]: range.from, [toKey]: range.to } : {};
}

// created_at filter
export function dayParams(value: string): FilterParams {
  return rangeParams(value, 'created_at_from', 'created_at_to');
}

// Exact display order -> min = max
export function orderParams(value: string): FilterParams {
  const n = idParam(value);
  return n === undefined ? {} : { display_order_min: n, display_order_max: n };
}

export function useDebounced<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
